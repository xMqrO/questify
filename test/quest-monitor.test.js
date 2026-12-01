import test from "node:test";
import assert from "node:assert/strict";
import Database from "better-sqlite3";

import { QuestMonitor } from "../quest-monitor.js";

const quest = (id, overrides = {}) => ({
  id,
  name: `Quest ${id}`,
  startsAt: null,
  expiresAt: null,
  preview: false,
  reward: { name: `Reward ${id}` },
  ...overrides,
});

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
};

function setup({ time = 1_700_000_000_000, intervalMs = 100 } = {}) {
  const db = new Database(":memory:");
  const clock = { value: time };
  const sent = [];
  const fetchCalls = [];
  let fetchImpl = async () => [];
  let sendImpl = async (config, item) => {
    sent.push({ config, quest: item });
  };

  const monitor = new QuestMonitor({
    db,
    intervalMs,
    now: () => clock.value,
    random: () => 0,
    log: () => {},
    fetchQuests: async (sourceUserId) => {
      fetchCalls.push(sourceUserId);
      return fetchImpl(sourceUserId);
    },
    sendNotification: async (config, item) => sendImpl(config, item),
  });

  return {
    db,
    clock,
    monitor,
    sent,
    fetchCalls,
    setFetch: (implementation) => {
      fetchImpl = implementation;
    },
    setSend: (implementation) => {
      sendImpl = implementation;
    },
  };
}

test("enable takes a silent baseline and each new quest is sent once", async (t) => {
  const h = setup();
  t.after(() => h.db.close());

  let feed = [quest("baseline")];
  h.setFetch(async () => feed);

  const enabled = await h.monitor.enable({
    guildId: "guild-1",
    channelId: "channel-1",
    roleId: "role-1",
    sourceUserId: "source-1",
  });
  assert.equal(enabled.enabled, true);
  assert.equal(enabled.lastCheckedAt, h.clock.value);
  assert.equal(enabled.lastError, null);
  assert.deepEqual(h.sent, []);

  h.clock.value = enabled.nextCheckAt;
  feed = [quest("baseline"), quest("new")];
  await h.monitor.tick();
  assert.deepEqual(h.sent.map((item) => item.quest.id), ["new"]);

  h.clock.value = h.monitor.status("guild-1").nextCheckAt;
  await h.monitor.tick();
  assert.deepEqual(h.sent.map((item) => item.quest.id), ["new"]);

  // Empty and failed polls do not erase the forever-dedupe set.
  feed = [];
  h.clock.value = h.monitor.status("guild-1").nextCheckAt;
  await h.monitor.tick();
  feed = [quest("new")];
  h.clock.value = h.monitor.status("guild-1").nextCheckAt;
  await h.monitor.tick();
  assert.deepEqual(h.sent.map((item) => item.quest.id), ["new"]);
});

test("due guilds sharing a source use one fetch and retain independent routing", async (t) => {
  const h = setup();
  t.after(() => h.db.close());

  let feed = [];
  h.setFetch(async () => feed);
  await h.monitor.enable({
    guildId: "guild-a",
    channelId: "channel-a",
    roleId: "role-a",
    sourceUserId: "shared",
  });
  await h.monitor.enable({
    guildId: "guild-b",
    channelId: "channel-b",
    roleId: "role-b",
    sourceUserId: "shared",
  });

  h.fetchCalls.length = 0;
  feed = [quest("new")];
  h.clock.value = h.monitor.status("guild-a").nextCheckAt;
  await h.monitor.tick();

  assert.deepEqual(h.fetchCalls, ["shared"]);
  assert.equal(h.sent.length, 2);
  assert.deepEqual(
    h.sent.map(({ config }) => [config.guildId, config.channelId, config.roleId]),
    [
      ["guild-a", "channel-a", "role-a"],
      ["guild-b", "channel-b", "role-b"],
    ],
  );
});

test("shared sources converge to one polling schedule even with staggered enables and jitter", async (t) => {
  const h = setup();
  t.after(() => h.db.close());
  let feed = [];
  h.setFetch(async () => feed);
  h.monitor.random = () => 0.5;
  await h.monitor.enable({
    guildId: "guild-a", channelId: "channel-a", roleId: "role-a", sourceUserId: "shared",
  });
  h.clock.value += 50;
  h.monitor.random = () => 1;
  await h.monitor.enable({
    guildId: "guild-b", channelId: "channel-b", roleId: "role-b", sourceUserId: "shared",
  });
  assert.notEqual(h.monitor.status("guild-a").nextCheckAt, h.monitor.status("guild-b").nextCheckAt);
  h.fetchCalls.length = 0;
  feed = [quest("new")];
  h.clock.value = h.monitor.status("guild-a").nextCheckAt;
  await h.monitor.tick();
  assert.deepEqual(h.fetchCalls, ["shared"]);
  assert.equal(h.sent.length, 2);
  assert.equal(h.monitor.status("guild-a").nextCheckAt, h.monitor.status("guild-b").nextCheckAt);
  h.clock.value = h.monitor.status("guild-a").nextCheckAt;
  await h.monitor.tick();
  assert.deepEqual(h.fetchCalls, ["shared", "shared"]);
});

