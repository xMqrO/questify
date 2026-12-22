import "dotenv/config";
import crypto from "node:crypto";
import Database from "better-sqlite3";
import {
  Client, GatewayIntentBits, REST, Routes,
  SlashCommandBuilder, ActionRowBuilder,
  ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder,
  TextInputStyle, StringSelectMenuBuilder, StringSelectMenuOptionBuilder,
  ContainerBuilder, TextDisplayBuilder, SectionBuilder, SeparatorBuilder,
  ThumbnailBuilder, MessageFlags, SeparatorSpacingSize,
} from "discord.js";
import { runAccount, listQuests, claimCompleted, setTokenUA, getTokenUA } from "./quest-core.js";
import { runGameTime, runPlayedGames, runHypesquad } from "./badge-core.js";
import { addQuestNotificationCommands, createQuestNotifications } from "./quest-notifications.js";
import { captureLogs, startDashboard } from "./dashboard.js";

captureLogs();

const db = new Database(process.env.DB_PATH || "tokens.db");
db.exec(`CREATE TABLE IF NOT EXISTS tokens (
  user_id TEXT PRIMARY KEY,
  blob TEXT NOT NULL,
  added_at INTEGER NOT NULL,
  banned INTEGER NOT NULL DEFAULT 0
)`);

// Migration: add banned column if it doesn't exist
const cols = db.prepare("PRAGMA table_info(tokens)").all().map((c) => c.name);
if (!cols.includes("banned")) {
  db.exec(`ALTER TABLE tokens ADD COLUMN banned INTEGER NOT NULL DEFAULT 0`);
  console.log("[migration] added banned column to tokens table");
}
// Per-token client identity (User-Agent the token was extracted under).
if (!cols.includes("ua")) {
  db.exec(`ALTER TABLE tokens ADD COLUMN ua TEXT`);
  console.log("[migration] added ua column to tokens table");
}

const KEY = crypto.createHash("sha256").update(process.env.TOKEN_KEY).digest();

const enc = (t) => {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", KEY, iv);
  const e = Buffer.concat([c.update(t, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), e]).toString("base64");
};

const dec = (b) => {
  const buf = Buffer.from(b, "base64");
  const d = crypto.createDecipheriv("aes-256-gcm", KEY, buf.subarray(0, 12));
  d.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString("utf8");
};




const queue = [];
const running = new Set();
const badgeRunning = new Set();
const MAX_CONCURRENT = 4;



const sessions = new Map();

// Bind a token's outbound requests to the User-Agent it was captured under, so
// quest runs present the same client identity that linked/validated it.
const applyStoredUA = (userId, token) => {
  const row = db.prepare("SELECT ua FROM tokens WHERE user_id = ?").get(String(userId));
  if (row?.ua) setTokenUA(token, row.ua);
};

// The first segment of a Discord token base64-decodes to the account id, so we
// can validate the shape and name the account WITHOUT probing /users/@me (a
// probe from a foreign identity can revoke a fresh token before it is used).
const tokenUserId = (t) => {
  try {
    const id = Buffer.from(String(t).split(".")[0], "base64url").toString("utf8");
    return /^\d{15,25}$/.test(id) ? id : null;
  } catch {
    return null;
  }
};

const STATUS_ICON = { active: "🟢", expired: "⚪", completed: "✅", upcoming: "🟡" };

// Components V2 helpers — every outbound panel is a container, no embeds.
const CV2 = MessageFlags.IsComponentsV2;
const text = (content) => new TextDisplayBuilder().setContent(content);
const sep = (large = false) =>
  new SeparatorBuilder().setDivider(true).setSpacing(large ? SeparatorSpacingSize.Large : SeparatorSpacingSize.Small);
const v2 = (container, options = {}) => {
  const { ephemeral = false, ...rest } = options;
  const flags = CV2 | (ephemeral ? MessageFlags.Ephemeral : 0);
  return { ...rest, flags, components: [container] };
};
const panel = (color) => new ContainerBuilder().setAccentColor(color);

