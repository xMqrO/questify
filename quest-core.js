
import crypto from "node:crypto";
import { USER_AGENT, SUPER_PROPERTIES } from "./discord-client.js";

const API = "https://discord.com/api/v9";

const UA = USER_AGENT;
const SUPER = SUPER_PROPERTIES;

// Discord binds a token to the client that created it. Probing or driving a
// browser-created token from the desktop identity revokes it, so every token
// carries its own User-Agent, captured from the browser the user extracted it
// in. Requests fall back to the desktop UA only when none was captured.
const tokenUA = new Map();
export function setTokenUA(token, ua) {
  if (ua) tokenUA.set(token, ua);
  else tokenUA.delete(token);
  return ua || null;
}
export function getTokenUA(token) {
  return tokenUA.get(token) || UA;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const fatal = (m) => Object.assign(new Error(m), { fatal: true });

// Every Discord route below shares the account's quest rate-limit bucket.
// Requests are spaced per token and a 429 parks the whole token, instead of
// letting parallel quests fight over the bucket and fail each other.
const MIN_REQUEST_GAP_MS = 200;
const limiterState = new Map();

function limiter(token) {
  let state = limiterState.get(token);
  if (!state) {
    state = { tail: Promise.resolve(), last: 0, pauseUntil: 0 };
    limiterState.set(token, state);
  }
  return state;
}

function throttle(token) {
  const state = limiter(token);
  const turn = state.tail.then(async () => {
    for (;;) {
      const now = Date.now();
      const wait = Math.max(
        state.pauseUntil - now,
        MIN_REQUEST_GAP_MS - (now - state.last),
      );
      if (wait <= 0) break;
      await sleep(wait);
    }
    state.last = Date.now();
  });
  state.tail = turn.catch(() => {});
  return turn;
}

function pauseToken(token, ms) {
  const state = limiter(token);
  state.pauseUntil = Math.max(state.pauseUntil, Date.now() + Math.max(0, ms));
}

function retryAfterMs(res) {
  const header = res.headers.get("retry-after");
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return seconds * 1000;
  const date = Date.parse(header ?? "");
  return Number.isFinite(date) ? Math.max(0, date - Date.now()) : 0;
}

function noteRateLimit(token, res) {
  if (res.status === 429) return;
  if (res.headers.get("x-ratelimit-remaining") !== "0") return;
  const reset = Number(res.headers.get("x-ratelimit-reset-after"));
  if (Number.isFinite(reset) && reset > 0) pauseToken(token, reset * 1000);
}

class HttpError extends Error {
  constructor(status, body) {
    super(body?.message ?? `HTTP ${status}`);
    this.status = status;
    this.body = body;
  }
}

async function req(token, method, path, body, attempt = 0) {
  await throttle(token);

  // If this token was bound to a browser UA, present EXACTLY that browser's
  // identity: Authorization + User-Agent + standard request headers only.
  // Bolting X-Super-Properties / desktop client headers onto a browser UA is
  // itself a "client identity mismatch" and gets the token revoked. The
  // dashboard probe survived precisely because it sent nothing but those two.
  const boundUA = tokenUA.get(token);
  const headers = {
    Authorization: token,
    "User-Agent": boundUA || UA,
    Accept: "*/*",
    "Accept-Language": "en-US,en;q=0.9",
    ...(body === undefined ? {} : { "Content-Type": "application/json" }),
  };
  if (!boundUA) {
    headers["X-Super-Properties"] = SUPER;
    headers["X-Discord-Locale"] = "en-US";
    headers["X-Discord-Timezone"] = "Europe/London";
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(API + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (res.status === 429 && attempt < 6) {
    const wait = retryAfterMs(res) || 5000;
    pauseToken(token, wait + rnd(400, 1200));
    return req(token, method, path, body, attempt + 1);
  }

  noteRateLimit(token, res);

  if (res.status >= 500 && attempt < 5) {
    await sleep(2 ** attempt * 1000 + rnd(200, 800));
    return req(token, method, path, body, attempt + 1);
  }

  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch {}

  if (res.status === 401) {
    const err = new HttpError(res.status, json);
    err.fatal = true;
    throw err;
  }

  if (!res.ok) throw new HttpError(res.status, json);
  return json;
}

const CONSOLE_ONLY = new Set([
  "PLAY_ON_XBOX",
  "PLAY_ON_PLAYSTATION",
  "PLAY_ON_CONSOLE",
]);

const appIdFor = (cfg, key, legacy) =>
  cfg?.tasks?.[key]?.applications?.[0]?.id ?? legacy ?? null;

function typeForKey(key) {
  if (key === "ACHIEVEMENT_IN_ACTIVITY" || key === "ACHIEVEMENT_IN_GAME") return "ACHIEVEMENT";
  if (key === "PLAY_ACTIVITY") return "ACTIVITY";
  if (key.includes("VIDEO")) return "WATCH_VIDEO";
  if (key.startsWith("STREAM")) return "STREAM";
  if (key.startsWith("PLAY")) return "GAME";
  if (key.includes("ACTIVITY")) return "ACTIVITY";
  return "GAME";
}

// Lower rank = better task to drive. Desktop/web tasks win over console-only
// ones, and anything unrecognised still falls back to a heartbeat attempt
// instead of hiding the quest from the user.
function taskRank(key) {
  if (key === "ACHIEVEMENT_IN_ACTIVITY") return 0;
  if (key === "PLAY_ON_DESKTOP") return 1;
  if (key.includes("VIDEO")) return 2;
  if (key === "PLAY_ACTIVITY") return 3;
  if (key.startsWith("PLAY") && !CONSOLE_ONLY.has(key)) return 4;
  if (key.startsWith("STREAM")) return 5;
  if (key.includes("ACTIVITY")) return 6;
  return 7;
}

function detectType(cfg, legacyAppId = null) {
  const tasks = cfg?.tasks;
  if (!tasks || typeof tasks !== "object") return null;

  const entries = Object.entries(tasks)
    .filter(([, task]) => task && typeof task === "object")
    .sort(([a], [b]) => taskRank(a) - taskRank(b));
  if (!entries.length) return null;

  // Prefer a task this account can actually drive; only fall back to a
  // console-only task when the quest has nothing else.
  const [keyName, task] = entries.find(([key]) => !CONSOLE_ONLY.has(key)) ?? entries[0];
  const target = Number(task?.target ?? 0);

  return {
    type: typeForKey(keyName),
    keyName,
    target: Number.isFinite(target) && target > 0 ? target : 0,
    appId: appIdFor(cfg, keyName, legacyAppId) ?? legacyAppId ?? null,
    taskCount: entries.length,
    consoleOnly: CONSOLE_ONLY.has(keyName),
  };
}

function readProgress(obj, key) {
  const us = obj?.user_status ?? obj?.userStatus ?? obj;
  const p = obj?.progress ?? us?.progress;
  const v = p?.[key]?.value;
  if (Number.isFinite(v)) return Number(v);
  const sp = us?.stream_progress_seconds ?? us?.streamProgressSeconds;
  return Number.isFinite(sp) ? Number(sp) : null;
}

async function runVideo(ctx, quest, t) {
  let cur = readProgress(quest.user_status ?? quest.userStatus, t.keyName) ?? 0;
  let sent = cur > 0 ? cur : 0.2;
  const deadline = Date.now() + t.target * 1000 + 600_000;

  await sleep(rnd(200, 350));
  await req(ctx.token, "POST", `/quests/${quest.id}/video-progress`, {
    timestamp: Number(sent.toFixed(6)),
  });

  while (cur < t.target) {
    if (Date.now() > deadline) throw fatal("video budget exceeded");

    const step = rnd(3500, 4750);
    await sleep(step);

    sent = Math.min(t.target, sent + step / 1000 + (Math.random() * 0.02 - 0.01));

    const r = await req(ctx.token, "POST", `/quests/${quest.id}/video-progress`, {
      timestamp: Number(sent.toFixed(6)),
    });

    if (r?.completed_at) { cur = t.target; break; }

    const server = readProgress(r, t.keyName);
    cur = Number.isFinite(server) ? Math.max(cur, Math.min(t.target, server)) : sent;
    ctx.report(cur, t.target);
  }
}

async function runHeartbeat(ctx, quest, t, streamKey) {
  const beat = (terminal) => {
    const body = { terminal };
    if (streamKey) body.stream_key = streamKey;
    else body.application_id = t.appId;
    return req(ctx.token, "POST", `/quests/${quest.id}/heartbeat`, body);
  };

  const goal = t.target > 0 ? t.target : Infinity;
  const shownGoal = Number.isFinite(goal) ? goal : 0;
  let cur = readProgress(quest.user_status ?? quest.userStatus, t.keyName) ?? 0;
  let last = Date.now();
  const deadline = Date.now() + Math.max(25 * 60_000, t.target * 1000 + 600_000);

  while (cur < goal) {
    if (Date.now() > deadline) throw fatal("task budget exceeded");
    if (Date.now() - last > 8 * 60_000) throw fatal("progress stalled");

    const r = await beat(false);

    if (r?.completed_at ?? r?.user_status?.completed_at ?? r?.userStatus?.completedAt) {
      ctx.report(shownGoal, shownGoal);
      return;
    }

    const server = readProgress(r, t.keyName);
    if (Number.isFinite(server) && server > cur) {
      cur = Number.isFinite(goal) ? Math.min(goal, server) : server;
      last = Date.now();
    }

    ctx.report(cur, shownGoal);

    if (cur >= goal) {
      await beat(true).catch(() => {});
      break;
    }

    await sleep(rnd(19_000, 22_000));
  }
}

async function bypassAchievement(ctx, quest, t, log = () => {}) {
  const appId = t.appId;
  if (!appId || !/^\d+$/.test(String(appId))) return false;

  const before = await req(ctx.token, "GET", "/oauth2/tokens").catch(() => []);
  const pre = new Set(
    (before ?? [])
      .filter((x) => String(x.application?.id) === String(appId))
      .map((x) => x.id),
  );

  try {
    const auth = await req(
      ctx.token,
      "POST",
      `/oauth2/authorize?response_type=code&client_id=${appId}` +
        `&scope=identify%20applications.commands%20applications.entitlements`,
      {
        permissions: "0",
        authorize: true,
        integration_type: 1,
        location_context: { guild_id: "10000", channel_id: "10000", channel_type: 10000 },
      },
    );

    const code = new URL(auth.location).searchParams.get("code");
    if (!code) {
      log(`achievement authorize gave no code - ${t.name}`);
      return false;
    }

    const ticket = (
      await req(ctx.token, "POST", `/applications/${appId}/proxy-tickets`, {})
    ).ticket;
    if (!ticket) {
      log(`achievement proxy ticket missing - ${t.name}`);
      return false;
    }

    const referrer =
      `https://${appId}.discordsays.com/?instance_id=example-cl-instance` +
      `&platform=desktop&discord_proxy_ticket=${encodeURIComponent(ticket)}`;

    const aRes = await fetch(`https://${appId}.discordsays.com/.proxy/acf/authorize`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Auth-Token": "",
        "X-Discord-Quest-ID": quest.id,
        Referer: referrer,
      },
      body: JSON.stringify({ code }),
    });

    const dsToken = (await aRes.json().catch(() => null))?.token;
    if (!dsToken) {
      log(`achievement activity authorize failed (HTTP ${aRes.status}) - ${t.name}`);
      return false;
    }

    const pRes = await fetch(
      `https://${appId}.discordsays.com/.proxy/acf/quest/progress`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Auth-Token": dsToken,
          "X-Discord-Quest-ID": quest.id,
          Referer: referrer,
        },
        body: JSON.stringify({ quest_id: quest.id, progress: t.target }),
      },
    );

    if (!pRes.ok) {
      const detail = (await pRes.text().catch(() => "")).slice(0, 120);
      log(`achievement progress rejected (HTTP ${pRes.status}) ${detail} - ${t.name}`);
    }
    return pRes.ok;
  } catch (e) {
    log(`achievement failed: ${e.message} - ${t.name}`);
    return false;
  } finally {
    const after = await req(ctx.token, "GET", "/oauth2/tokens").catch(() => []);
    for (const g of (after ?? []).filter(
      (x) => String(x.application?.id) === String(appId) && !pre.has(x.id),
    )) {
      await req(ctx.token, "DELETE", `/oauth2/tokens/${g.id}`).catch(() => {});
    }
  }
}




