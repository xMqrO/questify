import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { Routes } from "discord.js";
import { runAccount, listQuests, setTokenUA, getTokenUA, diagnoseQuests } from "./quest-core.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const API = "https://discord.com/api/v10";

// ---------------- log ring buffer (captures everything the bot prints) ----------------
const LOG_LIMIT = 600;
const logLines = [];
let logSeq = 0;

function record(level, args) {
  const msg = args
    .map((a) => {
      if (typeof a === "string") return a;
      if (a instanceof Error) return a.stack || a.message;
      try {
        return JSON.stringify(a);
      } catch {
        return String(a);
      }
    })
    .join(" ");
  logLines.push({ n: ++logSeq, t: Date.now(), level, msg: msg.slice(0, 4000) });
  while (logLines.length > LOG_LIMIT) logLines.shift();
}

export function captureLogs() {
  for (const level of ["log", "info", "warn", "error"]) {
    const original = console[level].bind(console);
    console[level] = (...args) => {
      record(level, args);
      original(...args);
    };
  }
}

// ---------------- helpers ----------------
const isSnowflake = (s) => /^\d{15,20}$/.test(String(s || ""));

function findGuild(client, key) {
  const guilds = [...client.guilds.cache.values()];
  if (!key) return null;
  if (isSnowflake(key)) return guilds.find((g) => g.id === key) || null;
  const q = key.toLowerCase();
  return (
    guilds.find((g) => g.name.toLowerCase() === q) ||
    guilds.find((g) => g.name.toLowerCase().replace(/\s+/g, "-") === q.replace(/\s+/g, "-")) ||
    guilds.find((g) => g.name.toLowerCase().includes(q)) ||
    null
  );
}