test("shutdown records an in-flight acknowledged send and does not start another", async (t) => {
  const h = setup();
  t.after(() => h.db.close());
  let feed = [];
  h.setFetch(async () => feed);
  await h.monitor.enable({
    guildId: "guild", channelId: "channel", roleId: "role", sourceUserId: "source",
  });
  const started = deferred();
  const accepted = deferred();
  const sent = [];
  h.setSend(async (_config, item) => {
    sent.push(item.id);
    started.resolve();
    await accepted.promise;
  });
  feed = [quest("a"), quest("b")];
  h.clock.value = h.monitor.status("guild").nextCheckAt;
  const tick = h.monitor.tick();
  await started.promise;
  const stopped = h.monitor.stop();
  accepted.resolve();
  await Promise.all([tick, stopped]);
  assert.deepEqual(sent, ["a"]);
  assert.equal(h.db.prepare("SELECT COUNT(*) AS n FROM quest_monitor_seen WHERE quest_id = 'a'").get().n, 1);

  const restarted = new QuestMonitor({
    db: h.db, intervalMs: 100, now: () => h.clock.value,
    fetchQuests: async () => feed,
    sendNotification: async (_config, item) => sent.push(item.id),
  });
  await restarted.tick();
  assert.deepEqual(sent, ["a", "b"]);
});

test("seen IDs and failed-send outbox entries survive a restart", async (t) => {
  const h = setup();
  t.after(() => h.db.close());

  let feed = [];
  h.setFetch(async () => feed);
  await h.monitor.enable({
    guildId: "guild",
    channelId: "channel",
    roleId: "role",
    sourceUserId: "source",
  });

  let failedSends = 0;
  h.setSend(async () => {
    failedSends += 1;
    throw new Error("raw webhook response must not be exposed");
  });
  feed = [quest("durable")];
  h.clock.value = h.monitor.status("guild").nextCheckAt;
  await h.monitor.tick();
  assert.equal(failedSends, 1);
  assert.match(h.monitor.status("guild").lastError, /delivery failed/i);

  const delivered = [];
  const restarted = new QuestMonitor({
    db: h.db,
    intervalMs: 100,
    now: () => h.clock.value,
    random: () => 0,
    log: () => {},
    fetchQuests: async () => feed,
    sendNotification: async (config, item) => delivered.push({ config, item }),
  });

  h.clock.value += 1_000;
  await restarted.tick();
  assert.deepEqual(delivered.map(({ item }) => item.id), ["durable"]);
  assert.equal(restarted.status("guild").lastError, null);

  h.clock.value = restarted.status("guild").nextCheckAt;
  await restarted.tick();
  assert.deepEqual(delivered.map(({ item }) => item.id), ["durable"]);
});

test("preview, upcoming, expired, and invalid-date entries stay suppressed", async (t) => {
  const h = setup({ time: 10_000 });
  t.after(() => h.db.close());

  const startsLater = 10_500;
  let feed = [
    quest("preview", { preview: true }),
    quest("upcoming", { startsAt: startsLater }),
    quest("expired", { expiresAt: 9_999 }),
    quest("invalid", { startsAt: "definitely-not-a-date" }),
    quest("without-dates"),
  ];
  h.setFetch(async () => feed);

  await h.monitor.enable({
    guildId: "guild",
    channelId: "channel",
    roleId: null,
    sourceUserId: "source",
  });
  assert.deepEqual(h.sent, []);

  h.clock.value = startsLater;
  feed = [
    quest("preview", { preview: false }),
    quest("upcoming", { startsAt: startsLater }),
    quest("expired", { expiresAt: startsLater }),
    quest("invalid", { expiresAt: "bad-date" }),
    quest("without-dates"),
  ];
  await h.monitor.tick();

  assert.deepEqual(
    h.sent.map((item) => item.quest.id).sort(),
    ["preview", "upcoming"],
  );
});