const sealedFor = (q) => q?.traffic_metadata_sealed ?? q?.trafficMetadataSealed ?? null;

const claimBody = (quest) => ({
  platform: 0,
  location: 11,
  is_targeted: false,
  metadata_sealed: null,
  traffic_metadata_sealed: sealedFor(quest),
});

async function claim(ctx, quest) {
  for (let i = 0; i < 4; i++) {
    await sleep(rnd(2500, 6000));
    try {
      await req(ctx.token, "POST", `/quests/${quest.id}/claim-reward`, claimBody(quest));
      return "claimed";
    } catch (e) {
      if (e.status === 404) return "gone";
      if (e.status === 401) throw e;
      
      if (e.body?.captcha_key || e.body?.captcha_sitekey) return "needs_manual";
      if (e.status >= 400 && e.status < 500) return "failed";
      if (i === 3) return "failed";
      await sleep(5000 * (i + 1));
    }
  }
  return "failed";
}

export async function claimCompleted(token) {
  const raw = await req(token, "GET", "/quests/@me");
  const quests = Array.isArray(raw) ? raw : raw?.quests ?? [];
  const pending = quests.filter((q) => {
    const us = q.user_status ?? q.userStatus ?? {};
    return (us.completed_at ?? us.completedAt) && !(us.claimed_at ?? us.claimedAt);
  });

  const results = [];
  for (const q of pending) {
    const name = q.config?.messages?.quest_name ?? q.config?.messages?.questName ?? q.id;
    try {
      const status = await claim({ token }, q);
      results.push({ id: q.id, name, status });
    } catch (e) {
      results.push({ id: q.id, name, status: "failed", error: e.message });
    }
    await sleep(rnd(1000, 2500));
  }
  return results;
}