// Components V2 caps all text in one message at 4000 characters.
const CV2_TEXT_LIMIT = 3900;
const budget = (limit = CV2_TEXT_LIMIT) => {
  let left = limit;
  return (value) => {
    if (left <= 0) return null;
    const s = String(value);
    if (s.length <= left) {
      left -= s.length;
      return s;
    }
    const cut = `${s.slice(0, Math.max(0, left - 1))}…`;
    left = 0;
    return cut;
  };
};

const PANEL_PAGE = 25;
const PANEL_MAX_PAGES = 4; // Discord allows five component rows; one is buttons.

function fmtDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "—";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  return minutes % 60 ? `${hours}h ${minutes % 60}m` : `${hours}h`;
}

function questDetail(q) {
  const bits = [q.type, fmtDuration(q.target)];
  if (q.target > 0) bits.push(`${Math.min(100, Math.round((q.progress / q.target) * 100))}%`);
  if (q.status === "completed") bits.push(q.claimed ? "claimed" : "unclaimed");
  else if (!q.enrolled) bits.push("not enrolled");
  return bits.join(" · ");
}

function chunkLines(lines, max = 1000) {
  const chunks = [];
  let cur = "";
  for (const line of lines) {
    if (!cur) cur = line;
    else if (cur.length + 1 + line.length <= max) cur += `\n${line}`;
    else { chunks.push(cur); cur = line; }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

function buildPanel(sid) {
  const s = sessions.get(sid);
  if (!s) return null;

  const activeLines = s.quests.map(
    (q) => `${s.selected.has(q.id) ? "✅" : "⬜"} **${q.name}** — ${questDetail(q)}`,
  );

  let desc = `**Selectable (${s.quests.length}):**\n${activeLines.join("\n")}`;
  if (desc.length > 2000) desc = `${desc.slice(0, 1990)}…`;

  const groups = [
    ["Completed", s.all.filter((q) => q.status === "completed")],
    ["Upcoming", s.all.filter((q) => q.status === "upcoming")],
    ["Expired", s.all.filter((q) => q.status === "expired")],
  ];

  const note = `-# Everything Discord exposes for this account (+${s.excludedCount} excluded). Toggle, then Run selected or Run all.`;
  const take = budget(CV2_TEXT_LIMIT - note.length);
  const container = panel(0x5865f2);
  container.addTextDisplayComponents(
    text(take(`# Quests — ${s.quests.length} ready / ${s.all.length} total\n${desc}`)),
  );

  for (const [label, group] of groups) {
    if (!group.length) continue;
    const lines = group.map((q) => `${STATUS_ICON[q.status] ?? "•"} ${q.name} — ${questDetail(q)}`);
    for (const [idx, chunk] of chunkLines(lines, 1200).entries()) {
      const block = take(`**${idx ? `${label} (cont.)` : `${label} (${group.length})`}**\n${chunk}`);
      if (!block) break;
      container.addSeparatorComponents(sep());
      container.addTextDisplayComponents(text(block));
    }
  }

  container.addSeparatorComponents(sep(true));
  container.addTextDisplayComponents(text(note));

  if (s.quests.length) {
    const pages = [];
    for (let i = 0; i < s.quests.length && pages.length < PANEL_MAX_PAGES; i += PANEL_PAGE) {
      pages.push(s.quests.slice(i, i + PANEL_PAGE));
    }

    for (const [page, quests] of pages.entries()) {
      const select = new StringSelectMenuBuilder()
        .setCustomId(`qsel:${sid}:${page}`)
        .setPlaceholder(
          pages.length > 1
            ? `Toggle quests — page ${page + 1}/${pages.length}…`
            : "Toggle quests to run…",
        )
        .setMinValues(0)
        .setMaxValues(quests.length)
        .addOptions(
          quests.map((q) =>
            new StringSelectMenuOptionBuilder()
              .setLabel(q.name.slice(0, 100))
              .setValue(q.id)
              .setDescription(questDetail(q).slice(0, 100))
              .setDefault(s.selected.has(q.id)),
          ),
        );
      container.addActionRowComponents(new ActionRowBuilder().addComponents(select));
    }
  }

  container.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`qrun:${sid}`).setLabel("Run selected").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId(`qrunall:${sid}`).setLabel("Run all").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId(`qall:${sid}`).setLabel("Select all").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId(`qclr:${sid}`).setLabel("Clear").setStyle(ButtonStyle.Secondary),
    ),
  );

  return v2(container, { ephemeral: true });
}

