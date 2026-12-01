import test from "node:test";
import assert from "node:assert/strict";
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";

import Database from "better-sqlite3";
import {
  ApplicationCommandOptionType,
  ChannelType,
  PermissionFlagsBits,
  PermissionsBitField,
  SlashCommandBuilder,
} from "discord.js";

import {
  addQuestNotificationCommands,
  buildQuestNotification,
  createNotificationCommandHandler,
  createQuestNotifications,
} from "../quest-notifications.js";

const ids = Object.freeze({
  guild: "100000000000000001",
  channel: "100000000000000002",
  role: "100000000000000003",
  admin: "100000000000000004",
  bot: "100000000000000005",
  quest: "100000000000000006",
  otherGuild: "100000000000000007",
  otherChannel: "100000000000000008",
  otherRole: "100000000000000009",
});

const destinationFlags = [
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.EmbedLinks,
];

const manageGuild = () => new PermissionsBitField(PermissionFlagsBits.ManageGuild);

function makeInteraction({
  action = "enable",
  inGuild = true,
  memberPermissions = manageGuild(),
  guildId = ids.guild,
  guild = null,
  userId = ids.admin,
  channelId = ids.channel,
  roleId = ids.role,
} = {}) {
  const calls = { reply: [], deferReply: [], editReply: [] };
  const interaction = {
    guildId: inGuild ? guildId : null,
    guild,
    user: { id: userId },
    memberPermissions,
    inGuild: () => inGuild,
    options: {
      getSubcommand: () => action,
      getChannel: (name) => {
        assert.equal(name, "channel");
        return { id: channelId };
      },
      getRole: (name) => {
        assert.equal(name, "role");
        return { id: roleId };
      },
    },
    reply: async (payload) => {
      calls.reply.push(payload);
      return payload;
    },
    deferReply: async (payload) => {
      calls.deferReply.push(payload);
    },
    editReply: async (payload) => {
      calls.editReply.push(payload);
      return payload;
    },
  };
  return { interaction, calls };
}

function makeDestination({
  guildId = ids.guild,
  channelId = ids.channel,
  roleId = ids.role,
  channelGuildId = guildId,
  roleGuildId = guildId,
  channelType = ChannelType.GuildText,
  channelPermissions = new PermissionsBitField(destinationFlags),
  roleManaged = false,
  roleMentionable = true,
  send = async () => {},
} = {}) {
  const member = { id: ids.bot };
  const permissionChecks = [];
  const channelFetches = [];
  const roleFetches = [];
  const guild = { id: guildId };
  const channel = {
    id: channelId,
    guildId: channelGuildId,
    type: channelType,
    permissionsFor: (value) => {
      permissionChecks.push(value);
      return channelPermissions;
    },
    send,
  };
  const role = {
    id: roleId,
    guild: { id: roleGuildId },
    managed: roleManaged,
    mentionable: roleMentionable,
  };
  guild.channels = {
    fetch: async (id) => {
      channelFetches.push(id);
      return channel;
    },
  };
  guild.roles = {
    fetch: async (id) => {
      roleFetches.push(id);
      return role;
    },
  };
  guild.members = { fetchMe: async () => member };

  return {
    guild,
    channel,
    role,
    member,
    permissionChecks,
    channelFetches,
    roleFetches,
  };
}

function makeTokenDatabase() {
  const db = new Database(":memory:");
  db.exec(`
    CREATE TABLE tokens (
      user_id TEXT PRIMARY KEY,
      blob BLOB NOT NULL
    )
  `);
  return db;
}

function encryptedDummySource(token = "offline.invalid.dummy-token") {
  const key = randomBytes(32);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const blob = Buffer.concat([iv, cipher.getAuthTag(), ciphertext]);

  return {
    token,
    blob,
    decodeToken(value) {
      const bytes = Buffer.from(value);
      if (bytes.length <= 28) throw new Error("Invalid encrypted source");
      const decipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, 12));
      decipher.setAuthTag(bytes.subarray(12, 28));
      return Buffer.concat([
        decipher.update(bytes.subarray(28)),
        decipher.final(),
      ]).toString("utf8");
    },
  };
}

