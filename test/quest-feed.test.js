import assert from "node:assert/strict";
import test from "node:test";
import { fetchQuestFeed, parseQuestFeed } from "../quest-feed.js";

const entry = (overrides = {}) => ({
  id: "123456789012345678",
  preview: false,
  config: {
    messages: { quest_name: "A new game" },
    starts_at: "2026-11-01T00:00:00Z",
    expires_at: "2026-12-01T00:00:00Z",
    rewards_config: { rewards: [{ messages: { name: "A reward" } }] },
  },
  ...overrides,
});

test("normalizes the quest inventory without leaking account status or excluded quests", () => {
  const result = parseQuestFeed({
    quests: [entry({ user_status: { sensitive: "unused" } })],
    excluded_quests: [entry({ id: "999" })],
  });
  assert.deepEqual(result, [{
    id: "123456789012345678", name: "A new game", preview: false,
    startsAt: "2026-11-01T00:00:00Z", expiresAt: "2026-12-01T00:00:00Z", reward: "A reward",
  }]);
});

test("accepts empty inventories and legacy arrays, retaining preview status", () => {
  assert.deepEqual(parseQuestFeed({ quests: [] }), []);
  assert.deepEqual(parseQuestFeed([]), []);
  const [quest] = parseQuestFeed([entry({ config: {}, preview: true })]);
  assert.equal(quest.preview, true);
  assert.equal(quest.name, "Quest 123456789012345678");
  assert.equal(quest.reward, null);
});

test("unexpected schemas fail instead of silently establishing an empty baseline", () => {
  for (const raw of [null, {}, { quests: {} }, { quests: [null] },
    { quests: [entry({ id: 123 })] }, { quests: [entry({ id: "@everyone" })] },
    { quests: [entry({ config: [] })] }]) {
    assert.throws(() => parseQuestFeed(raw), /Unexpected quest feed/);
  }
});

test("fetch performs one bounded GET with no completion/enrollment requests", async () => {
  const quests = await fetchQuestFeed("dummy-token", {
    fetchImpl: async (url, options) => {
      assert.equal(url, "https://discord.com/api/v9/quests/@me");
      assert.equal(options.method, "GET");
      assert.equal(options.headers.Authorization, "dummy-token");
      assert.ok(options.signal instanceof AbortSignal);
      assert.equal(options.redirect, "error");
      return Response.json({ quests: [entry()] });
    },
  });
  assert.equal(quests.length, 1);
});

test("429 exposes the longest server retry instruction and does not immediately retry", async () => {
  let calls = 0;
  await assert.rejects(fetchQuestFeed("dummy-token", {
    fetchImpl: async () => {
      calls++;
      return Response.json({ retry_after: 3.5 }, {
        status: 429, headers: { "retry-after": "2", "x-ratelimit-reset-after": "4" },
      });
    },
  }), (error) => error.status === 429 && error.retryAfterMs === 4000);
  assert.equal(calls, 1);
});

test("HTTP-date Retry-After is respected", async () => {
  const date = new Date(Date.now() + 120_000).toUTCString();
  await assert.rejects(fetchQuestFeed("dummy-token", {
    fetchImpl: async () => new Response("busy", { status: 429, headers: { "retry-after": date } }),
  }), (error) => error.retryAfterMs > 110_000 && error.retryAfterMs <= 120_000);
});

test("HTTP errors retain status without exposing the token or response payload", async () => {
  for (const status of [401, 403, 500]) {
    await assert.rejects(fetchQuestFeed("dummy-token", {
      fetchImpl: async () => Response.json({ message: "dummy-token private details" }, { status }),
    }), (error) => error.status === status && !error.message.includes("dummy-token"));
  }
});

test("invalid JSON, network failures and missing source fail rather than return an empty feed", async () => {
  await assert.rejects(fetchQuestFeed("dummy-token", {
    fetchImpl: async () => new Response("not json"),
  }), /invalid JSON/);
  await assert.rejects(fetchQuestFeed("dummy-token", {
    fetchImpl: async () => { throw new Error("offline"); },
  }), /offline/);
  await assert.rejects(fetchQuestFeed("", {
    fetchImpl: async () => { assert.fail("Must not request without a source"); },
  }), (error) => error.fatal === true);
});