function pump(client) {
  while (queue.length && running.size < MAX_CONCURRENT) {
    const job = queue.shift();
    running.add(job.userId);

    (async () => {
      const user = await client.users.fetch(job.userId).catch(() => null);
      const log = (m) => {
        console.log(`[${job.userId}] ${m}`);
        user?.send({ content: `\`${m}\`` }).catch(() => {});
      };

      try {
        applyStoredUA(job.userId, job.token);
        const results = await runAccount({ token: job.token, log, onlyIds: job.onlyIds });
        const done = results.filter((r) => r.status === "claimed").length;
        const manual = results.filter((r) => r.status === "needs_manual");

        await user?.send({
          content:
            `Finished. ${done} claimed.` +
            (manual.length
              ? `\nClaim manually: ${manual.map((m) => `https://discord.com/quests/${m.id}`).join("\n")}`
              : ""),
        }).catch(() => {});
      } catch (e) {
        // NEVER delete a token on a run error. A single quest can return 401
        // Unauthorized (e.g. a game quest that needs the real game client) while
        // the token itself is perfectly valid. Deleting here destroyed good
        // tokens. Just report it; the dashboard re-check owns validity.
        if (e.fatal || e.status === 401) {
          await user?.send(
            "Run stopped: Discord returned **Unauthorized** for a request. The token was **not** deleted. Open the dashboard and press Re-check — if it shows invalid, re-link with `/quests link`.",
          ).catch(() => {});
        } else {
          await user?.send(`Run failed: ${e.message}`).catch(() => {});
        }
      } finally {
        running.delete(job.userId);
        pump(client);
      }
    })();
  }
}




const client = new Client({ intents: [GatewayIntentBits.Guilds] });

const pollMinutes = Number(process.env.QUEST_POLL_MINUTES ?? 5);
if (!Number.isFinite(pollMinutes) || pollMinutes < 1 || pollMinutes > 60) {
  throw new Error("QUEST_POLL_MINUTES must be between 1 and 60.");
}
const questNotifications = createQuestNotifications({
  db, client, decodeToken: dec, intervalMs: Math.round(pollMinutes * 60_000),
});

const rest = new REST({ version: "10" }).setToken(process.env.BOT_TOKEN);

function questCommandData() {
  return addQuestNotificationCommands(new SlashCommandBuilder()
    .setName("quests")
    .setDescription("Manage Discord quests and server-wide new quest alerts")
    .addSubcommand((s) => s.setName("link").setDescription("Submit your token"))
    .addSubcommand((s) => s.setName("run").setDescription("Start a run now"))
    .addSubcommand((s) => s.setName("unlink").setDescription("Delete your stored token")))
    .toJSON();
}

function helpCommandData() {
  return new SlashCommandBuilder()
    .setName("help")
    .setDescription("Show the Questify help panel")
    .toJSON();
}

function gametimeCommandData() {
  return new SlashCommandBuilder()
    .setName("gametime")
    .setDescription("Forge game-time hours across many games")
    .addNumberOption((o) => o.setName("hours").setDescription("Total hours to forge").setRequired(true).setMinValue(1).setMaxValue(100000))
    .addIntegerOption((o) => o.setName("games").setDescription("Number of games").setRequired(false).setMinValue(1).setMaxValue(2000))
    .toJSON();
}

function playedCommandData() {
  return new SlashCommandBuilder()
    .setName("played")
    .setDescription("Forge played-game sessions")
    .addIntegerOption((o) => o.setName("games").setDescription("Number of games").setRequired(true).setMinValue(1).setMaxValue(2000))
    .addNumberOption((o) => o.setName("hours").setDescription("Hours per game").setRequired(true).setMinValue(0.5).setMaxValue(100))
    .toJSON();
}

function hypesquadCommandData() {
  return new SlashCommandBuilder()
    .setName("hypesquad")
    .setDescription("Set your HypeSquad house")
    .addStringOption((o) =>
      o
        .setName("house")
        .setDescription("HypeSquad house")
        .setRequired(true)
        .addChoices(
          { name: "Bravery", value: "bravery" },
          { name: "Brilliance", value: "brilliance" },
          { name: "Balance", value: "balance" },
        ),
    )
    .toJSON();
}function commandData() {
  return [questCommandData(), helpCommandData(), gametimeCommandData(), playedCommandData(), hypesquadCommandData(), checkCommandData()];
}