async function pickChannel(token) {
  try {
    const guilds = await req(token, "GET", "/users/@me/guilds");
    for (const g of guilds.slice(0, 5)) {
      const chans = await req(token, "GET", `/guilds/${g.id}/channels`);
      const v = chans.find((c) => c.type === 2 || c.type === 13);
      if (v) return v.id;
    }
  } catch {}
  return String(Math.floor(Math.random() * 9e17) + 1e17);
}

function taskConfigOf(cfgObj) {
  return (
    cfgObj?.task_config_v2 ?? cfgObj?.taskConfigV2 ??
    cfgObj?.task_config ?? cfgObj?.taskConfig
  );
}

function buildRunnable(quests) {
  const now = Date.now();
  const runnable = [];
  for (const q of quests) {
    const us = q.user_status ?? q.userStatus ?? {};
    const cfgObj = q.config ?? {};

    const starts = cfgObj.starts_at ?? cfgObj.startsAt;
    if (starts && new Date(starts).getTime() > now) continue;
    const expires = cfgObj.expires_at ?? cfgObj.expiresAt;
    if (expires && new Date(expires).getTime() < now) continue;

    const t = detectType(taskConfigOf(cfgObj), cfgObj.application?.id);
    if (!t) continue;
    runnable.push({
      quest: q,
      task: {
        ...t,
        name: cfgObj.messages?.quest_name ?? cfgObj.messages?.questName ?? q.id,
        completed: Boolean(us.completed_at ?? us.completedAt),
        claimed: Boolean(us.claimed_at ?? us.claimedAt),
      },
    });
  }
  return runnable;
}