function feedResponse(quests) {
  return {
    ok: true,
    status: 200,
    headers: { get: () => null },
    json: async () => ({ quests }),
  };
}

function rawQuest(id = ids.quest, name = "Offline quest") {
  return {
    id,
    preview: false,
    config: {
      messages: { quest_name: name },
      starts_at: null,
      expires_at: "2099-01-01T00:00:00.000Z",
      rewards_config: {
        rewards: [{ messages: { name: "Offline reward" } }],
      },
    },
  };
}

function forceDue(db, guildId = ids.guild) {
  db.prepare(`
    UPDATE quest_monitor_configs SET next_check_at = 0 WHERE guild_id = ?
  `).run(guildId);
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

test("notification commands extend the existing /quests builder and serialize", () => {
  const builder = new SlashCommandBuilder()
    .setName("quests")
    .setDescription("Manage quests")
    .addSubcommand((subcommand) => subcommand.setName("link").setDescription("Submit your token"))
    .addSubcommand((subcommand) => subcommand.setName("run").setDescription("Start a run now"))
    .addSubcommand((subcommand) => subcommand.setName("claim").setDescription("Claim rewards"))
    .addSubcommand((subcommand) => subcommand.setName("unlink").setDescription("Delete your token"));

  assert.equal(addQuestNotificationCommands(builder), builder);
  const json = builder.toJSON();
  assert.deepEqual(
    json.options.map((option) => option.name),
    ["link", "run", "claim", "unlink", "notify"],
  );

  const group = json.options.find((option) => option.name === "notify");
  assert.equal(group.type, ApplicationCommandOptionType.SubcommandGroup);
  assert.deepEqual(group.options.map((option) => option.name), ["enable", "disable", "status"]);

  const enable = group.options.find((option) => option.name === "enable");
  assert.equal(enable.type, ApplicationCommandOptionType.Subcommand);
  assert.deepEqual(enable.options.map((option) => option.name), ["channel", "role"]);
  const [channelOption, roleOption] = enable.options;
  assert.equal(channelOption.type, ApplicationCommandOptionType.Channel);
  assert.equal(channelOption.description, "Channel for quest announcements");
  assert.equal(channelOption.required, true);
  assert.deepEqual(
    channelOption.channel_types,
    [ChannelType.GuildText, ChannelType.GuildAnnouncement],
  );
  assert.equal(roleOption.type, ApplicationCommandOptionType.Role);
  assert.equal(roleOption.description, "Role to ping when a new quest appears");
  assert.equal(roleOption.required, true);
});

test("notification commands deny DMs and members without Manage Server", async (t) => {
  for (const scenario of [
    { name: "DM", inGuild: false, permissions: manageGuild() },
    { name: "missing permission", inGuild: true, permissions: new PermissionsBitField() },
  ]) {
    await t.test(scenario.name, async () => {
      const monitor = {
        enable: () => assert.fail("enable must not run"),
        disable: () => assert.fail("disable must not run"),
        status: () => assert.fail("status must not run"),
      };
      const handler = createNotificationCommandHandler({
        monitor,
        client: {},
        hasSource: () => assert.fail("source lookup must not run"),
        intervalMs: 60_000,
      });
      const { interaction, calls } = makeInteraction({
        inGuild: scenario.inGuild,
        memberPermissions: scenario.permissions,
      });

      await handler(interaction);

      assert.deepEqual(calls.reply, [{
        ephemeral: true,
        content: "You need Manage Server to configure quest alerts.",
      }]);
      assert.deepEqual(calls.deferReply, []);
      assert.deepEqual(calls.editReply, []);
    });
  }
});

test("enable explains that a source account must be linked before Discord lookups", async () => {
  const sourceChecks = [];
  const handler = createNotificationCommandHandler({
    monitor: { enable: () => assert.fail("enable must not run") },
    client: { guilds: { fetch: () => assert.fail("guild lookup must not run") } },
    hasSource: (userId) => {
      sourceChecks.push(userId);
      return false;
    },
    intervalMs: 300_000,
  });
  const { interaction, calls } = makeInteraction();

  await handler(interaction);

  assert.deepEqual(sourceChecks, [ids.admin]);
  assert.deepEqual(calls.deferReply, [{ ephemeral: true }]);
  assert.equal(calls.editReply.length, 1);
  assert.equal(typeof calls.editReply[0], "string");
  assert.match(calls.editReply[0], /first link your monitoring account/i);
});

test("enable stores the invoking admin as source and edits the ephemeral reply without pings", async () => {
  const destination = makeDestination();
  const enabled = [];
  const monitor = {
    enable: async (config) => {
      enabled.push(config);
      return { enabled: true };
    },
  };
  const handler = createNotificationCommandHandler({
    monitor,
    client: { guilds: { fetch: () => assert.fail("interaction guild should be reused") } },
    hasSource: (userId) => userId === ids.admin,
    intervalMs: 300_000,
  });
  const { interaction, calls } = makeInteraction({ guild: destination.guild });

  await handler(interaction);

  assert.deepEqual(enabled, [{
    guildId: ids.guild,
    channelId: ids.channel,
    roleId: ids.role,
    sourceUserId: ids.admin,
  }]);
  assert.deepEqual(destination.channelFetches, [ids.channel]);
  assert.deepEqual(destination.roleFetches, [ids.role]);
  assert.deepEqual(destination.permissionChecks, [destination.member]);
  assert.deepEqual(calls.deferReply, [{ ephemeral: true }]);
  assert.equal(calls.reply.length, 0);
  assert.equal(calls.editReply.length, 1);
  assert.deepEqual(calls.editReply[0].allowedMentions, { parse: [] });
  assert.match(calls.editReply[0].content, new RegExp(`<#${ids.channel}>`));
  assert.match(calls.editReply[0].content, new RegExp(`<@&${ids.role}>`));
});

test("enable rejects invalid channels, roles, and destination permissions", async (t) => {
  const scenarios = [
    {
      name: "wrong channel type",
      destination: { channelType: ChannelType.GuildVoice },
      error: /choose a text or announcement channel/i,
    },
    {
      name: "missing Embed Links",
      destination: {
        channelPermissions: new PermissionsBitField([
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
        ]),
      },
      error: /View Channel, Send Messages, and Embed Links/i,
    },
    {
      name: "managed role",
      destination: { roleManaged: true },
      error: /regular role/i,
    },
    {
      name: "unmentionable role without Mention All Roles",
      destination: { roleMentionable: false },
      error: /make that role mentionable/i,
    },
  ];

  for (const scenario of scenarios) {
    await t.test(scenario.name, async () => {
      const destination = makeDestination(scenario.destination);
      let enableCalls = 0;
      const handler = createNotificationCommandHandler({
        monitor: { enable: async () => { enableCalls += 1; } },
        client: {},
        hasSource: () => true,
        intervalMs: 300_000,
      });
      const { interaction, calls } = makeInteraction({ guild: destination.guild });

      await handler(interaction);

      assert.equal(enableCalls, 0);
      assert.deepEqual(calls.deferReply, [{ ephemeral: true }]);
      assert.equal(calls.editReply.length, 1);
      assert.match(calls.editReply[0].content, scenario.error);
      assert.deepEqual(calls.editReply[0].allowedMentions, { parse: [] });
    });
  }
});

test("status and disable remain usable after the linked source is gone", async (t) => {
  await t.test("status", async () => {
    const monitor = {
      status: (guildId) => {
        assert.equal(guildId, ids.guild);
        return {
          guildId,
          channelId: ids.channel,
          roleId: ids.role,
          sourceUserId: ids.admin,
          enabled: true,
          lastCheckedAt: 1_700_000_000_000,
          nextCheckAt: 1_700_000_060_000,
          lastError: null,
        };
      },
    };
    const handler = createNotificationCommandHandler({
      monitor,
      client: {},
      hasSource: () => assert.fail("status must not require a linked source"),
      intervalMs: 60_000,
    });
    const { interaction, calls } = makeInteraction({ action: "status" });

    await handler(interaction);

    assert.deepEqual(calls.deferReply, [{ ephemeral: true }]);
    assert.equal(calls.editReply.length, 1);
    assert.match(calls.editReply[0].content, /Quest monitor: enabled/i);
    assert.match(calls.editReply[0].content, new RegExp(`Source: <@${ids.admin}>`));
    assert.deepEqual(calls.editReply[0].allowedMentions, { parse: [] });
  });

  await t.test("disable", async () => {
    const disabled = [];
    const monitor = { disable: (guildId) => disabled.push(guildId) };
    const handler = createNotificationCommandHandler({
      monitor,
      client: {},
      hasSource: () => assert.fail("disable must not require a linked source"),
      intervalMs: 60_000,
    });
    const { interaction, calls } = makeInteraction({ action: "disable" });

    await handler(interaction);

    assert.deepEqual(disabled, [ids.guild]);
    assert.deepEqual(calls.deferReply, [{ ephemeral: true }]);
    assert.deepEqual(calls.editReply, [{
      content: "Quest role alerts are disabled for this server.",
      allowedMentions: { parse: [] },
    }]);
  });
});

test("quest notification bounds embed text, links the quest, and allows only its selected role", () => {
  const notification = buildQuestNotification(
    { roleId: ids.role },
    {
      id: ids.quest,
      name: `${"N".repeat(300)} <@&${ids.otherRole}>`,
      reward: `${"R".repeat(1_100)} <@${ids.admin}>`,
      expiresAt: "2099-01-01T00:00:00.000Z",
    },
  );
  const embed = notification.embeds[0].toJSON();
  const reward = embed.fields.find((field) => field.name === "Reward");
  const ends = embed.fields.find((field) => field.name === "Ends");

  assert.equal(embed.title.length, 256);
  assert.equal(reward.value.length, 1_024);
  assert.ok(ends.value.length <= 1_024);
  assert.equal(embed.url, `https://discord.com/quests/${ids.quest}`);
  assert.equal(notification.content, `<@&${ids.role}> A new Discord quest is available!`);
  assert.deepEqual(notification.allowedMentions, {
    parse: [],
    roles: [ids.role],
    users: [],
    repliedUser: false,
  });
});

test("runtime fetches with an encrypted source, sends one role notification, and deduplicates it", async (t) => {
  const db = makeTokenDatabase();
  t.after(() => db.close());
  const source = encryptedDummySource();
  db.prepare("INSERT INTO tokens (user_id, blob) VALUES (?, ?)").run(ids.admin, source.blob);

  let fetchCalls = 0;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    fetchCalls += 1;
    assert.equal(url, "https://discord.com/api/v9/quests/@me");
    assert.equal(options.method, "GET");
    assert.equal(options.headers.Authorization, source.token);
    return feedResponse(fetchCalls === 1 ? [] : [rawQuest()]);
  });
  const logs = [];
  t.mock.method(console, "error", (...parts) => logs.push(parts.join(" ")));

  const sent = [];
  const destination = makeDestination({ send: async (payload) => sent.push(payload) });
  const client = {
    isReady: () => true,
    guilds: {
      fetch: async (guildId) => {
        assert.equal(guildId, ids.guild);
        return destination.guild;
      },
    },
  };
  const { monitor } = createQuestNotifications({
    db,
    client,
    decodeToken: source.decodeToken,
    intervalMs: 60_000,
  });

  await monitor.enable({
    guildId: ids.guild,
    channelId: ids.channel,
    roleId: ids.role,
    sourceUserId: ids.admin,
  });
  forceDue(db);
  await monitor.tick();
  forceDue(db);
  await monitor.tick();

  assert.equal(fetchCalls, 3);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].content, `<@&${ids.role}> A new Discord quest is available!`);
  assert.deepEqual(sent[0].allowedMentions, {
    parse: [],
    roles: [ids.role],
    users: [],
    repliedUser: false,
  });
  assert.equal(sent[0].embeds[0].toJSON().url, `https://discord.com/quests/${ids.quest}`);
  assert.deepEqual(destination.channelFetches, [ids.channel]);
  assert.deepEqual(destination.roleFetches, [ids.role]);
  assert.deepEqual(logs, []);
});