function checkCommandData() {
  return new SlashCommandBuilder()
    .setName("check")
    .setDescription("Check all the active Discord quests this account has")
    .toJSON();
}

async function registerGuild(guildId) {
  await rest.put(Routes.applicationGuildCommands(process.env.CLIENT_ID, guildId), {
    body: commandData(),
  });
}

client.once("ready", async () => {
  questNotifications.monitor.start();
  
  await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), { body: [] }).catch(() => {});

  let ok = 0;
  for (const g of client.guilds.cache.values()) {
    try {
      await registerGuild(g.id);
      ok++;
    } catch (e) {
      console.error(`[register] ${g.id}: ${e.message}`);
    }
  }

  console.log(`ready as ${client.user.tag} - commands registered in ${ok} guild(s)`);

  startDashboard({ client, db, dec });
});

client.on("guildDelete", (guild) => {
  questNotifications.monitor.disable(guild.id, "Bot was removed from the server.");
});

client.on("guildCreate", async (g) => {
  await registerGuild(g.id).catch((e) => console.error(`[register] ${g.id}: ${e.message}`));
});

client.on("interactionCreate", async (i) => {
  if (!i.isChatInputCommand()) return;

  if (i.commandName === "quests" && i.options.getSubcommandGroup(false) === "notify") {
    return questNotifications.handleCommand(i);
  }

  if (i.commandName === "help") {
    const container = panel(0x7c5cff);
    container.addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          text(
            "## ✦ Questify Help Panel\n" +
              "Automate your Discord quests headlessly — game, stream, video, activity & achievement. " +
              "No Discord client involved; everything runs over plain HTTP against discord.com/api/v9.",
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(client.user?.displayAvatarURL?.({ size: 256 }) ?? ""),
        ),
    );
    container.addSeparatorComponents(sep(true));
    container.addTextDisplayComponents(
      text(
        "**🚀 Getting started**\n" +
          "1. `/quests link` → paste your **Authorization** token (DevTools → Network → any request → Authorization header).\n" +
          "2. `/quests run` → pick quests, then **Run selected**.\n" +
          "3. Claim rewards in the Discord app once a quest finishes.\n" +
          "Revoke anytime: Discord → Settings → Devices.",
      ),
    );
    container.addSeparatorComponents(sep());
    container.addTextDisplayComponents(
      text(
        "**📜 Commands**\n" +
          "`/quests link` — store your token (AES-256-GCM encrypted)\n" +
          "`/quests run` — open the quest selection panel\n" +
          "`/quests unlink` — delete your stored token\n" +
          "`/quests notify enable|disable|status` — server role alerts (Manage Server)\n" +
          "`/badges name:...` — forge game-time / played-games / HypeSquad badges\n" +
          "`/help` — show this panel",
      ),
    );
    container.addSeparatorComponents(sep());
    container.addTextDisplayComponents(
      text(
        "**🎮 Quest types**\n" +
          "🟢 **Game / Stream / Activity** — heartbeat every ~20s\n" +
          "🎬 **Video** — ramps progress to target\n" +
          "🏆 **Achievement** — OAuth → proxy-tickets → discordsays chain",
      ),
    );
    container.addSeparatorComponents(sep());
    container.addTextDisplayComponents(
      text(
        "**🛡️ Safety & privacy**\n" +
          "• Tokens encrypted at rest (AES-256-GCM)\n" +
          "• Runs are serial per token (~50 req/s global cap)\n" +
          "• Global concurrency capped at 4\n" +
          "• Captcha claims reported back as `needs_manual`",
      ),
    );
    container.addSeparatorComponents(sep());
    container.addTextDisplayComponents(
      text(
        "**💡 Tips**\n" +
          "• Every quest Discord reports is listed; toggle them, then **Run selected**.\n" +
          "• **Run all** queues every ready quest at once; **Select all / Clear** tune the selection.\n" +
          "• Progress & results arrive by DM.\n" +
          "• Dead token? Re-link with `/quests link`.",
      ),
    );
    container.addSeparatorComponents(sep(true));
    container.addTextDisplayComponents(
      text(
        `-# Questify • help panel • tokens never leave encrypted storage • <t:${Math.floor(Date.now() / 1000)}:f>`,
      ),
    );

    return i.reply(v2(container));
  }

  if (i.commandName === "gametime") {
    const row = db.prepare("SELECT blob FROM tokens WHERE user_id = ?").get(i.user.id);
    if (!row) return i.reply({ ephemeral: true, content: "No token stored. Use `/quests link`." });
    if (badgeRunning.has(i.user.id)) return i.reply({ ephemeral: true, content: "A badge task is already running for you." });

    const token = dec(row.blob);
    applyStoredUA(i.user.id, token);
    const hours = i.options.getNumber("hours") ?? 6000;
    const games = i.options.getInteger("games") ?? 250;
    const user = await client.users.fetch(i.user.id).catch(() => null);
    const log = (m) => { console.log(`[badge:${i.user.id}] ${m}`); user?.send({ content: `\`${m}\`` }).catch(() => {}); };

    badgeRunning.add(i.user.id);
    await i.reply(v2(
      panel(0x5865f2).addTextDisplayComponents(
        text(`## Game Time badge\nForging **${hours}** hours across **${games}** games.\n-# Progress arrives by DM.`),
      ),
      { ephemeral: true },
    ));

    (async () => {
      try {
        const res = await runGameTime({ token, hours, games, log });
        await user?.send(v2(
          panel(0x57f287).addTextDisplayComponents(
            text(`## Game Time — done\nForged **${res.forged}/${res.total}** games — **${res.credited.toFixed(0)}h** accepted.`),
          ),
        )).catch(() => {});
      } catch (e) {
        if (e.fatal) { db.prepare("DELETE FROM tokens WHERE user_id = ?").run(i.user.id); await user?.send("Your token is dead - re-link with `/quests link`.").catch(() => {}); }
        else await user?.send(`Game Time failed: ${e.message}`).catch(() => {});
      } finally { badgeRunning.delete(i.user.id); }
    })();
    return;
  }

  if (i.commandName === "played") {
    const row = db.prepare("SELECT blob FROM tokens WHERE user_id = ?").get(i.user.id);
    if (!row) return i.reply({ ephemeral: true, content: "No token stored. Use `/quests link`." });
    if (badgeRunning.has(i.user.id)) return i.reply({ ephemeral: true, content: "A badge task is already running for you." });

    const token = dec(row.blob);
    applyStoredUA(i.user.id, token);
    const count = i.options.getInteger("games") ?? 125;
    const hours = i.options.getNumber("hours") ?? 1.5;
    const user = await client.users.fetch(i.user.id).catch(() => null);
    const log = (m) => { console.log(`[badge:${i.user.id}] ${m}`); user?.send({ content: `\`${m}\`` }).catch(() => {}); };

    badgeRunning.add(i.user.id);
    await i.reply(v2(
      panel(0x5865f2).addTextDisplayComponents(
        text(`## Played Games badge\nForging **${count}** games at **${hours}h** each.\n-# Progress arrives by DM.`),
      ),
      { ephemeral: true },
    ));

    (async () => {
      try {
        const res = await runPlayedGames({ token, count, hours, log });
        await user?.send(v2(
          panel(0x57f287).addTextDisplayComponents(
            text(`## Played Games — done\nAccepted **${res.claimed}/${res.total}** games.`),
          ),
        )).catch(() => {});
      } catch (e) {
        if (e.fatal) { db.prepare("DELETE FROM tokens WHERE user_id = ?").run(i.user.id); await user?.send("Your token is dead - re-link with `/quests link`.").catch(() => {}); }
        else await user?.send(`Played Games failed: ${e.message}`).catch(() => {});
      } finally { badgeRunning.delete(i.user.id); }
    })();
    return;
  }

  if (i.commandName === "hypesquad") {
    const row = db.prepare("SELECT blob FROM tokens WHERE user_id = ?").get(i.user.id);
    if (!row) return i.reply({ ephemeral: true, content: "No token stored. Use `/quests link`." });

    const token = dec(row.blob);
    applyStoredUA(i.user.id, token);
    const house = i.options.getString("house");
    await i.deferReply({ ephemeral: true });
    try {
      const res = await runHypesquad(token, house);
      return i.editReply(v2(
        panel(0x57f287)
          .addTextDisplayComponents(text(`## HypeSquad\nHouse set to **${house}**.`))
          .addSeparatorComponents(sep())
          .addTextDisplayComponents(
            text("**Response**\n```json\n" + JSON.stringify(res ?? {}, null, 2).slice(0, 1000) + "\n```"),
          ),
      ));
    } catch (e) {
      if (e.status === 401) { db.prepare("DELETE FROM tokens WHERE user_id = ?").run(i.user.id); return i.editReply("Your token is dead - re-link with `/quests link`."); }      return i.editReply(`HypeSquad failed: ${e.message}`);
    }
  }

    if (i.commandName === "check") {
    const row = db.prepare("SELECT blob FROM tokens WHERE user_id = ?").get(i.user.id);

    if (!row) {
      return i.reply(v2(
        panel(0x5865f2)
          .addTextDisplayComponents(text("## No account linked"))
          .addSeparatorComponents(sep())
          .addTextDisplayComponents(
            text("Use `/quests link` to attach your Discord account, then run `/check` again."),
          ),
        { ephemeral: true },
      ));
    }

    const token = dec(row.blob);
    await i.deferReply({ ephemeral: true });

    try {
      const { items, excludedCount } = await listQuests(token);

      const active = items.filter((q) => q.status === "active");
      const completed = items.filter((q) => q.status === "completed");
      const upcoming = items.filter((q) => q.status === "upcoming");
      const expired = items.filter((q) => q.status === "expired");

      const note = `-# All quests visible to this account (+${excludedCount} excluded). Run: /quests run`;
      const take = budget(CV2_TEXT_LIMIT - note.length);
      const container = panel(0x5865f2);
      container.addTextDisplayComponents(
        text(take(`# Check — ${active.length} active / ${items.length} total`)),
      );

      const line = (q) => `${STATUS_ICON[q.status] ?? "•"} **${q.name}** — ${questDetail(q)}`;
      const sections = [
        ["Active", active],
        ["Upcoming", upcoming],
        ["Completed", completed],
        ["Expired", expired],
      ];

      for (const [label, group] of sections) {
        if (!group.length) continue;
        for (const [idx, chunk] of chunkLines(group.map(line), 1200).entries()) {
          const block = take(`**${idx ? `${label} (cont.)` : `${label} (${group.length})`}**\n${chunk}`);
          if (!block) break;
          container.addSeparatorComponents(sep());
          container.addTextDisplayComponents(text(block));
        }
      }

      if (!items.length) {
        container.addSeparatorComponents(sep());
        container.addTextDisplayComponents(text("This account has no quests in its inventory right now."));
      }

      container.addSeparatorComponents(sep(true));
      container.addTextDisplayComponents(text(note));

      return i.editReply(v2(container));
    } catch (e) {
      return i.editReply(`Check failed: ${e.message}`);
    }
  }

  if (i.commandName !== "quests") return;

  if (i.options.getSubcommand() === "link") {
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("link")
        .setLabel("Submit token")
        .setStyle(ButtonStyle.Primary),
    );

    const container = panel(0x5865f2)
      .addTextDisplayComponents(text("## Link your account"))
      .addSeparatorComponents(sep())
      .addTextDisplayComponents(
        text(
          "DevTools → Network → any request → **Authorization** header.\n\n" +
            "Press the button and paste it. Stored AES-256-GCM encrypted.\n" +
            "Revoke anytime via Discord → Settings → Devices.",
        ),
      )
      .addActionRowComponents(row);

    return i.reply(v2(container, { ephemeral: true }));
  }

  if (i.options.getSubcommand() === "unlink") {
    questNotifications.monitor.disableForSource(i.user.id, "Monitoring account was unlinked. Re-link and enable alerts again.");
    db.prepare("DELETE FROM tokens WHERE user_id = ?").run(i.user.id);
    return i.reply({ ephemeral: true, content: "Token deleted. Any quest monitors using your account were disabled." });
  }


  if (i.options.getSubcommand() === "claim") {
    const row = db.prepare("SELECT blob, ua FROM tokens WHERE user_id = ?").get(i.user.id);
    if (!row) {
      return i.reply({ ephemeral: true, content: "No token stored. Use `/quests link`." });
    }
    if (!row.ua) {
      return i.reply({
        ephemeral: true,
        content:
          "Open the Questify dashboard in the **same browser** you copied this token from, once — that binds its client identity. Then retry.",
      });
    }

    await i.deferReply({ ephemeral: true });

    let results;
    try {
      const rawTok = dec(row.blob);
      applyStoredUA(i.user.id, rawTok);
      results = await claimCompleted(rawTok);
    } catch (e) {
      return i.editReply(`Claim failed: ${e.message}`);
    }

    if (!results.length) {
      return i.editReply("No completed-but-unclaimed quests.");
    }

    const claimed = results.filter((r) => r.status === "claimed").length;
    const manual = results.filter((r) => r.status === "needs_manual");
    // A solved-but-refused captcha lands in "failed". Silence here would hide
    // the quest entirely, so surface the link and the error that caused it.
    const blocked = results.filter((r) => r.status === "failed" || (r.status === "error" && r.error));

    return i.editReply({
      content:
        `Claimed **${claimed}**.` +
        (manual.length
          ? `\n\nCaptcha — claim these in the app:\n${manual
              .map((m) => `https://discord.com/quests/${m.id}`)
              .join("\n")}`
          : "") +
        (blocked.length
          ? `\n\nCould not claim ${blocked.length} — Discord refused the request:\n${blocked
              .map((m) => `\`${m.name ?? m.id}\`${m.error ? ` — ${m.error}` : ""}`)
              .join("\n")}`
          : ""),
    });
  }

    if (i.options.getSubcommand() === "run") {
    const row = db.prepare("SELECT blob, ua FROM tokens WHERE user_id = ?").get(i.user.id);
    if (!row) {
      return i.reply({ ephemeral: true, content: "No token stored. Use `/quests link`." });
    }
    if (!row.ua) {
      return i.reply({
        ephemeral: true,
        content:
          "Open the Questify dashboard in the **same browser** you copied this token from, once — that binds its client identity. Then run `/quests run`.",
      });
    }
    if (running.has(i.user.id)) {
      return i.reply({ ephemeral: true, content: "Already running." });
    }

    const token = dec(row.blob);
    applyStoredUA(i.user.id, token);
    let items, excludedCount;
    try {
      ({ items, excludedCount } = await listQuests(token));
    } catch (e) {
      return i.reply({ ephemeral: true, content: `Couldn't load quests: ${e.message}` });
    }

    if (!items.length) {
      return i.reply({ ephemeral: true, content: "No quests found for this account." });
    }

    const selectable = items.filter((q) => q.runnable);
    if (!selectable.length) {
      const counts = items.reduce((a, q) => ((a[q.status] = (a[q.status] || 0) + 1), a), {});
      const lines = items.map((q) => `${STATUS_ICON[q.status] ?? "•"} ${q.name} — ${questDetail(q)}`);
      const why =
        "**Why nothing to run?**\n" +
        `Active: ${counts.active || 0} · Completed: ${counts.completed || 0} · ` +
        `Expired: ${counts.expired || 0} · Upcoming: ${counts.upcoming || 0}\n` +
        (counts.completed ? "Completed quests can be claimed in the Discord app.\n" : "") +
        (counts.upcoming ? "Some quests haven't started yet — check back later.\n" : "") +
        (counts.expired ? "Expired quests can no longer be completed.\n" : "");
      const note = `-# Nothing to run right now (+${excludedCount} excluded).`;
      const take = budget(CV2_TEXT_LIMIT - why.length - note.length);
      const head = take(`# Quests — 0 ready / ${items.length} total\n`);
      const container = panel(0x5865f2).addTextDisplayComponents(text(head));
      for (const chunk of chunkLines(lines, 1200)) {
        const block = take(chunk);
        if (!block) break;
        container.addTextDisplayComponents(text(block));
      }
      container
        .addSeparatorComponents(sep())
        .addTextDisplayComponents(text(why))
        .addSeparatorComponents(sep(true))
        .addTextDisplayComponents(text(note));

      return i.reply(v2(container, { ephemeral: true }));
    }

    const sid = crypto.randomUUID();
    sessions.set(sid, {
      userId: i.user.id,
      token,
      quests: selectable,
      selected: new Set(selectable.map((q) => q.id)),
      all: items,
      excludedCount,
    });
    setTimeout(() => sessions.delete(sid), 10 * 60_000).unref?.();

    return i.reply({ ephemeral: true, ...buildPanel(sid) });
  }
});