test("transient failures back off every guild and Retry-After gates enable", async (t) => {
  const h = setup();
  t.after(() => h.db.close());

  let failure = null;
  h.setFetch(async () => {
    if (failure) throw failure;
    return [];
  });
  for (const guildId of ["guild-a", "guild-b"]) {
    await h.monitor.enable({
      guildId,
      channelId: `channel-${guildId}`,
      roleId: `role-${guildId}`,
      sourceUserId: "source",
    });
  }

  h.fetchCalls.length = 0;
  failure = Object.assign(new Error("private response"), { status: 500 });
  h.clock.value = h.monitor.status("guild-a").nextCheckAt;
  await h.monitor.tick();
  assert.deepEqual(h.fetchCalls, ["source"]);
  assert.equal(
    h.monitor.status("guild-a").nextCheckAt,
    h.monitor.status("guild-b").nextCheckAt,
  );
  assert.doesNotMatch(h.monitor.status("guild-a").lastError, /private response/);

  h.fetchCalls.length = 0;
  failure = Object.assign(new Error("raw rate-limit body"), {
    status: 429,
    retryAfterMs: 2 * 60 * 60 * 1000,
  });
  h.clock.value = h.monitor.status("guild-a").nextCheckAt;
  await h.monitor.tick();
  assert.deepEqual(h.fetchCalls, ["source"]);
  const retryAt = h.monitor.status("guild-a").nextCheckAt;
  assert.equal(retryAt, h.clock.value + 2 * 60 * 60 * 1000);
  assert.equal(retryAt, h.monitor.status("guild-b").nextCheckAt);

  const callsBeforeEnable = h.fetchCalls.length;
  await assert.rejects(
    h.monitor.enable({
      guildId: "guild-c",
      channelId: "channel-c",
      roleId: "role-c",
      sourceUserId: "source",
    }),
    (error) => error.status === 429 && error.retryAfterMs > 0,
  );
  assert.equal(h.fetchCalls.length, callsBeforeEnable);
  assert.equal(h.monitor.status("guild-c"), null);
});

test("401 or fatal source errors disable every guild using that source", async (t) => {
  const h = setup();
  t.after(() => h.db.close());

  let rejectSource = false;
  h.setFetch(async (sourceUserId) => {
    if (rejectSource && sourceUserId === "bad-source") {
      throw Object.assign(new Error("token=secret-value"), { status: 401 });
    }
    return [];
  });

  for (const guildId of ["guild-a", "guild-b"]) {
    await h.monitor.enable({
      guildId,
      channelId: `channel-${guildId}`,
      roleId: `role-${guildId}`,
      sourceUserId: "bad-source",
    });
  }
  await h.monitor.enable({
    guildId: "guild-ok",
    channelId: "channel-ok",
    roleId: "role-ok",
    sourceUserId: "good-source",
  });

  rejectSource = true;
  h.clock.value = h.monitor.status("guild-a").nextCheckAt;
  await h.monitor.tick();

  for (const guildId of ["guild-a", "guild-b"]) {
    const status = h.monitor.status(guildId);
    assert.equal(status.enabled, false);
    assert.equal(status.nextCheckAt, null);
    assert.match(status.lastError, /authorization failed/i);
    assert.doesNotMatch(status.lastError, /secret-value/);
  }
  assert.equal(h.monitor.status("guild-ok").enabled, true);
});

test("disable during an in-flight fetch prevents stale notification sends", async (t) => {
  const h = setup();
  t.after(() => h.db.close());

  let baseline = true;
  const started = deferred();
  const result = deferred();
  h.setFetch(async () => {
    if (baseline) return [];
    started.resolve();
    return result.promise;
  });
  await h.monitor.enable({
    guildId: "guild",
    channelId: "channel",
    roleId: "role",
    sourceUserId: "source",
  });

  baseline = false;
  h.clock.value = h.monitor.status("guild").nextCheckAt;
  const ticking = h.monitor.tick();
  await started.promise;
  h.monitor.disable("guild", "disabled by test");
  result.resolve([quest("stale")]);
  await ticking;

  assert.deepEqual(h.sent, []);
  assert.equal(h.monitor.status("guild").enabled, false);
  assert.equal(h.monitor.status("guild").lastError, "disabled by test");
});

