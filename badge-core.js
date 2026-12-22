import crypto from "node:crypto";
import { USER_AGENT, SUPER_PROPERTIES } from "./discord-client.js";
import { getTokenUA } from "./quest-core.js";

const API = "https://discord.com/api/v9";
const UA = USER_AGENT;
const SUPER = SUPER_PROPERTIES;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const uuid = () => crypto.randomUUID();

async function http(token, method, path, body) {
  // A browser-bound token keeps its browser identity exactly: no desktop
  // X-Super-Properties bolted on (that mismatch is what revokes the token).
  const boundUA = getTokenUA(token);
  const bound = boundUA !== UA;
  const headers = {
    Authorization: token,
    "User-Agent": boundUA,
    Accept: "*/*",
    ...(body === undefined ? {} : { "Content-Type": "application/json" }),
  };
  if (!bound) {
    headers["X-Super-Properties"] = SUPER;
    headers["X-Discord-Locale"] = "en-US";
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(API + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch {}
  if (!res.ok) {
    const e = new Error(json?.message ?? `HTTP ${res.status}`);
    e.status = res.status; e.body = json;
    throw e;
  }
  return json;
}

const sha256Buf = (v) => crypto.createHash("sha256").update(v).digest();

async function getAuthContext(token) {
  const profile = await http(token, "GET", "/users/@me?with_analytics_token=true");
  const analyticsToken = profile?.analytics_token;
  const userId = profile?.id == null ? "" : String(profile.id);
  const username = profile?.username || "user";
  if (!analyticsToken) throw new Error("analytics_token missing");
  if (!/^\d+$/.test(userId)) throw new Error("user id missing");
  return { analyticsToken, userId, username, token };
}

function fingerprintFor(userId) {
  const header = sha256Buf("pe_header_" + userId);
  const machine = sha256Buf(crypto.randomUUID() + userId);
  const sections = sha256Buf("pe_section_" + userId);
  const certificate = sha256Buf("pe_cert_" + userId);
  const mask = sha256Buf(userId + "https://discord.com/careers");
  const binary = Buffer.alloc(146);
  binary[0] = 1; binary[1] = 1;
  binary.writeBigUInt64LE(65432100n, 2);
  binary.writeUInt32LE(1690000000, 10);
  binary.writeUInt32LE(0x02500000, 14);
  header.copy(binary, 18);
  machine.copy(binary, 50);
  sections.copy(binary, 82);
  certificate.copy(binary, 114);
  for (let i = 1; i < binary.length; i++) binary[i] ^= mask[(i - 1) & 31];
  return binary.toString("base64");
}

async function getCatalog(token) {
  let apps = null;
  try {
    const res = await http(token, "GET", "/applications/detectable");
    apps = Array.isArray(res) ? res : res?.applications;
  } catch {}
  if (!Array.isArray(apps)) {
    const r = await fetch("https://cdn.discordapp.com/detectables/games.json");
    if (r.ok) apps = await r.json();
  }
  if (!Array.isArray(apps)) throw new Error("catalog unavailable");
  const unique = new Map();
  for (const app of apps) {
    if (app?.id == null) continue;
    const winExe = app?.executables?.find((e) => e?.os === "win32" && e?.name);
    const exeName = winExe
      ? winExe.name.replace(/^>/, "")
      : (!app.executables || app.executables.length === 0)
        ? `${(app.name || "game").replace(/[^a-zA-Z0-9]/g, "").toLowerCase() || "game"}.exe`
        : null;
    if (!exeName) continue;
    const id = String(app.id);
    if (!unique.has(id)) unique.set(id, { id, name: app?.name ?? "Unknown", exe: exeName });
  }
  if (unique.size === 0) throw new Error("no games");
  return [...unique.values()];
}

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function gametimeSessionEvents(game, baseMs, fingerprint, state) {
  const durationMs = Math.max(360000, Math.round(baseMs));
  const sessionId = uuid();
  const now = Date.now();
  const start = Math.max(0, now - durationMs);
  const launch = {
    client_track_timestamp: now,
    client_heartbeat_session_id: state.heartbeat,
    game: game.name,
    game_id: game.id,
    verified: true,
    elevated: false,
    is_launcher: false,
    game_platform: "desktop",
    detection_method: "verified_game",
    is_overlay_enabled: false,
    is_overlay_game_enabled: true,
    is_overlay_game_source: "OOP_DEFAULT_DATABASE",
    fullscreen_type: "UNKNOWN",
    hardware_display_count: 1,
    overlay_method: "Disabled",
    activity_status_enabled: true,
    activity_status_shared_guilds: [],
    current_user_status: "online",
    game_detection_enabled: true,
    executable_path: game.exe,
    voice_channel_id: null,
    voice_channel_type: null,
    voice_channel_bitrate: null,
    voice_channel_guild_id: null,
    hidden_by_distributor: false,
    game_metadata: null,
    executable_fingerprint: fingerprint,
    client_performance_cpu: null,
    client_performance_memory: null,
    cpu_core_count: null,
    accessibility_features: 0,
    rendered_locale: "en-US",
    launch_signature: state.signature,
    client_rtc_state: null,
    client_app_state: "focused",
    client_send_timestamp: now,
  };
  const events = [
    {
      type: "running_game_heartbeat",
      properties: {
        client_track_timestamp: start,
        client_heartbeat_session_id: state.heartbeat,
        game_id: game.id,
        game_name: game.name,
        game_metadata: null,
        game_executable: game.exe,
        game_detection_enabled: true,
        initial_heartbeat: true,
        final_heartbeat: false,
        game_session_id: sessionId,
        duration_tracked_ms: 0,
        rtc_connection_id: null,
        media_session_id: null,
        launch_signature: state.signature,
        client_app_state: "focused",
        client_send_timestamp: start,
      },
    },
    { type: "launch_game", properties: launch },
    {
      type: "running_game_heartbeat",
      properties: {
        client_track_timestamp: now,
        client_heartbeat_session_id: state.heartbeat,
        game_id: game.id,
        game_name: game.name,
        game_metadata: null,
        game_executable: game.exe,
        game_detection_enabled: true,
        initial_heartbeat: false,
        final_heartbeat: true,
        game_session_id: sessionId,
        duration_tracked_ms: durationMs,
        rtc_connection_id: null,
        media_session_id: null,
        launch_signature: state.signature,
        client_app_state: "focused",
        client_send_timestamp: now,
      },
    },
  ];
  for (const ev of events) ev.properties.event_sequence_number = ++state.sequence;
  return { events, hours: durationMs / 3600000 };
}

export async function runGameTime({ token, hours, games, log }) {
  const ctx = await getAuthContext(token);
  ctx.fingerprint = fingerprintFor(ctx.userId);
  const catalog = shuffle(await getCatalog(token));
  const selected = catalog.slice(0, Math.min(games, catalog.length));
  const hoursPerGame = hours / selected.length;
  const baseDurationMs = Math.round(hoursPerGame * 3600 * 1000);
  const state = { heartbeat: uuid(), signature: uuid(), sequence: 0 };
  let credited = 0, forged = 0;
  const batchSize = 25;
  const totalBatches = Math.ceil(selected.length / batchSize);
  for (let offset = 0; offset < selected.length; offset += batchSize) {
    if (globalThis.__badgeStop) break;
    const chunk = selected.slice(offset, offset + batchSize);
    const allEvents = [];
    let chunkHours = 0;
    for (const g of chunk) {
      const r = gametimeSessionEvents(g, baseDurationMs, ctx.fingerprint, state);
      allEvents.push(...r.events);
      chunkHours += r.hours;
    }
    try {
      await http(ctx.token, "POST", "/science", { token: ctx.analyticsToken, events: allEvents });
      forged += chunk.length;
      credited += chunkHours;
      log(`batch ${Math.floor(offset / batchSize) + 1}/${totalBatches} ok (+${chunkHours.toFixed(1)}h, total ${credited.toFixed(0)}h)`);
    } catch (e) {
      if (e.status === 429) { await sleep(5000); log("rate limited, cooling 5s"); }
      else log(`batch rejected: ${e.message}`);
    }
    if (offset + batchSize < selected.length) await sleep(450);
  }
  return { forged, credited, total: selected.length };
}

function playedSessionEvents(game, durationMs, fingerprint, idx) {
  const sessionId = uuid();
  const offsetMs = idx * (25 * 60 * 1000);
  const now = Date.now() - offsetMs;
  const start = Math.max(0, now - durationMs);
  const winExe = game.exe || `${game.name.toLowerCase().replace(/[^a-z0-9]+/g, "")}.exe`;
  const launchSig = uuid();
  const hb = uuid();
  let seq = 0;
  const nextSeq = () => ++seq;
  const launchProps = {
    client_track_timestamp: start + 200,
    client_heartbeat_session_id: hb,
    event_sequence_number: nextSeq(),
    game: game.name,
    game_id: game.id,
    verified: true,
    elevated: false,
    is_launcher: false,
    game_platform: "desktop",
    detection_method: "verified_game",
    is_overlay_enabled: false,
    is_overlay_game_enabled: true,
    is_overlay_game_source: "OOP_DEFAULT_DATABASE",
    fullscreen_type: "UNKNOWN",
    hardware_display_count: 1,
    overlay_method: "Disabled",
    activity_status_enabled: true,
    activity_status_shared_guilds: [],
    current_user_status: "online",
    game_detection_enabled: true,
    executable_path: winExe,
    voice_channel_id: null,
    voice_channel_type: null,
    voice_channel_bitrate: null,
    voice_channel_guild_id: null,
    hidden_by_distributor: false,
    game_metadata: null,
    executable_fingerprint: fingerprint,
    client_performance_cpu: null,
    client_performance_memory: null,
    cpu_core_count: null,
    accessibility_features: 0,
    rendered_locale: "en-US",
    launch_signature: launchSig,
    client_rtc_state: null,
    client_app_state: "focused",
    client_send_timestamp: start + 200,
  };
  return [
    {
      type: "running_game_heartbeat",
      properties: {
        client_track_timestamp: start,
        client_heartbeat_session_id: hb,
        event_sequence_number: nextSeq(),
        game_id: game.id,
        game_name: game.name,
        game_metadata: null,
        game_executable: winExe,
        game_detection_enabled: true,
        initial_heartbeat: true,
        final_heartbeat: false,
        game_session_id: sessionId,
        duration_tracked_ms: 0,
        rtc_connection_id: null,
        media_session_id: null,
        launch_signature: launchSig,
        client_app_state: "focused",
        client_send_timestamp: start,
      },
    },
    { type: "launch_game", properties: launchProps },
    {
      type: "running_game_heartbeat",
      properties: {
        client_track_timestamp: now,
        client_heartbeat_session_id: hb,
        event_sequence_number: nextSeq(),
        game_id: game.id,
        game_name: game.name,
        game_metadata: null,
        game_executable: winExe,
        game_detection_enabled: true,
        initial_heartbeat: false,
        final_heartbeat: true,
        game_session_id: sessionId,
        duration_tracked_ms: durationMs,
        rtc_connection_id: null,
        media_session_id: null,
        launch_signature: launchSig,
        client_app_state: "focused",
        client_send_timestamp: now,
      },
    },
  ];
}

export async function runPlayedGames({ token, count, hours, log }) {
  const ctx = await getAuthContext(token);
  ctx.fingerprint = fingerprintFor(ctx.userId);
  const catalog = shuffle(await getCatalog(token));
  const total = Math.min(count, catalog.length);
  const durationMs = Math.round(hours * 3600 * 1000);
  const games = catalog.slice(0, total);
  let claimed = 0;
  const batchSize = 5;
  for (let i = 0; i < games.length; i += batchSize) {
    if (globalThis.__badgeStop) break;
    const chunk = games.slice(i, i + batchSize);
    const events = chunk.flatMap((g, idx) => playedSessionEvents(g, durationMs, ctx.fingerprint, i + idx));
    try {
      await http(ctx.token, "POST", "/science", { token: ctx.analyticsToken, events });
      claimed += chunk.length;
      log(`progress: ${claimed}/${games.length} games accepted`);
    } catch (e) {
      if (e.status === 429) { await sleep(5000); log("rate limited, cooling 5s"); }
      else log(`batch rejected: ${e.message}`);
    }
    if (i + batchSize < games.length) await sleep(4000);
  }
  return { claimed, total: games.length };
}

const HOUSES = { bravery: 1, brilliance: 2, balance: 3 };

export async function runHypesquad(token, house) {
  const houseId = HOUSES[String(house).toLowerCase()] ?? Number(house);
  if (!houseId || houseId < 1 || houseId > 3) throw new Error("invalid house (bravery/brilliance/balance)");
  const res = await http(token, "POST", "/hypesquad/online", { house_id: houseId });
  return res;
}