function findChannel(guild, key) {
  if (!key) return null;
  if (isSnowflake(key)) return guild.channels.cache.get(key) || null;
  const cleaned = key.replace(/^#/, "").toLowerCase();
  const all = [...guild.channels.cache.values()];
  return (
    all.find((c) => c.name.toLowerCase() === cleaned) ||
    all.find((c) => c.name.toLowerCase().includes(cleaned)) ||
    null
  );
}

function findRole(guild, key) {
  if (!key) return null;
  if (isSnowflake(key)) return guild.roles.cache.get(key) || null;
  const q = key.replace(/^@/, "").toLowerCase();
  const all = [...guild.roles.cache.values()];
  return (
    all.find((r) => r.name.toLowerCase() === q) ||
    all.find((r) => r.name.toLowerCase().includes(q)) ||
    null
  );
}

// Member rosters are fetched over REST (the gateway only sends us cached ids),
// so this works without the privileged members intent.
const memberCache = new Map();

async function guildMembers(guild) {
  const hit = memberCache.get(guild.id);
  if (hit && Date.now() - hit.at < 60_000) return hit.list;
  const fetched = await guild.members.list({ limit: 1000 }).catch(() => null);
  const list = fetched ? [...fetched.values()] : [...guild.members.cache.values()];
  if (fetched) memberCache.set(guild.id, { at: Date.now(), list });
  return list;
}

async function findMember(guild, key) {
  if (!key) return null;
  if (isSnowflake(key)) {
    return guild.members.cache.get(key) || (await guild.members.fetch(key).catch(() => null));
  }
  const q = key.replace(/^@/, "").toLowerCase();
  const found = await guild.members.search({ query: q, limit: 10 }).catch(() => null);
  if (found?.size) {
    return (
      found.find((m) => m.user.username.toLowerCase() === q || m.displayName.toLowerCase() === q) ||
      found.first()
    );
  }
  const list = await guildMembers(guild);
  return list.find((m) => m.user.username.toLowerCase() === q || m.displayName.toLowerCase() === q) ?? null;
}

const dur = (ms) => {
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return [d ? `${d}d` : "", h ? `${h}h` : "", `${m}m`].filter(Boolean).join(" ");
};

// ---------------- Discord REST ----------------
async function discord(method, pathname, { body, headers } = {}) {
  const res = await fetch(API + pathname, {
    method,
    headers: {
      authorization: `Bot ${process.env.BOT_TOKEN}`,
      ...(body ? { "content-type": "application/json" } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return { ok: true, status: 204, data: null };
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { ok: res.ok, status: res.status, data };
}

const avatarUrl = (author) =>
  author.avatar
    ? `https://cdn.discordapp.com/avatars/${author.id}/${author.avatar}.${author.avatar.startsWith("a_") ? "gif" : "png"}?size=64`
    : `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(author.id) >> 22n) % 6}.png`;

const collectV2 = (components, blocks, images) => {
  for (const c of components || []) {
    if (typeof c.content === "string" && c.content.trim()) blocks.push(c.content);
    if (c.accessory?.media?.url) images.push(c.accessory.media.url);
    for (const item of c.items || []) {
      if (item.media?.url) images.push(item.media.url);
    }
    if (c.components) collectV2(c.components, blocks, images);
  }
};

const mapV2 = (m) => {
  if (!(Number(m.flags) & 32768)) return null;
  const top = (m.components || []).find((c) => c.type === 17) || (m.components || [])[0];
  if (!top) return null;
  const blocks = [];
  const images = [];
  collectV2(top.components || [], blocks, images);
  return { color: top.accent_color ?? null, blocks, images };
};

const mapMessage = (m) => ({
  id: m.id,
  channel: m.channel_id,
  content: m.content ?? "",
  ts: Date.parse(m.timestamp),
  edited: m.edited_timestamp ? Date.parse(m.edited_timestamp) : null,
  pinned: Boolean(m.pinned),
  type: m.type,
  v2: mapV2(m),
  author: {
    id: m.author.id,
    username: m.author.username,
    global: m.author.global_name || m.author.username,
    avatar: avatarUrl(m.author),
    bot: Boolean(m.author.bot),
    color: null,
  },
  attachments: (m.attachments || []).map((a) => ({
    id: a.id,
    name: a.filename,
    url: a.url,
    proxy: a.proxy_url,
    size: a.size,
    type: a.content_type || "",
    width: a.width || null,
    height: a.height || null,
    spoiler: Boolean(a.spoiler),
  })),
  embeds: (m.embeds || []).map((e) => ({
    title: e.title || null,
    description: e.description || null,
    url: e.url || null,
    color: e.color ?? null,
    image: e.image?.url || null,
    thumbnail: e.thumbnail?.url || null,
    footer: e.footer?.text || null,
    fields: (e.fields || []).map((f) => ({ name: f.name, value: f.value, inline: f.inline })),
    author: e.author?.name || null,
  })),
  reactions: (m.reactions || []).map((r) => ({
    emoji: r.emoji.id ? `${r.emoji.name}:${r.emoji.id}` : r.emoji.name,
    name: r.emoji.name,
    id: r.emoji.id || null,
    count: r.count,
    me: Boolean(r.me),
    animated: Boolean(r.emoji.animated),
  })),
  reply: m.referenced_message
    ? {
        id: m.referenced_message.id,
        author: m.referenced_message.author?.username || "?",
        content: (m.referenced_message.content || "").slice(0, 160),
      }
    : null,
});

function channelSummary(c) {
  return {
    id: c.id,
    name: c.name,
    type: c.type,
    parentId: c.parentId || null,
    position: c.rawPosition ?? c.position ?? 0,
    topic: c.topic || null,
    nsfw: Boolean(c.nsfw),
  };
}

// ---------------- console commands ----------------
function buildCommands({ client, db, dec, startedAt }) {
  const cmd = {};

  cmd.help = () => {
    const list = Object.keys(cmd).sort();
    return [
      "Available commands:",
      ...list.map((c) => `  ${c}`),
      "",
      "guild/role/channel/member can be an id or a name (partial match ok).",
      "Examples:",
      "  say 1524089115484749914 general hello there",
      "  role add skid @user Member",
      "  dm 1479899069655547956 hi",
      "  quest run 1479899069655547956",
    ].join("\n");
  };

  cmd.ping = () => `pong — heartbeat ${client.ws.ping}ms, up ${dur(Date.now() - startedAt)}`;

  cmd.stats = () => {
    const g = client.guilds.cache.size;
    const users = client.guilds.cache.reduce((a, x) => a + (x.memberCount || 0), 0);
    return [
      `bot: ${client.user?.tag ?? "?"}`,
      `guilds: ${g}`,
      `members reachable: ${users}`,
      `ws ping: ${client.ws.ping}ms`,
      `uptime: ${dur(Date.now() - startedAt)}`,
      `linked accounts: ${db.prepare("select count(*) c from tokens").get().c}`,
    ].join("\n");
  };

  cmd.guilds = () => {
    const rows = [...client.guilds.cache.values()].sort((a, b) => (b.memberCount || 0) - (a.memberCount || 0));
    if (!rows.length) return "not in any guilds";
    return rows.map((g) => `${g.id}  ${g.name}  (${g.memberCount ?? "?"} members)`).join("\n");
  };

  cmd.guild = (args) => {
    const g = findGuild(client, args[0]);
    if (!g) return `no guild matching "${args[0] ?? ""}" — run \`guilds\``;
    return [
      `${g.name} (${g.id})`,
      `owner: ${g.ownerId}`,
      `members: ${g.memberCount}`,
      `roles: ${g.roles.cache.size}`,
      `channels: ${g.channels.cache.size}`,
      `created: ${g.createdAt.toISOString().slice(0, 10)}`,
    ].join("\n");
  };

  cmd.roles = (args) => {
    const g = findGuild(client, args[0]);
    if (!g) return `no guild matching "${args[0] ?? ""}"`;
    return [...g.roles.cache.values()]
      .filter((r) => r.id !== g.id)
      .sort((a, b) => b.position - a.position)
      .map((r) => `${r.id}  ${r.name}  (${r.hexColor}, ${r.members.size} members)`)
      .join("\n");
  };

  cmd.channels = (args) => {
    const g = findGuild(client, args[0]);
    if (!g) return `no guild matching "${args[0] ?? ""}"`;
    return [...g.channels.cache.values()]
      .filter((c) => c.type === 0 || c.type === 2 || c.type === 5)
      .sort((a, b) => (a.rawPosition ?? 0) - (b.rawPosition ?? 0))
      .map((c) => `${c.id}  ${c.type === 2 ? "🔊" : c.type === 5 ? "📣" : "#"}${c.name}`)
      .join("\n");
  };

  cmd.members = async (args) => {
    const g = findGuild(client, args[0]);
    if (!g) return `no guild matching "${args[0] ?? ""}"`;
    const q = args.slice(1).join(" ").trim();
    const list = (await guildMembers(g))
      .filter((m) => {
        if (!q) return true;
        const needle = q.replace(/^@/, "").toLowerCase();
        return m.user.username.toLowerCase().includes(needle) || m.displayName.toLowerCase().includes(needle) || m.id === needle;
      })
      .slice(0, 30);
    if (!list.length) return "no members matched";
    return list.map((m) => `${m.id}  ${m.user.username}  (${m.displayName})`).join("\n");
  };

  cmd.say = async (args) => {
    const g = findGuild(client, args[0]);
    if (!g) return `no guild matching "${args[0] ?? ""}"`;
    const ch = findChannel(g, args[1]);
    if (!ch || typeof ch.send !== "function") return `no text channel matching "${args[1] ?? ""}"`;
    const text = args.slice(2).join(" ").trim();
    if (!text) return "usage: say <guild> <channel> <message>";
    const sent = await ch.send(text);
    return `sent in #${ch.name} (${g.name}) — message ${sent.id}`;
  };

  cmd.dm = async (args) => {
    const id = args[0];
    const text = args.slice(1).join(" ").trim();
    if (!isSnowflake(id) || !text) return "usage: dm <userId> <message>";
    const user = await client.users.fetch(id).catch(() => null);
    if (!user) return "user not found";
    await user.send(text);
    return `DM sent to ${user.tag}`;
  };

  cmd.nick = async (args) => {
    const [gKey, mKey, ...rest] = args;
    const g = findGuild(client, gKey);
    if (!g) return `no guild matching "${gKey ?? ""}"`;
    const m = await findMember(g, mKey);
    if (!m) return `no member matching "${mKey ?? ""}"`;
    const nick = rest.join(" ").trim() || null;
    await m.setNickname(nick);
    return nick ? `nickname of ${m.user.username} set to "${nick}"` : `nickname of ${m.user.username} cleared`;
  };

  cmd.invite = async (args) => {
    const g = findGuild(client, args[0]);
    if (!g) return `no guild matching "${args[0] ?? ""}"`;
    const ch = [...g.channels.cache.values()].find(
      (c) => typeof c.createInvite === "function" && c.permissionsFor(g.members.me)?.has("CreateInstantInvite"),
    );
    if (!ch) return "no channel where I can create an invite (missing Create Invite)";
    const inv = await ch.createInvite({ maxAge: 86400, maxUses: 0, reason: "dashboard" });
    return `https://discord.gg/${inv.code} (24h)`;
  };

  cmd.leave = async (args) => {
    const g = findGuild(client, args[0]);
    if (!g) return `no guild matching "${args[0] ?? ""}"`;
    if (args[1] !== "confirm") return `this removes the bot from "${g.name}" — rerun with: leave ${g.id} confirm`;
    await g.leave();
    return `left ${g.name}`;
  };

  cmd.role = async (args) => {
    const [action, gKey, mKey, ...roleParts] = args;
    if (!["add", "remove"].includes(action)) return "usage: role add|remove <guild> <user> <role>";
    const g = findGuild(client, gKey);
    if (!g) return `no guild matching "${gKey ?? ""}"`;
    const m = await findMember(g, mKey);
    if (!m) return `no member matching "${mKey ?? ""}"`;
    const role = findRole(g, roleParts.join(" "));
    if (!role) return `no role matching "${roleParts.join(" ")}" — run \`roles ${g.id}\``;
    if (action === "add") {
      await m.roles.add(role, "dashboard");
      return `added ${role.name} to ${m.user.username}`;
    }
    await m.roles.remove(role, "dashboard");
    return `removed ${role.name} from ${m.user.username}`;
  };

  cmd.del = async (args) => {
    const [chId, msgId] = args;
    if (!isSnowflake(chId) || !isSnowflake(msgId)) return "usage: del <channelId> <messageId>";
    const r = await discord("DELETE", `/channels/${chId}/messages/${msgId}`);
    return r.ok ? "deleted" : `failed: ${r.status} ${r.data?.message ?? ""}`;
  };

  cmd.quest = async (args) => {
    const [action, userId] = args;
    if (!isSnowflake(userId)) return "usage: quest run|list <userId>";
    const row = db.prepare("SELECT blob, ua FROM tokens WHERE user_id = ?").get(userId);
    if (!row) return "no token stored for that user (they need /quests link)";
    const token = dec(row.blob);
    if (row.ua) setTokenUA(token, row.ua);

    if (action === "list") {
      const { items } = await listQuests(token);
      const active = items.filter((q) => q.status === "active");
      return [`${active.length} active / ${items.length} total`, ...active.map((q) => `${q.id}  ${q.name}`)].join("\n");
    }

    if (action === "run") {
      const log = (m) => console.log(`[dash:${userId}] ${m}`);
      runAccount({ token, log }).catch((e) => console.log(`[dash:${userId}] failed: ${e.message}`));
      return `quest run started for ${userId} — watch the console`;
    }

    if (action === "diag") {
      const d = await diagnoseQuests(token);
      const lines = [`total=${d.total} excluded=${d.excluded}  ${JSON.stringify(d.byReason)}`];
      for (const it of d.items) {
        if (it.reason === "runnable") continue;
        lines.push(`${it.reason.padEnd(20)} ${it.type || "-"}/${it.key || "-"} tasks=[${it.taskKeys.join(",")}] ${it.name}`);
      }
      const runnable = d.items.filter((i) => i.reason === "runnable");
      lines.push(`runnable=${runnable.length}: ${runnable.map((i) => `${i.type}:${i.name}`).join(" | ")}`);
      lines.push(`--- excluded by Discord (${d.excludedItems.length}) ---`);
      for (const it of d.excludedItems) lines.push(`excluded  tasks=[${it.taskKeys.join(",")}] ${it.name}`);
      return lines.join("\n");
    }

    return "usage: quest diag|run|list <userId>";
  };

  return cmd;
}

// ---------------- token listing (linked accounts) ----------------
const tokenChecks = new Map();
const CHECK_TTL = 60_000;

const maskToken = (t) => (t.length > 24 ? t.slice(0, 14) + "…" + t.slice(-4) : t.slice(0, 4) + "…");

const snowflakeDate = (id) => new Date(Number((BigInt(id) >> 22n) + 1420070400000n)).toISOString();

// Discord binds a token to the client that created it. The check must present
// the SAME identity the token will later run under, or the probe itself revokes
// it. `ua` is the browser UA the user extracted the token in (stored per token);
// quest requests for this token reuse it via setTokenUA.
async function liveCheck(raw, ua) {
  const agent = ua || getTokenUA(raw);
  try {
    const r = await fetch(`${API}/users/@me`, {
      headers: { Authorization: raw, "User-Agent": agent },
    });
    if (r.status === 401 || r.status === 403) {
      return { status: r.status, valid: false, error: r.status === 401 ? "session revoked" : "forbidden" };
    }
    if (!r.ok) return { status: r.status, valid: false, error: `HTTP ${r.status}` };
    const j = await r.json();
    const avatar = j.avatar
      ? `https://cdn.discordapp.com/avatars/${j.id}/${j.avatar}.${j.avatar.startsWith("a_") ? "gif" : "png"}?size=64`
      : `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(j.id) >> 22n) % 6}.png`;
    return {
      status: 200,
      valid: true,
      profile: {
        id: j.id,
        username: j.username,
        global: j.global_name || j.username,
        avatar,
        email: j.email || null,
        phone: j.phone || null,
        verified: Boolean(j.verified),
        mfa: Boolean(j.mfa_enabled),
        locale: j.locale || null,
        premium: j.premium_type ?? 0,
        flags: j.flags ?? 0,
        created: snowflakeDate(j.id),
      },
    };
  } catch (e) {
    return { status: 0, valid: false, error: e.message };
  }
}

// ---------------- pending uploads (two-phase: raw upload, then send) ----------------
const uploads = new Map();
const UPLOAD_TTL = 15 * 60_000;

setInterval(() => {
  const now = Date.now();
  for (const [id, f] of uploads) if (now - f.at > UPLOAD_TTL) uploads.delete(id);
}, 60_000).unref();

// ---------------- http server ----------------
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

import { DASHBOARD_HTML } from "./dashboard-html.js";

export function startDashboard({ client, db, dec }) {
  const startedAt = Date.now();
  const token = process.env.DASHBOARD_TOKEN || crypto.randomBytes(12).toString("hex");
  if (!process.env.DASHBOARD_TOKEN) {
    console.log(`[dashboard] DASHBOARD_TOKEN not set — generated: ${token}`);
  }

  const publicDir = path.join(__dirname, "public");
  const commands = buildCommands({ client, db, dec, startedAt });

  const send = (res, code, body, type = "application/json") => {
    const buf = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === "string" ? body : JSON.stringify(body));
    res.writeHead(code, {
      "content-type": type,
      "content-length": buf.length,
      "cache-control": "no-store",
    });
    res.end(buf);
  };

  const authorized = (req) => {
    const given = req.headers["x-dash-token"] || new URL(req.url, "http://x").searchParams.get("token") || "";
    const a = Buffer.from(String(given));
    const b = Buffer.from(token);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  };

  const readBody = async (req, limit) => {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > limit) throw Object.assign(new Error("payload too large"), { code: 413 });
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  };

  const jsonBody = async (req, limit = 100_000) => {
    const buf = await readBody(req, limit);
    if (!buf.length) return {};
    return JSON.parse(buf.toString("utf8"));
  };

  const guildPayload = (g) => ({
    id: g.id,
    name: g.name,
    icon: g.iconURL({ size: 128, extension: "png" }),
    banner: g.bannerURL({ size: 600 }) || null,
    description: g.description || null,
    members: g.memberCount,
    ownerId: g.ownerId,
    createdAt: g.createdAt,
    roles: [...g.roles.cache.values()]
      .filter((r) => r.id !== g.id)
      .sort((a, b) => b.position - a.position)
      .map((r) => ({ id: r.id, name: r.name, color: r.hexColor, position: r.position, members: r.members.size, managed: r.managed })),
    channels: [...g.channels.cache.values()]
      .filter((c) => [0, 2, 4, 5, 13, 15].includes(c.type))
      .sort((a, b) => (a.rawPosition ?? 0) - (b.rawPosition ?? 0))
      .map(channelSummary),
  });

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const pathname = url.pathname;

    try {
      // SPA fallback: any non-API GET (/, /servers, /tokens, /guild/<id>/<ch>) serves the dashboard shell.
      if (req.method === "GET" && !pathname.startsWith("/api/") && !pathname.startsWith("/assets/")) {
        return send(res, 200, DASHBOARD_HTML, MIME[".html"]);
      }

      if (pathname.startsWith("/assets/")) {
        const file = path.join(publicDir, path.basename(pathname));
        if (!fs.existsSync(file)) return send(res, 404, { error: "not found" });
        return send(res, 200, fs.readFileSync(file), MIME[path.extname(file)] || "application/octet-stream");
      }

      if (!authorized(req)) return send(res, 401, { error: "invalid dashboard token" });

      if (pathname === "/api/me") {
        return send(res, 200, {
          user: {
            tag: client.user?.tag ?? null,
            id: client.user?.id ?? null,
            username: client.user?.username ?? null,
            avatar: client.user?.displayAvatarURL({ size: 64 }) ?? null,
          },
          ping: client.ws.ping,
          uptime: Date.now() - startedAt,
          guilds: [...client.guilds.cache.values()]
            .sort((a, b) => (b.memberCount || 0) - (a.memberCount || 0))
            .map((g) => ({
              id: g.id,
              name: g.name,
              icon: g.iconURL({ size: 128, extension: "png" }),
              members: g.memberCount,
              ownerId: g.ownerId,
            })),
        });
      }

      if (pathname === "/api/guild") {
        const g = findGuild(client, url.searchParams.get("id"));
        if (!g) return send(res, 404, { error: "guild not found" });
        return send(res, 200, guildPayload(g));
      }

      if (pathname === "/api/members") {
        const g = findGuild(client, url.searchParams.get("id"));
        if (!g) return send(res, 404, { error: "guild not found" });
        const q = (url.searchParams.get("q") || "").replace(/^@/, "").toLowerCase();
        const all = await guildMembers(g);
        const rolePos = new Map(g.roles.cache.map((r) => [r.id, r.position]));
        const members = all
          .filter((m) => {
            if (!q) return true;
            return m.user.username.toLowerCase().includes(q) || m.displayName.toLowerCase().includes(q) || m.id === q;
          })
          .map((m) => {
            const roles = [...m.roles.cache.values()].filter((r) => r.id !== g.id);
            const top = roles.sort((a, b) => b.position - a.position)[0] || null;
            return {
              id: m.id,
              username: m.user.username,
              display: m.displayName,
              avatar: m.user.displayAvatarURL({ size: 64 }),
              bot: m.user.bot,
              joined: m.joinedTimestamp,
              roleIds: roles.map((r) => r.id),
              topRole: top ? { name: top.name, color: top.hexColor, position: top.position } : null,
              topPosition: top ? top.position : 0,
            };
          })
          .sort((a, b) => b.topPosition - a.topPosition || a.display.localeCompare(b.display));
        return send(res, 200, { members, total: all.length });
      }

      if (pathname === "/api/member" && req.method === "GET") {
        const g = findGuild(client, url.searchParams.get("guild"));
        if (!g) return send(res, 404, { error: "guild not found" });
        const uid = String(url.searchParams.get("user") || "");
        if (!isSnowflake(uid)) return send(res, 400, { error: "bad user id" });
        const m = await g.members.fetch(uid).catch(() => null);
        if (!m) return send(res, 404, { error: "that user is not in this server" });

        const me = g.members.me;
        const canManage = Boolean(me?.permissions.has("ManageRoles"));
        const myTop = me?.roles.highest.position ?? 0;
        const roleLite = (r) => ({
          id: r.id,
          name: r.name,
          color: r.hexColor,
          position: r.position,
          managed: r.managed,
          hoist: r.hoist,
        });
        const memberRoles = [...m.roles.cache.values()]
          .filter((r) => r.id !== g.id)
          .sort((a, b) => b.position - a.position)
          .map(roleLite);
        const allRoles = [...g.roles.cache.values()]
          .filter((r) => r.id !== g.id)
          .sort((a, b) => b.position - a.position)
          .map((r) => ({ ...roleLite(r), assignable: canManage && !r.managed && r.position < myTop }));

        return send(res, 200, {
          id: m.id,
          username: m.user.username,
          global: m.globalName || m.user.global_name || m.user.username,
          avatar: m.user.displayAvatarURL({ size: 128 }),
          banner: m.user.bannerURL?.({ size: 600 }) || null,
          bot: m.user.bot,
          joined: m.joinedTimestamp,
          created: m.user.createdTimestamp,
          status: null,
          topColor: memberRoles.find((r) => r.color && r.color !== "#000000")?.color || null,
          roles: memberRoles,
          roleIds: memberRoles.map((r) => r.id),
          allRoles,
          canManage,
          myTop,
        });
      }

      if (pathname === "/api/member/roles" && req.method === "POST") {
        const body = await jsonBody(req);
        const g = findGuild(client, String(body.guild || ""));
        if (!g) return send(res, 404, { error: "guild not found" });
        const m = await g.members.fetch(String(body.user || "")).catch(() => null);
        if (!m) return send(res, 404, { error: "that user is not in this server" });
        const role = g.roles.cache.get(String(body.role || ""));
        if (!role) return send(res, 404, { error: "role not found" });
        const action = body.action === "remove" ? "remove" : "add";
        try {
          if (action === "add") await m.roles.add(role, "dashboard");
          else await m.roles.remove(role, "dashboard");
        } catch (e) {
          return send(res, 400, { error: e.message || "discord rejected the change" });
        }
        memberCache.delete(g.id);
        return send(res, 200, {
          ok: true,
          action,
          role: { id: role.id, name: role.name, color: role.hexColor },
          roleIds: [...m.roles.cache.values()].filter((r) => r.id !== g.id).map((r) => r.id),
        });
      }

      if (pathname === "/api/messages" && req.method === "GET") {
        const channel = url.searchParams.get("channel");
        if (!isSnowflake(channel)) return send(res, 400, { error: "bad channel" });
        const query = { limit: String(Math.min(Number(url.searchParams.get("limit") || 50), 100)) };
        const before = url.searchParams.get("before");
        const after = url.searchParams.get("after");
        if (before) query.before = before;
        if (after) query.after = after;
        const r = await discord("GET", `/channels/${channel}/messages?${new URLSearchParams(query)}`);
        if (!r.ok) return send(res, r.status, { error: r.data?.message || "discord error", code: r.data?.code });
        return send(res, 200, { messages: r.data.map(mapMessage).reverse() });
      }

      if (pathname === "/api/upload" && req.method === "POST") {
        const name = decodeURIComponent(req.headers["x-file-name"] || "file");
        const type = req.headers["content-type"] || "application/octet-stream";
        const buf = await readBody(req, 25 * 1024 * 1024);
        const id = crypto.randomBytes(9).toString("base64url");
        uploads.set(id, { name: name.slice(0, 200), type, buf, at: Date.now() });
        return send(res, 200, { id, name, size: buf.length, type });
      }

      if (pathname === "/api/send" && req.method === "POST") {
        const body = await jsonBody(req);
        const channel = String(body.channel || "");
        if (!isSnowflake(channel)) return send(res, 400, { error: "bad channel" });
        const content = String(body.content || "").slice(0, 4000);
        const files = (Array.isArray(body.attachments) ? body.attachments : [])
          .map((id) => uploads.get(String(id)))
          .filter(Boolean)
          .slice(0, 10);
        if (!content.trim() && !files.length) return send(res, 400, { error: "empty message" });

        const payload = { content };
        if (body.reply && isSnowflake(String(body.reply))) {
          payload.message_reference = { message_id: String(body.reply), channel_id: channel, fail_if_not_exists: false };
        }

        let result;
        if (files.length) {
          const fd = new FormData();
          fd.append("payload_json", JSON.stringify(payload));
          files.forEach((f, i) => {
            fd.append(`files[${i}]`, new Blob([f.buf], { type: f.type || "application/octet-stream" }), f.name);
          });
          const r = await fetch(`${API}/channels/${channel}/messages`, {
            method: "POST",
            headers: { authorization: `Bot ${process.env.BOT_TOKEN}` },
            body: fd,
          });
          const data = await r.json().catch(() => null);
          result = { ok: r.ok, status: r.status, data };
        } else {
          result = await discord("POST", `/channels/${channel}/messages`, { body: payload });
        }
        for (const id of body.attachments || []) uploads.delete(String(id));
        if (!result.ok) {
          return send(res, result.status, { error: result.data?.message || "send failed", code: result.data?.code });
        }
        return send(res, 200, { message: mapMessage(result.data) });
      }

      if (pathname === "/api/edit" && req.method === "POST") {
        const body = await jsonBody(req);
        const { channel, message, content } = body;
        if (!isSnowflake(String(channel)) || !isSnowflake(String(message))) return send(res, 400, { error: "bad ids" });
        if (!String(content || "").trim()) return send(res, 400, { error: "empty message" });
        const r = await discord("PATCH", `/channels/${channel}/messages/${message}`, {
          body: { content: String(content).slice(0, 4000) },
        });
        if (!r.ok) return send(res, r.status, { error: r.data?.message || "edit failed" });
        return send(res, 200, { message: mapMessage(r.data) });
      }

      if (pathname === "/api/delete" && req.method === "POST") {
        const body = await jsonBody(req);
        const { channel, message } = body;
        if (!isSnowflake(String(channel)) || !isSnowflake(String(message))) return send(res, 400, { error: "bad ids" });
        const r = await discord("DELETE", `/channels/${channel}/messages/${message}`);
        if (!r.ok) return send(res, r.status, { error: r.data?.message || "delete failed" });
        return send(res, 200, { ok: true });
      }

      if (pathname === "/api/react" && req.method === "POST") {
        const body = await jsonBody(req);
        const { channel, message, emoji, remove } = body;
        if (!isSnowflake(String(channel)) || !isSnowflake(String(message)) || !emoji) {
          return send(res, 400, { error: "bad request" });
        }
        const enc = String(emoji).includes(":") ? String(emoji) : encodeURIComponent(String(emoji));
        const r = await discord(
          remove ? "DELETE" : "PUT",
          `/channels/${channel}/messages/${message}/reactions/${enc}/@me`,
        );
        if (!r.ok) return send(res, r.status, { error: r.data?.message || "reaction failed" });
        return send(res, 200, { ok: true });
      }

      if (pathname === "/api/typing" && req.method === "POST") {
        const body = await jsonBody(req);
        if (!isSnowflake(String(body.channel))) return send(res, 400, { error: "bad channel" });
        await discord("POST", `/channels/${body.channel}/typing`);
        return send(res, 200, { ok: true });
      }

      if (pathname === "/api/invite" && req.method === "POST") {
        const body = await jsonBody(req);
        const g = findGuild(client, String(body.guild || ""));
        if (!g) return send(res, 404, { error: "guild not found" });
        const me = g.members.me;
        const channel =
          [...g.channels.cache.values()].find(
            (c) =>
              typeof c.createInvite === "function" &&
              me &&
              c.permissionsFor(me)?.has("CreateInstantInvite") &&
              c.permissionsFor(me)?.has("ViewChannel"),
          ) || null;
        if (!channel) return send(res, 400, { error: "no channel where the bot can create an invite" });
        const inv = await channel.createInvite({
          maxAge: Number(body.maxAge ?? 86400),
          maxUses: Number(body.maxUses ?? 0),
          unique: true,
          reason: `dashboard invite by ${body.by || "owner"}`,
        });
        return send(res, 200, {
          url: `https://discord.gg/${inv.code}`,
          code: inv.code,
          channel: { id: channel.id, name: channel.name },
          expires: inv.expiresAt,
        });
      }

      if (pathname === "/api/tokens" && req.method === "GET") {
        const filter = url.searchParams.get("filter") || "all";
        const rows = db.prepare("SELECT user_id, added_at, blob, banned, ua FROM tokens ORDER BY added_at DESC").all();
        const force = url.searchParams.get("force") === "1";
        const built = await Promise.all(
          rows.map(async (row) => {
            let raw = null;
            try {
              raw = dec(row.blob);
            } catch {}
            if (!raw) {
              return {
                user_id: row.user_id,
                added_at: row.added_at,
                banned: Boolean(row.banned),
                valid: false,
                status: 0,
                error: "cannot decrypt",
                masked: "—",
                profile: null,
              };
            }
            let ua = row.ua || null;
            if (!ua) {
              // First sighting of this token: bind it to the browser the user is
              // on right now, and persist so quest runs reuse the same identity.
              ua = req.headers["user-agent"] || null;
              if (ua) {
                db.prepare("UPDATE tokens SET ua = ? WHERE user_id = ?").run(ua, row.user_id);
                setTokenUA(raw, ua);
              }
            }
            let check = tokenChecks.get(row.user_id);
            if (force || !check || Date.now() - check.at > CHECK_TTL) {
              check = { at: Date.now(), ...(await liveCheck(raw, ua)) };
              tokenChecks.set(row.user_id, check);
            }
            return {
              user_id: row.user_id,
              added_at: row.added_at,
              banned: Boolean(row.banned),
              ua_bound: Boolean(ua),
              ua_browser: ua ? (ua.match(/(Edge|Edg|Chrome|Firefox|Safari|OPR|Opera)\/[\d.]+/)?.[1] || "other") : null,
              valid: check.valid,
              status: check.status,
              error: check.error || null,
              masked: maskToken(raw),
              profile: check.profile || null,
              checked_at: check.at,
            };
          }),
        );
        const valid = built.filter((e) => e.valid && !e.banned).length;
        const banned = built.filter((e) => e.banned).length;
        let entries = built;
        if (filter === "valid") entries = built.filter((e) => e.valid && !e.banned);
        else if (filter === "banned") entries = built.filter((e) => e.banned);
        return send(res, 200, {
          entries,
          summary: { total: built.length, valid, invalid: built.length - valid - banned, banned, checked_at: Date.now() },
        });
      }

      if (pathname === "/api/tokens/reveal" && req.method === "POST") {
        const { user_id } = await jsonBody(req);
        const row = db.prepare("SELECT blob FROM tokens WHERE user_id = ?").get(String(user_id));
        if (!row) return send(res, 404, { error: "no such linked account" });
        let raw;
        try {
          raw = dec(row.blob);
        } catch {
          return send(res, 500, { error: "cannot decrypt this token" });
        }
        return send(res, 200, { token: raw });
      }

      if (pathname === "/api/tokens/check" && req.method === "POST") {
        const { user_id } = await jsonBody(req);
        const row = db.prepare("SELECT blob, ua FROM tokens WHERE user_id = ?").get(String(user_id));
        if (!row) return send(res, 404, { error: "no such linked account" });
        let raw;
        try {
          raw = dec(row.blob);
        } catch {
          return send(res, 500, { error: "cannot decrypt this token" });
        }
        let ua = row.ua || null;
        if (!ua) {
          ua = req.headers["user-agent"] || null;
          if (ua) {
            db.prepare("UPDATE tokens SET ua = ? WHERE user_id = ?").run(ua, String(user_id));
            setTokenUA(raw, ua);
          }
        }
        const check = { at: Date.now(), ...(await liveCheck(raw, ua)) };
        tokenChecks.set(String(user_id), check);
        return send(res, 200, { user_id: String(user_id), ...check });
      }

      if (pathname === "/api/tokens/unlink" && req.method === "POST") {
        const { user_id } = await jsonBody(req);
        const info = db.prepare("DELETE FROM tokens WHERE user_id = ?").run(String(user_id));
        tokenChecks.delete(String(user_id));
        return send(res, 200, { removed: info.changes });
      }

      if (pathname === "/api/tokens/ban" && req.method === "POST") {
        const { user_id } = await jsonBody(req);
        const info = db.prepare("UPDATE tokens SET banned = 1 WHERE user_id = ?").run(String(user_id));
        return send(res, 200, { banned: info.changes });
      }

      if (pathname === "/api/tokens/unban" && req.method === "POST") {
        const { user_id } = await jsonBody(req);
        const info = db.prepare("UPDATE tokens SET banned = 0 WHERE user_id = ?").run(String(user_id));
        return send(res, 200, { unbanned: info.changes });
      }

      if (pathname === "/api/logs") {
        const after = Number(url.searchParams.get("after") || 0);
        return send(res, 200, { lines: logLines.filter((l) => l.n > after), next: logSeq });
      }

      if (pathname === "/api/exec" && req.method === "POST") {
        const parsed = await jsonBody(req, 10_000);
        const raw = String(parsed.cmd || "").trim().replace(/^\/+/, "");
        if (!raw) return send(res, 400, { error: "empty command" });
        const parts = raw.split(/\s+/);
        const name = parts.shift().toLowerCase();
        const fn = commands[name];
        if (!fn) return send(res, 200, { ok: false, output: `unknown command: ${name} — try help` });
        console.log(`[dashboard] > ${raw}`);
        try {
          const output = await fn(parts);
          console.log(`[dashboard] ${String(output).split("\n")[0]}`);
          return send(res, 200, { ok: true, output: String(output) });
        } catch (e) {
          console.log(`[dashboard] ! ${e.message}`);
          return send(res, 200, { ok: false, output: `${e.name || "Error"}: ${e.message}` });
        }
      }

      return send(res, 404, { error: "not found" });
    } catch (e) {
      if (e.code === 413) return send(res, 413, { error: "payload too large" });
      console.error(`[dashboard] ${e.stack || e.message}`);
      return send(res, 500, { error: e.message });
    }
  });

  const port = Number(process.env.PORT || 8080);
  server.listen(port, () => console.log(`[dashboard] listening on :${port}`));
  return server;
}