export async function listQuests(token) {
  const raw = await req(token, "GET", "/quests/@me");
  const quests = Array.isArray(raw) ? raw : raw?.quests ?? [];
  const excluded = Array.isArray(raw) ? [] : raw?.excluded_quests ?? [];
  const now = Date.now();

  const items = quests.map((q) => {
    const cfgObj = q.config ?? {};
    const us = q.user_status ?? q.userStatus ?? {};
    const t = detectType(taskConfigOf(cfgObj), cfgObj.application?.id);
    const starts = cfgObj.starts_at ?? cfgObj.startsAt ?? null;
    const expires = cfgObj.expires_at ?? cfgObj.expiresAt ?? null;
    const completedAt = us.completed_at ?? us.completedAt ?? null;
    const claimedAt = us.claimed_at ?? us.claimedAt ?? null;
    const enrolledAt = us.enrolled_at ?? us.enrolledAt ?? null;
    const progress = readProgress(us, t?.keyName);

    let status = "active";
    if (completedAt) status = "completed";
    else if (expires && new Date(expires).getTime() <= now) status = "expired";
    else if (starts && new Date(starts).getTime() > now) status = "upcoming";

    return {
      id: q.id,
      name: cfgObj.messages?.quest_name ?? cfgObj.messages?.questName ?? q.id,
      type: t?.type ?? "UNKNOWN",
      taskKey: t?.keyName ?? null,
      target: t?.target ?? 0,
      status,
      startsAt: starts,
      expiresAt: expires,
      enrolled: Boolean(enrolledAt),
      completed: Boolean(completedAt),
      claimed: Boolean(claimedAt),
      progress: Number.isFinite(progress) ? progress : 0,
      runnable: status === "active" || (status === "completed" && !claimedAt),
    };
  });

  return { items, excludedCount: excluded.length };
}

