import assert from "node:assert/strict";
import test from "node:test";
import { listQuests } from "../quest-core.js";

const NOW = Date.now();
const future = new Date(NOW + 86_400_000).toISOString();
const past = new Date(NOW - 86_400_000).toISOString();

function quest(overrides = {}) {
  return {
    id: "123456789012345678",
    config: {
      starts_at: past,
      expires_at: future,
      application: { id: "111111111111111111" },
      messages: { quest_name: "Test Quest" },
      task_config_v2: {
        tasks: {
          PLAY_ON_DESKTOP: { target: 900, applications: [{ id: "222222222222222222" }] },
        },
      },
    },
    ...overrides,
  };
}

async function withFeed(body, fn) {
  const original = globalThis.fetch;
  globalThis.fetch = async () => Response.json(body);
  try {
    return await fn();
  } finally {
    globalThis.fetch = original;
  }
}

test("every quest in the feed is returned, including completed, expired and upcoming", async () => {
  const feed = {
    quests: [
      quest({ id: "100000000000000001", user_status: { completed_at: past, claimed_at: past } }),
      quest({
        id: "100000000000000002",
        config: { ...quest().config, expires_at: past },
      }),
      quest({
        id: "100000000000000003",
        config: { ...quest().config, starts_at: future },
      }),
      quest({
        id: "100000000000000004",
        user_status: {
          enrolled_at: past,
          completed_at: null,
          progress: { PLAY_ON_DESKTOP: { value: 300 } },
        },
      }),
    ],
    excluded_quests: [{ id: "999" }, { id: "998" }],
  };

  const { items, excludedCount } = await withFeed(feed, () => listQuests("token"));
  assert.equal(excludedCount, 2);
  assert.equal(items.length, 4);
  assert.deepEqual(items.map((q) => q.status), ["completed", "expired", "upcoming", "active"]);
  assert.equal(items[3].progress, 300);
  assert.equal(items[3].target, 900);
  assert.equal(items[3].runnable, true);
  assert.equal(items[0].runnable, false);
});

test("an unrecognised task type is still listed and runnable instead of being hidden", async () => {
  const feed = {
    quests: [quest({
      user_status: {},
      config: {
        ...quest().config,
        task_config_v2: { tasks: { BRAND_NEW_TASK: { target: 600 } } },
      },
    })],
  };

  const { items } = await withFeed(feed, () => listQuests("token"));
  assert.equal(items.length, 1);
  assert.equal(items[0].type, "GAME");
  assert.equal(items[0].target, 600);
  assert.equal(items[0].runnable, true);
});

test("completed but unclaimed quests stay runnable so the reward can be claimed", async () => {
  const feed = {
    quests: [
      quest({ id: "100000000000000011", user_status: { completed_at: past, claimed_at: null } }),
      quest({ id: "100000000000000012", user_status: { completed_at: past, claimed_at: past } }),
    ],
  };

  const { items } = await withFeed(feed, () => listQuests("token"));
  assert.equal(items[0].runnable, true);
  assert.equal(items[0].claimed, false);
  assert.equal(items[1].runnable, false);
  assert.equal(items[1].claimed, true);
});

test("console-only quests keep a usable task and application id", async () => {
  const feed = {
    quests: [quest({
      config: {
        ...quest().config,
        task_config_v2: {
          tasks: { PLAY_ON_PLAYSTATION: { target: 900, applications: [{ id: "333333333333333333" }] } },
        },
      },
    })],
  };

  const { items } = await withFeed(feed, () => listQuests("token"));
  assert.equal(items[0].taskKey, "PLAY_ON_PLAYSTATION");
  assert.equal(items[0].type, "GAME");
  assert.equal(items[0].runnable, true);
});