test("runtime auto-disables a monitor whose source is missing or cannot be decrypted", async (t) => {
  for (const scenario of ["missing", "invalid"]) {
    await t.test(scenario, async (caseTest) => {
      const db = makeTokenDatabase();
      caseTest.after(() => db.close());
      const source = encryptedDummySource();
      db.prepare("INSERT INTO tokens (user_id, blob) VALUES (?, ?)").run(ids.admin, source.blob);

      let fetchCalls = 0;
      caseTest.mock.method(globalThis, "fetch", async () => {
        fetchCalls += 1;
        return feedResponse([]);
      });
      const logs = [];
      caseTest.mock.method(console, "error", (...parts) => logs.push(parts.join(" ")));
      const client = {
        isReady: () => assert.fail("no notification should be attempted"),
        guilds: { fetch: () => assert.fail("no Discord lookup should be attempted") },
      };
      const { monitor } = createQuestNotifications({
        db,
        client,
        decodeToken: source.decodeToken,
        intervalMs: 60_000,
      });

      await monitor.enable({
        guildId: ids.guild,
        channelId: ids.channel,
        roleId: ids.role,
        sourceUserId: ids.admin,
      });
      if (scenario === "missing") {
        db.prepare("DELETE FROM tokens WHERE user_id = ?").run(ids.admin);
      } else {
        db.prepare("UPDATE tokens SET blob = ? WHERE user_id = ?")
          .run(Buffer.from("not-an-encrypted-source"), ids.admin);
      }
      forceDue(db);
      await monitor.tick();

      const status = monitor.status(ids.guild);
      assert.equal(status.enabled, false);
      assert.equal(status.nextCheckAt, null);
      assert.match(status.lastError, /authorization failed; monitoring was disabled/i);
      assert.equal(fetchCalls, 1, "the failed source must be rejected before another HTTP call");
      assert.ok(logs.length > 0);
      assert.doesNotMatch(logs.join("\n"), /offline\.invalid\.dummy-token/);
    });
  }
});

