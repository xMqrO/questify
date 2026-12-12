import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { runAccount, listQuests } from "./quest-core.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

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

// Member lists are fetched over REST (no privileged intent needed) and cached
// briefly; the gateway would only give us presence, not the roster.
const memberCache = new Map();

async function guildMembers(guild) {
  const hit = memberCache.get(guild.id);
  if (hit && Date.now() - hit.at < 60_000) return hit.list;
  const fetched = await guild.members.list({ limit: 1000 }).catch(() => null);
  const list = fetched ? [...fetched.values()] : [...guild.members.cache.values()];
  if (fetched) memberCache.set(guild.id, { at: Date.now(), list });
  return list;
}

const memberMatches = (m, q) => {
  if (!q) return true;
  const needle = q.replace(/^@/, "").toLowerCase();
  return (
    m.user.username.toLowerCase().includes(needle) ||
    m.displayName.toLowerCase().includes(needle) ||
    m.id === needle
  );
};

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
    const list = (await guildMembers(g)).filter((m) => memberMatches(m, q)).slice(0, 30);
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

  cmd.quest = async (args) => {
    const [action, userId] = args;
    if (!isSnowflake(userId)) return "usage: quest run|list <userId>";
    const row = db.prepare("SELECT blob FROM tokens WHERE user_id = ?").get(userId);
    if (!row) return "no token stored for that user (they need /quests link)";
    const token = dec(row.blob);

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

    return "usage: quest run|list <userId>";
  };

  return cmd;
}

// ---------------- http server ----------------
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".svg": "image/svg+xml" };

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
    res.writeHead(code, { "content-type": type, "content-length": buf.length, "cache-control": "no-store" });
    res.end(buf);
  };

  const authorized = (req) => {
    const given = req.headers["x-dash-token"] || new URL(req.url, "http://x").searchParams.get("token") || "";
    const a = Buffer.from(String(given));
    const b = Buffer.from(token);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  };

  const guildSummary = (g) => ({
    id: g.id,
    name: g.name,
    icon: g.iconURL({ size: 64 }),
    members: g.memberCount,
    ownerId: g.ownerId,
  });

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const pathname = url.pathname;

    try {
      if (pathname === "/" || pathname === "/dashboard") {
        let html = fs.readFileSync(path.join(publicDir, "dashboard.html"));
        return send(res, 200, html, MIME[".html"]);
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
            avatar: client.user?.displayAvatarURL({ size: 64 }) ?? null,
          },
          ping: client.ws.ping,
          uptime: Date.now() - startedAt,
          guilds: [...client.guilds.cache.values()]
            .sort((a, b) => (b.memberCount || 0) - (a.memberCount || 0))
            .map(guildSummary),
        });
      }

      if (pathname === "/api/guild") {
        const g = findGuild(client, url.searchParams.get("id"));
        if (!g) return send(res, 404, { error: "guild not found" });
        return send(res, 200, {
          ...guildSummary(g),
          createdAt: g.createdAt,
          roles: [...g.roles.cache.values()]
            .filter((r) => r.id !== g.id)
            .sort((a, b) => b.position - a.position)
            .map((r) => ({ id: r.id, name: r.name, color: r.hexColor, members: r.members.size, managed: r.managed })),
          channels: [...g.channels.cache.values()]
            .filter((c) => [0, 2, 5].includes(c.type))
            .sort((a, b) => (a.rawPosition ?? 0) - (b.rawPosition ?? 0))
            .map((c) => ({ id: c.id, name: c.name, type: c.type })),
        });
      }

      if (pathname === "/api/members") {
        const g = findGuild(client, url.searchParams.get("id"));
        if (!g) return send(res, 404, { error: "guild not found" });
        const q = url.searchParams.get("q") || "";
        const all = await guildMembers(g);
        const members = all
          .filter((m) => memberMatches(m, q))
          .slice(0, 50)
          .map((m) => ({
            id: m.id,
            username: m.user.username,
            display: m.displayName,
            avatar: m.user.displayAvatarURL({ size: 32 }),
            roles: [...m.roles.cache.values()].filter((r) => r.id !== g.id).map((r) => r.name),
          }));
        return send(res, 200, { members, total: all.length, queryable: true });
      }

      if (pathname === "/api/logs") {
        const after = Number(url.searchParams.get("after") || 0);
        return send(res, 200, {
          lines: logLines.filter((l) => l.n > after),
          next: logSeq,
        });
      }

      if (pathname === "/api/exec" && req.method === "POST") {
        let body = "";
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 10000) return send(res, 413, { error: "too large" });
        }
        let parsed;
        try {
          parsed = JSON.parse(body || "{}");
        } catch {
          return send(res, 400, { error: "bad json" });
        }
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
      console.error(`[dashboard] ${e.stack || e.message}`);
      return send(res, 500, { error: e.message });
    }
  });

  const port = Number(process.env.PORT || 8080);
  server.listen(port, () => console.log(`[dashboard] listening on :${port}`));
  return server;
}
