import {
  ChannelType, PermissionFlagsBits, ContainerBuilder, TextDisplayBuilder,
  SeparatorBuilder, MessageFlags,
} from "discord.js";
import { fetchQuestFeed } from "./quest-feed.js";
import { QuestMonitor } from "./quest-monitor.js";

export function addQuestNotificationCommands(builder) {
  return builder.addSubcommandGroup((group) => group
    .setName("notify")
    .setDescription("Configure server-wide new quest role alerts")
    .addSubcommand((sub) => sub
      .setName("enable")
      .setDescription("Monitor quests and ping a role in a channel (Manage Server)")
      .addChannelOption((option) => option
        .setName("channel").setDescription("Channel for quest announcements")
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        .setRequired(true))
      .addRoleOption((option) => option
        .setName("role").setDescription("Role to ping when a new quest appears")
        .setRequired(true)))
    .addSubcommand((sub) => sub
      .setName("disable").setDescription("Stop this server's quest alerts (Manage Server)"))
    .addSubcommand((sub) => sub
      .setName("status").setDescription("Show quest monitor health and configuration (Manage Server)")));
}

export function validateNotificationDestination(guild, channel, role, member) {
  if (!channel || channel.guildId !== guild.id ||
      ![ChannelType.GuildText, ChannelType.GuildAnnouncement].includes(channel.type)) {
    throw new Error("Choose a text or announcement channel in this server.");
  }
  if (!role || role.guild.id !== guild.id || role.id === guild.id || role.managed) {
    throw new Error("Choose a regular role, not @everyone or a managed bot/integration role.");
  }
  const permissions = channel.permissionsFor(member);
  if (!permissions?.has([
    PermissionFlagsBits.ViewChannel,
    PermissionFlagsBits.SendMessages,
    PermissionFlagsBits.EmbedLinks,
  ])) {
    throw new Error("I need View Channel, Send Messages, and Embed Links in that channel.");
  }
  if (!role.mentionable && !permissions.has(PermissionFlagsBits.MentionEveryone)) {
    throw new Error("Make that role mentionable, or grant me Mention All Roles in that channel.");
  }
}

export function buildQuestNotification(config, quest) {
  const markdownSafe = (value) => String(value).replace(/([*_~`|\\])/g, "\\$1");
  const expires = Date.parse(quest.expiresAt);
  const lines = [
    `## New quest: ${markdownSafe(quest.name)}`,
    `<@&${config.roleId}> A new Discord quest is available to the server's monitored account.`,
    "",
    `**Open in Discord** — https://discord.com/quests/${quest.id}`,
  ];
  if (quest.reward) lines.push("", `**Reward**\n${markdownSafe(quest.reward).slice(0, 900)}`);
  if (Number.isFinite(expires)) {
    lines.push("", `**Ends**\n<t:${Math.floor(expires / 1000)}:F> (<t:${Math.floor(expires / 1000)}:R>)`);
  }

  const container = new ContainerBuilder()
    .setAccentColor(0x5865f2)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join("\n")))
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(2),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        "-# Availability and rewards may vary by account, region, and platform.",
      ),
    );

  return {
    flags: MessageFlags.IsComponentsV2,
    components: [container],
    allowedMentions: { parse: [], roles: [config.roleId], users: [], repliedUser: false },
  };
}

const timestamp = (value) => value == null ? "Never" : `<t:${Math.floor(value / 1000)}:R>`;