client.on("interactionCreate", async (i) => {
  if (!i.isButton() || i.customId !== "link") return;

  const modal = new ModalBuilder().setCustomId("token").setTitle("Your token");
  modal.addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder()
        .setCustomId("value")
        .setLabel("Authorization token")
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true)
        .setMaxLength(200),
    ),
  );

  await i.showModal(modal);

  const sub = await i.awaitModalSubmit({
    time: 300_000,
    filter: (m) => m.customId === "token",
  }).catch(() => null);

  if (!sub) return;

  const token = sub.fields.getTextInputValue("value").trim();

  const tokId = tokenUserId(token);
  if (!tokId) {
    return sub.reply({ ephemeral: true, content: "That doesn't look like a Discord token — copy the whole Authorization value." });
  }

  try {
    questNotifications.monitor.disableForSource(i.user.id, "Monitoring account was re-linked. Enable quest alerts again to take a fresh baseline.");

    db.prepare(
      "INSERT INTO tokens (user_id, blob, added_at, ua) VALUES (?, ?, ?, NULL) " +
      "ON CONFLICT(user_id) DO UPDATE SET blob = excluded.blob, added_at = excluded.added_at, ua = excluded.ua",
    ).run(i.user.id, enc(token), Date.now());

    await sub.reply({
      ephemeral: true,
      content:
        `Linked **${tokId}**.\n` +
        "Open the Questify dashboard in the **same browser** you copied the token from — that binds its client identity — then run `/quests run`.",
    });
  } catch {
    await sub.reply({ ephemeral: true, content: "Could not store that token. Try copying it again." });
  }
});