// Full diagnosis: every quest with its task keys and exactly why it is or is
// not runnable. Uses the caller's bound identity (call setTokenUA first).
export async function diagnoseQuests(token) {
  const raw = await req(token, "GET", "/quests/@me");
  const quests = Array.isArray(raw) ? raw : raw?.quests ?? [];
  const excluded = Array.isArray(raw) ? [] : raw?.excluded_quests ?? [];
  const now = Date.now();
  const items = quests.map((q) => {
    const cfg = q.config ?? {};
    const us = q.user_status ?? q.userStatus ?? {};
    const tc = taskConfigOf(cfg);
    const taskKeys = tc?.tasks && typeof tc.tasks === "object" ? Object.keys(tc.tasks) : [];
    const t = detectType(tc, cfg.application?.id);
    const starts = cfg.starts_at ?? cfg.startsAt ?? null;
    const expires = cfg.expires_at ?? cfg.expiresAt ?? null;
    const completed = Boolean(us.completed_at ?? us.completedAt);
    const claimed = Boolean(us.claimed_at ?? us.claimedAt);
    let reason;
    if (completed && claimed) reason = "claimed";
    else if (completed && !claimed) reason = "completed_unclaimed";
    else if (expires && new Date(expires).getTime() < now) reason = "expired";
    else if (starts && new Date(starts).getTime() > now) reason = "upcoming";
    else if (!taskKeys.length) reason = "no_tasks";
    else if (!t) reason = "no_type";
    else reason = "runnable";
    return {
      name: cfg.messages?.quest_name ?? q.id,
      taskKeys,
      type: t?.type ?? null,
      key: t?.keyName ?? null,
      consoleOnly: t?.consoleOnly ?? false,
      reason,
      expires,
    };
  });
  const byReason = {};
  for (const it of items) byReason[it.reason] = (byReason[it.reason] || 0) + 1;

  // Discord also returns quests it excluded for this account. They carry no
  // user_status, so they can't be run as-is, but list them so nothing is hidden.
  const excludedItems = excluded.map((q) => {
    const cfg = q?.config ?? {};
    const tc = taskConfigOf(cfg);
    const taskKeys = tc?.tasks && typeof tc.tasks === "object" ? Object.keys(tc.tasks) : [];
    return {
      name: cfg.messages?.quest_name ?? q?.id ?? "?",
      taskKeys,
      expires: cfg.expires_at ?? cfg.expiresAt ?? null,
    };
  });

  return { total: items.length, excluded: excluded.length, byReason, items, excludedItems };
}