test("a reconfiguration requested during Discord lookup does not send to the stale channel", async (t) => {
  const db = makeTokenDatabase();
  t.after(() => db.close());
  const source = encryptedDummySource();
  db.prepare("INSERT INTO tokens (user_id, blob) VALUES (?, ?)").run(ids.admin, source.blob);

  let fetchCalls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    fetchCalls += 1;
    return feedResponse(fetchCalls === 1 ? [] : [rawQuest()]);
  });
  const logs = [];
  t.mock.method(console, "error", (...parts) => logs.push(parts.join(" ")));

  const lookupStarted = deferred();
  const releaseLookup = deferred();
  const sent = [];
  const member = { id: ids.bot };
  const channel = {
    id: ids.channel,
    guildId: ids.guild,
    type: ChannelType.GuildText,
    permissionsFor: () => new PermissionsBitField(destinationFlags),
    send: async (payload) => sent.push(payload),
  };
  const role = {
    id: ids.role,
    guild: { id: ids.guild },
    managed: false,
    mentionable: true,
  };
  const guild = {
    id: ids.guild,
    channels: {
      fetch: async (channelId) => {
        assert.equal(channelId, ids.channel);
        lookupStarted.resolve();
        await releaseLookup.promise;
        return channel;
      },
    },
    roles: { fetch: async () => role },
    members: { fetchMe: async () => member },
  };
  const client = {
    isReady: () => true,
    guilds: { fetch: async () => guild },
  };
  const { monitor } = createQuestNotifications({
    db,
    client,
    decodeToken: source.decodeToken,
    intervalMs: 60_000,
  });

  await monitor.enable({
    guildId: ids.guild,
    channelId: ids.channel,
    roleId: ids.role,
    sourceUserId: ids.admin,
  });
  forceDue(db);
  const ticking = monitor.tick();
  await lookupStarted.promise;

  const reconfiguring = monitor.enable({
    guildId: ids.guild,
    channelId: ids.otherChannel,
    roleId: ids.otherRole,
    sourceUserId: ids.admin,
  });
  releaseLookup.resolve();
  await ticking;
  await reconfiguring;

  assert.equal(monitor.status(ids.guild).channelId, ids.otherChannel);
  assert.equal(monitor.status(ids.guild).roleId, ids.otherRole);
  assert.deepEqual(sent, []);
  assert.deepEqual(logs, []);
});