// Exported separately so commands can be tested without logging into Discord.
export function createNotificationCommandHandler({ monitor, client, hasSource, intervalMs }) {
  return async function handleCommand(interaction) {
    if (!interaction.inGuild() || !interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
      return interaction.reply({ ephemeral: true, content: "You need Manage Server to configure quest alerts." });
    }
    const guildId = interaction.guildId;
    const action = interaction.options.getSubcommand();
    const noMentions = { parse: [] };
    await interaction.deferReply({ ephemeral: true });

    try {
      if (action === "disable") {
        monitor.disable(guildId);
        return interaction.editReply({ content: "Quest role alerts are disabled for this server.", allowedMentions: noMentions });
      }
      if (action === "status") {
        const status = monitor.status(guildId);
        if (!status) return interaction.editReply("Not configured. Use `/quests notify enable channel:... role:...`.");
        const lines = [
          `**Quest monitor: ${status.enabled ? "enabled" : "disabled"}**`,
          `Channel: <#${status.channelId}> · Role: <@&${status.roleId}>`,
          `Source: <@${status.sourceUserId}> (only this account needs to be linked)`,
          `Polling interval: ${intervalMs / 60_000} minute(s), plus up to 10% jitter`,
          `Last check: ${timestamp(status.lastCheckedAt)}`,
          `Next check: ${status.enabled ? timestamp(status.nextCheckAt) : "Not scheduled"}`,
          `Health: ${status.lastError ?? "OK"}`,
        ];
        return interaction.editReply({ content: lines.join("\n"), allowedMentions: noMentions });
      }
      if (action !== "enable") return interaction.editReply("Unknown notification command.");
      if (!hasSource(interaction.user.id)) {
        return interaction.editReply("First link your monitoring account with `/quests link`, then enable alerts. Role members do not need to link accounts.");
      }

      const guild = interaction.guild ?? await client.guilds.fetch(guildId);
      const selectedChannel = interaction.options.getChannel("channel", true);
      const selectedRole = interaction.options.getRole("role", true);
      const channel = await guild.channels.fetch(selectedChannel.id);
      const role = await guild.roles.fetch(selectedRole.id);
      const member = await guild.members.fetchMe();
      validateNotificationDestination(guild, channel, role, member);

      await monitor.enable({
        guildId, channelId: channel.id, roleId: role.id, sourceUserId: interaction.user.id,
      });
      return interaction.editReply({
        content: `Quest alerts enabled in <#${channel.id}> for <@&${role.id}>.\n` +
          `Checking about every ${intervalMs / 60_000} minute(s) while the bot is online. Existing quests were saved silently; only newly available quests will trigger a ping.\n` +
          "Your linked account is the source; availability can differ for other members.",
        allowedMentions: noMentions,
      });
    } catch (error) {
      // Only our validation/setup errors are shown, never Discord HTTP payloads.
      const message = error instanceof Error && !error.requestBody && !error.rawError
        ? error.message : "Could not configure alerts. Check the channel, role, and bot permissions.";
      return interaction.editReply({ content: message.slice(0, 1500), allowedMentions: noMentions });
    }
  };
}

export function createQuestNotifications({ db, client, decodeToken, intervalMs = 300_000 }) {
  const source = db.prepare("SELECT blob FROM tokens WHERE user_id = ?");
  let monitor;
  monitor = new QuestMonitor({
    db,
    intervalMs,
    fetchQuests: async (userId) => {
      const row = source.get(userId);
      if (!row) throw Object.assign(new Error("Quest source was unlinked."), { fatal: true });
      let token;
      try { token = decodeToken(row.blob); }
      catch { throw Object.assign(new Error("Quest source could not be decrypted."), { fatal: true }); }
      return fetchQuestFeed(token);
    },
    sendNotification: async (config, quest, { isCurrent }) => {
      if (!client.isReady()) throw new Error("Bot is reconnecting.");
      const guild = await client.guilds.fetch(config.guildId);
      const channel = await guild.channels.fetch(config.channelId);
      const role = await guild.roles.fetch(config.roleId);
      const member = await guild.members.fetchMe();
      validateNotificationDestination(guild, channel, role, member);
      // Disabling/reconfiguring while Discord lookups run must not ping an old role.
      const current = monitor.status(config.guildId);
      if (!isCurrent() || !current?.enabled || current.channelId !== config.channelId ||
          current.roleId !== config.roleId || current.sourceUserId !== config.sourceUserId) {
        throw new Error("Quest monitor configuration changed.");
      }
      await channel.send(buildQuestNotification(config, quest));
    },
    log: (message) => console.error(`[quest-monitor] ${message}`),
  });
  const handleCommand = createNotificationCommandHandler({
    monitor, client, intervalMs, hasSource: (userId) => Boolean(source.get(userId)),
  });
  return { monitor, handleCommand };
}