export async function runAccount({ token, log, onlyIds }) {
  const me = await req(token, "GET", "/users/@me");
  log(`authenticated as ${me.username}`);

  const raw = await req(token, "GET", "/quests/@me");
  const quests = Array.isArray(raw) ? raw : raw?.quests ?? [];
  let runnable = buildRunnable(quests);
  if (onlyIds) runnable = runnable.filter((r) => onlyIds.has(r.quest.id));

  const results = [];

  // Completing a quest and claiming its reward are separate steps: a quest
  // that already finished but was never claimed only needs the claim.
  const unclaimed = quests.filter((q) => {
    const us = q.user_status ?? q.userStatus ?? {};
    return (us.completed_at ?? us.completedAt) &&
      !(us.claimed_at ?? us.claimedAt) &&
      (!onlyIds || onlyIds.has(q.id));
  });
  for (const q of unclaimed) {
    const name = q.config?.messages?.quest_name ?? q.config?.messages?.questName ?? q.id;
    try {
      const status = await claim({ token }, q);
      results.push({ id: q.id, name, status });
      log(`${status} - ${name}`);
    } catch (e) {
      results.push({ id: q.id, name, status: "failed", error: e.message });
      log(`failed - ${name}: ${e.message}`);
      if (e.status === 401) throw fatal("token invalid");
    }
    await sleep(rnd(1000, 2000));
  }

  log(`${runnable.length} runnable quest(s)`);
  if (!runnable.length) return results;

  for (const { quest } of runnable) {
    const ustat = quest.user_status ?? quest.userStatus ?? {};
    if (ustat.enrolled_at ?? ustat.enrolledAt) continue;
    await req(token, "POST", `/quests/${quest.id}/enroll`, {
      location: 11,
      is_targeted: false,
      metadata_sealed: null,
      traffic_metadata_sealed: sealedFor(quest),
    }).catch(() => {});
    await sleep(rnd(900, 1600));
  }

  let channelId = null;
  let aborted = false;

  const runOne = async ({ quest, task }) => {
    if (aborted) return;
    const ctx = { token, report: () => {} };
    const label = `${task.type} - ${task.name}`;
    log(`start ${label}`);

    try {
      if (task.type === "WATCH_VIDEO") {
        await runVideo(ctx, quest, task);
      } else if (task.type === "ACHIEVEMENT") {
        const ok = await bypassAchievement(ctx, quest, task, log);
        if (!ok) {
          results.push({ id: quest.id, name: task.name, status: "needs_manual" });
          log(`achievement needs manual - ${task.name}`);
          return;
        }
      } else if (task.type === "ACTIVITY" || task.type === "STREAM") {
        channelId ??= await pickChannel(token);
        await runHeartbeat(ctx, quest, task, `call:${channelId}:1`);
      } else {
        await runHeartbeat(ctx, quest, task, null);
      }

      const status = await claim(ctx, quest);
      results.push({ id: quest.id, name: task.name, status });
      log(`${status} - ${task.name}`);
    } catch (e) {
      results.push({ id: quest.id, name: task.name, status: "failed", error: e.message });
      log(`failed - ${task.name}: ${e.message}`);
      // A 401 from one quest's task does not mean the token is dead (some game
      // quests reject headless heartbeats). Keep going; the rest may succeed.
    }
  };

  // Video progress posts share one rate bucket and are what trigger 429s when
  // several quests run together, so they go one at a time. Heartbeats are one
  // request every ~20s per quest and can overlap with that stream safely.
  const videos = runnable.filter((r) => r.task.type === "WATCH_VIDEO");
  const others = runnable.filter((r) => r.task.type !== "WATCH_VIDEO");

  const videoWork = (async () => {
    for (const item of videos) {
      if (aborted) break;
      await runOne(item);
    }
  })();

  const concurrency = Math.max(
    1,
    Math.min(others.length || 1, Number(process.env.QUEST_CONCURRENCY) || 3),
  );
  let next = 0;
  const otherWork = Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (!aborted && next < others.length) {
        await runOne(others[next++]);
      }
    }),
  );

  await Promise.all([videoWork, otherWork]);

  if (aborted) throw fatal("token invalid");
  return results;
}