client.on("interactionCreate", async (i) => {
  const id = i.isStringSelectMenu() || i.isButton() ? i.customId : null;
  if (!id || !/^q(sel|runall|run|all|clr):/.test(id)) return;

  const [kind, sid, pagePart] = id.split(":");
  const s = sessions.get(sid);
  if (!s || s.userId !== i.user.id) {
    return i.reply({ ephemeral: true, content: "This menu expired. Run `/quests run` again." });
  }

  if (kind === "qsel") {
    const page = Number(pagePart) || 0;
    const start = page * PANEL_PAGE;
    for (const q of s.quests.slice(start, start + PANEL_PAGE)) s.selected.delete(q.id);
    for (const value of i.values) s.selected.add(value);
    return i.update(buildPanel(sid));
  }

  if (kind === "qall") {
    s.selected = new Set(s.quests.map((q) => q.id));
    return i.update(buildPanel(sid));
  }

  if (kind === "qclr") {
    s.selected.clear();
    return i.update(buildPanel(sid));
  }

  const onlyIds = kind === "qrunall"
    ? new Set(s.quests.map((q) => q.id))
    : new Set(s.selected);

  if (!onlyIds.size) {
    return i.reply({ ephemeral: true, content: "Select at least one quest first." });
  }
  if (running.has(i.user.id)) {
    return i.reply({ ephemeral: true, content: "Already running." });
  }

  queue.push({ userId: i.user.id, token: s.token, onlyIds });
  sessions.delete(sid);
  pump(client);

  return i.update(v2(
    panel(0x57f287).addTextDisplayComponents(
      text(`Queued **${onlyIds.size}** quest(s). Progress arrives by DM.`),
    ),
  ));
});

let shuttingDown = false;
async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  const deadline = setTimeout(() => process.exit(1), 30_000);
  deadline.unref();
  await questNotifications.monitor.stop();
  client.destroy();
  db.close();
  process.exit(0);
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);

client.login(process.env.BOT_TOKEN);