test("unlinking a source during fetch invalidates all of its snapshots", async (t) => {
  const h = setup();
  t.after(() => h.db.close());

  let poll = false;
  const started = deferred();
  const result = deferred();
  h.setFetch(async () => {
    if (!poll) return [];
    started.resolve();
    return result.promise;
  });

  for (const guildId of ["guild-a", "guild-b"]) {
    await h.monitor.enable({
      guildId,
      channelId: `channel-${guildId}`,
      roleId: `role-${guildId}`,
      sourceUserId: "source",
    });
  }

  poll = true;
  h.clock.value = h.monitor.status("guild-a").nextCheckAt;
  const ticking = h.monitor.tick();
  await started.promise;
  assert.equal(h.monitor.disableForSource("source", "source unlinked"), 2);
  result.resolve([quest("stale")]);
  await ticking;

  assert.deepEqual(h.sent, []);
  assert.equal(h.monitor.status("guild-a").enabled, false);
  assert.equal(h.monitor.status("guild-b").enabled, false);
});

test("overlapping tick calls coalesce and cannot duplicate a send", async (t) => {
  const h = setup();
  t.after(() => h.db.close());

  let poll = false;
  const started = deferred();
  const result = deferred();
  h.setFetch(async () => {
    if (!poll) return [];
    started.resolve();
    return result.promise;
  });
  await h.monitor.enable({
    guildId: "guild",
    channelId: "channel",
    roleId: "role",
    sourceUserId: "source",
  });

  h.fetchCalls.length = 0;
  poll = true;
  h.clock.value = h.monitor.status("guild").nextCheckAt;
  const first = h.monitor.tick();
  const second = h.monitor.tick();
  await started.promise;
  result.resolve([quest("one")]);
  await Promise.all([first, second]);

  assert.deepEqual(h.fetchCalls, ["source"]);
  assert.deepEqual(h.sent.map((item) => item.quest.id), ["one"]);
});

test("re-enable changes routing, takes a new silent baseline, and keeps old dedupe", async (t) => {
  const h = setup();
  t.after(() => h.db.close());

  let feed = [quest("old")];
  h.setFetch(async () => feed);
  await h.monitor.enable({
    guildId: "guild",
    channelId: "old-channel",
    roleId: "old-role",
    sourceUserId: "source",
  });

  feed = [quest("old"), quest("already-sent")];
  h.clock.value = h.monitor.status("guild").nextCheckAt;
  await h.monitor.tick();
  assert.deepEqual(h.sent.map((item) => item.quest.id), ["already-sent"]);

  feed = [quest("old"), quest("already-sent"), quest("new-baseline")];
  await h.monitor.enable({
    guildId: "guild",
    channelId: "new-channel",
    roleId: "new-role",
    sourceUserId: "source",
  });
  assert.deepEqual(h.sent.map((item) => item.quest.id), ["already-sent"]);
  assert.equal(h.monitor.status("guild").channelId, "new-channel");
  assert.equal(h.monitor.status("guild").roleId, "new-role");

  feed = [...feed, quest("after-reenable")];
  h.clock.value = h.monitor.status("guild").nextCheckAt;
  await h.monitor.tick();
  assert.deepEqual(
    h.sent.map((item) => item.quest.id),
    ["already-sent", "after-reenable"],
  );
  assert.equal(h.sent.at(-1).config.channelId, "new-channel");
});

test("a failed replacement baseline leaves the previous config untouched", async (t) => {
  const h = setup();
  t.after(() => h.db.close());

  h.setFetch(async (sourceUserId) => {
    if (sourceUserId === "new-source") {
      throw Object.assign(new Error("do not expose this"), { status: 503 });
    }
    return [];
  });
  await h.monitor.enable({
    guildId: "guild",
    channelId: "old-channel",
    roleId: "old-role",
    sourceUserId: "old-source",
  });

  await assert.rejects(
    h.monitor.enable({
      guildId: "guild",
      channelId: "new-channel",
      roleId: "new-role",
      sourceUserId: "new-source",
    }),
    /check failed/i,
  );

  assert.deepEqual(h.monitor.status("guild"), {
    guildId: "guild",
    channelId: "old-channel",
    roleId: "old-role",
    sourceUserId: "old-source",
    enabled: true,
    lastCheckedAt: 1_700_000_000_000,
    lastError: null,
    nextCheckAt: 1_700_000_000_100,
  });
});

test("delivery is bounded per guild per tick", async (t) => {
  const h = setup();
  t.after(() => h.db.close());

  let feed = [];
  h.setFetch(async () => feed);
  await h.monitor.enable({
    guildId: "guild",
    channelId: "channel",
    roleId: "role",
    sourceUserId: "source",
  });

  feed = Array.from({ length: 12 }, (_, index) => quest(`quest-${index}`));
  h.clock.value = h.monitor.status("guild").nextCheckAt;
  await h.monitor.tick();
  assert.equal(h.sent.length, 10);

  await h.monitor.tick();
  assert.equal(h.sent.length, 12);
  assert.equal(new Set(h.sent.map((item) => item.quest.id)).size, 12);
});
