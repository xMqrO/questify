import { discordHeaders, USER_AGENT } from "./discord-client.js";
import { getTokenUA } from "./quest-core.js";

const QUEST_FEED_URL = "https://discord.com/api/v9/quests/@me";

export function parseQuestFeed(raw) {
  const quests = Array.isArray(raw) ? raw : raw?.quests;
  if (!Array.isArray(quests)) throw new Error("Unexpected quest feed response.");

  return quests.map((quest) => {
    const config = quest?.config;
    if (!quest || typeof quest.id !== "string" || !/^\d+$/.test(quest.id) ||
        !config || typeof config !== "object" || Array.isArray(config)) {
      throw new Error("Unexpected quest feed entry.");
    }

    const rewards = config.rewards_config?.rewards;
    const rewardNames = Array.isArray(rewards)
      ? rewards.map((reward) => reward?.messages?.name ?? reward?.name)
        .filter((name) => typeof name === "string" && name.trim())
      : [];
    const name = config.messages?.quest_name ?? config.application?.name;

    return {
      id: quest.id,
      name: typeof name === "string" && name.trim() ? name : `Quest ${quest.id}`,
      startsAt: config.starts_at ?? null,
      expiresAt: config.expires_at ?? null,
      preview: Boolean(quest.preview),
      reward: rewardNames.join(", ").slice(0, 1024) || null,
    };
  });
}

function retryAfterMs(response, body) {
  const header = response.headers.get("retry-after");
  const seconds = header == null ? NaN : Number(header);
  const headerMs = Number.isFinite(seconds)
    ? seconds * 1000
    : Math.max(0, Date.parse(header ?? "") - Date.now());
  const bodyMs = Number(body?.retry_after) * 1000;
  const resetMs = Number(response.headers.get("x-ratelimit-reset-after")) * 1000;
  return Math.max(0, ...[headerMs, bodyMs, resetMs].filter(Number.isFinite));
}

// Read-only and bounded: retries belong to the persistent monitor, not this call.
export async function fetchQuestFeed(token, { fetchImpl = globalThis.fetch } = {}) {
  if (typeof token !== "string" || !token.trim()) {
    throw Object.assign(new Error("No quest source account is linked."), { fatal: true });
  }

  const boundUA = getTokenUA(token);
  const headers = boundUA !== USER_AGENT
    ? { Authorization: token, "User-Agent": boundUA, Accept: "application/json" }
    : discordHeaders(token, { Accept: "application/json" });

  const response = await fetchImpl(QUEST_FEED_URL, {
    method: "GET",
    headers,
    signal: AbortSignal.timeout(20_000),
    redirect: "error",
  });
  let body;
  try {
    body = await response.json();
  } catch {
    if (response.ok) throw new Error("Quest feed returned invalid JSON.");
  }

  if (!response.ok) {
    // Never surface the Authorization header or arbitrary response bodies.
    throw Object.assign(new Error(`Quest feed returned HTTP ${response.status}.`), {
      status: response.status,
      retryAfterMs: retryAfterMs(response, body),
    });
  }
  return parseQuestFeed(body);
}
