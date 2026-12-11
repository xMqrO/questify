const AUTH_ERROR = "Quest source authorization failed; monitoring was disabled.";
const FETCH_ERROR = "Quest source check failed; retry scheduled.";
const RATE_LIMIT_ERROR = "Quest source is rate limited; retry scheduled.";
const SEND_ERROR = "Notification delivery failed; retry scheduled.";
const STOPPED_ERROR = "Quest monitor is stopped.";
const SUPERSEDED_ERROR = "Quest monitor configuration changed during setup.";

const MAX_SOURCE_BACKOFF_MS = 60 * 60 * 1000;
const MAX_SENDS_PER_GUILD_PER_TICK = 10;

function requiredId(value, name) {
  if (!["string", "number", "bigint"].includes(typeof value)) {
    throw new TypeError(`${name} is required`);
  }

  const id = String(value).trim();
  if (!id) throw new TypeError(`${name} is required`);
  return id;
}

function optionalId(value, name) {
  return value == null ? null : requiredId(value, name);
}

function safeReason(reason) {
  if (reason == null) return null;
  return String(reason).slice(0, 500);
}

function dateMilliseconds(value) {
  if (value == null) return { valid: true, value: null };

  let milliseconds;
  if (value instanceof Date) {
    milliseconds = value.getTime();
  } else if (typeof value === "number") {
    milliseconds = value;
  } else if (typeof value === "string" && value.trim()) {
    const text = value.trim();
    milliseconds = /^\d{11,}$/.test(text) ? Number(text) : Date.parse(text);
  } else {
    return { valid: false, value: null };
  }

  return Number.isFinite(milliseconds)
    ? { valid: true, value: milliseconds }
    : { valid: false, value: null };
}

function questEligibility(quest, now) {
  if (!quest || typeof quest !== "object" || Array.isArray(quest)) {
    return { eligible: false, reason: "invalid" };
  }

  if (quest.preview === true) return { eligible: false, reason: "preview" };

  const starts = dateMilliseconds(quest.startsAt);
  const expires = dateMilliseconds(quest.expiresAt);
  if (!starts.valid || !expires.valid) {
    return { eligible: false, reason: "invalid" };
  }

  let id;
  try {
    id = requiredId(quest.id, "quest.id");
  } catch {
    return { eligible: false, reason: "invalid" };
  }

  if (starts.value != null && starts.value > now) {
    return { eligible: false, reason: "upcoming", eligibleAt: starts.value, id };
  }
  if (expires.value != null && expires.value <= now) {
    return { eligible: false, reason: "expired", id };
  }

  return { eligible: true, id };
}

function validStatus(error) {
  const status = Number(error?.status);
  return Number.isInteger(status) && status >= 100 && status <= 599
    ? status
    : null;
}

function retryAfterMilliseconds(error) {
  const value = Number(error?.retryAfterMs);
  return Number.isFinite(value) && value > 0 ? Math.ceil(value) : 0;
}

/**
 * A single-process, durable quest notification scheduler. It performs no
 * network or Discord operations itself; both external actions are injected.
 */
export class QuestMonitor {
  constructor({
    db,
    fetchQuests,
    sendNotification,
    intervalMs = 300_000,
    now = Date.now,
    random = Math.random,
    log = console.error,
  } = {}) {
    if (!db || typeof db.prepare !== "function" || typeof db.exec !== "function") {
      throw new TypeError("db must be a better-sqlite3 database");
    }
    if (typeof fetchQuests !== "function") {
      throw new TypeError("fetchQuests must be a function");
    }
    if (typeof sendNotification !== "function") {
      throw new TypeError("sendNotification must be a function");
    }
    if (!Number.isFinite(Number(intervalMs)) || Number(intervalMs) <= 0) {
      throw new TypeError("intervalMs must be a positive number");
    }
    if (typeof now !== "function" || typeof random !== "function") {
      throw new TypeError("now and random must be functions");
    }

    this.db = db;
    this.fetchQuests = fetchQuests;
    this.sendNotification = sendNotification;
    this.intervalMs = Math.max(1, Math.floor(Number(intervalMs)));
    this.now = now;
    this.random = random;
    this.log = typeof log === "function" ? log : () => {};

    this._running = false;
    this._halted = false;
    this._lifecycle = 0;
    this._timer = null;
    this._tail = Promise.resolve();
    this._tickPromise = null;
    this._guildEpoch = new Map();
    this._sourceEpoch = new Map();
    this._reconfiguring = new Map();

    this._migrate();
  }

  _migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS quest_monitor_configs (
        guild_id TEXT PRIMARY KEY,
        channel_id TEXT,
        role_id TEXT,
        source_user_id TEXT,
        enabled INTEGER NOT NULL DEFAULT 0,
        revision INTEGER NOT NULL DEFAULT 1,
        last_checked_at INTEGER,
        last_error TEXT,
        last_error_kind TEXT,
        next_check_at INTEGER,
        failure_count INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS quest_monitor_seen (
        guild_id TEXT NOT NULL,
        quest_id TEXT NOT NULL,
        seen_at INTEGER NOT NULL,
        PRIMARY KEY (guild_id, quest_id)
      );

      CREATE TABLE IF NOT EXISTS quest_monitor_outbox (
        guild_id TEXT NOT NULL,
        quest_id TEXT NOT NULL,
        config_revision INTEGER NOT NULL,
        quest_json TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        next_attempt_at INTEGER NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        last_error TEXT,
        PRIMARY KEY (guild_id, quest_id)
      );

      CREATE TABLE IF NOT EXISTS quest_monitor_sources (
        source_user_id TEXT PRIMARY KEY,
        next_fetch_at INTEGER NOT NULL DEFAULT 0,
        failure_count INTEGER NOT NULL DEFAULT 0,
        last_error TEXT,
        last_status INTEGER,
        updated_at INTEGER NOT NULL DEFAULT 0
      );
    `);

    // These additive migrations keep older monitor tables intact.
    this._ensureColumns("quest_monitor_configs", {
      channel_id: "TEXT",
      role_id: "TEXT",
      source_user_id: "TEXT",
      enabled: "INTEGER NOT NULL DEFAULT 0",
      revision: "INTEGER NOT NULL DEFAULT 1",
      last_checked_at: "INTEGER",
      last_error: "TEXT",
      last_error_kind: "TEXT",
      next_check_at: "INTEGER",
      failure_count: "INTEGER NOT NULL DEFAULT 0",
      created_at: "INTEGER NOT NULL DEFAULT 0",
      updated_at: "INTEGER NOT NULL DEFAULT 0",
    });
    this._ensureColumns("quest_monitor_seen", {
      seen_at: "INTEGER NOT NULL DEFAULT 0",
    });
    this._ensureColumns("quest_monitor_outbox", {
      config_revision: "INTEGER NOT NULL DEFAULT 1",
      quest_json: "TEXT",
      created_at: "INTEGER NOT NULL DEFAULT 0",
      next_attempt_at: "INTEGER NOT NULL DEFAULT 0",
      attempts: "INTEGER NOT NULL DEFAULT 0",
      last_error: "TEXT",
    });
    this._ensureColumns("quest_monitor_sources", {
      next_fetch_at: "INTEGER NOT NULL DEFAULT 0",
      failure_count: "INTEGER NOT NULL DEFAULT 0",
      last_error: "TEXT",
      last_status: "INTEGER",
      updated_at: "INTEGER NOT NULL DEFAULT 0",
    });

    this.db.exec(`
      CREATE INDEX IF NOT EXISTS quest_monitor_configs_source_due
        ON quest_monitor_configs (source_user_id, enabled, next_check_at);
      CREATE INDEX IF NOT EXISTS quest_monitor_outbox_due
        ON quest_monitor_outbox (guild_id, next_attempt_at, created_at);
    `);
  }

  _ensureColumns(table, definitions) {
    const existing = new Set(
      this.db.prepare(`PRAGMA table_info(${table})`).all().map((column) => column.name),
    );

    for (const [name, definition] of Object.entries(definitions)) {
      if (!existing.has(name)) {
        this.db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${definition}`);
      }
    }
  }

  _time() {
    const value = Number(this.now());
    if (!Number.isFinite(value)) throw new TypeError("now() must return a finite number");
    return Math.trunc(value);
  }

  _jitter() {
    const value = Number(this.random());
    const unit = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
    return Math.floor(this.intervalMs * 0.1 * unit);
  }

  _nextPollAt(from) {
    return from + this.intervalMs + this._jitter();
  }

  _guildVersion(guildId) {
    return this._guildEpoch.get(guildId) ?? 0;
  }

  _sourceVersion(sourceUserId) {
    return this._sourceEpoch.get(sourceUserId) ?? 0;
  }

  _bumpGuild(guildId) {
    const version = this._guildVersion(guildId) + 1;
    this._guildEpoch.set(guildId, version);
    return version;
  }

  _bumpSource(sourceUserId) {
    const version = this._sourceVersion(sourceUserId) + 1;
    this._sourceEpoch.set(sourceUserId, version);
    return version;
  }

  _enqueue(work) {
    const result = this._tail.then(work, work);
    this._tail = result.catch(() => undefined);
    return result;
  }

  _safeLog(message) {
    try {
      this.log(message);
    } catch {
      // Logging must not stop the scheduler.
    }
  }

  _canContinue(lifecycle) {
    return !this._halted && lifecycle === this._lifecycle;
  }

  _currentConfig(guildId) {
    return this.db
      .prepare("SELECT * FROM quest_monitor_configs WHERE guild_id = ?")
      .get(guildId);
  }

  _matchesSnapshot(row, snapshot) {
    return Boolean(
      row &&
        row.enabled === 1 &&
        row.source_user_id === snapshot.sourceUserId &&
        Number(row.revision) === snapshot.revision &&
        this._guildVersion(snapshot.guildId) === snapshot.epoch &&
        !this._reconfiguring.has(snapshot.guildId),
    );
  }

  status(guildId) {
    const id = requiredId(guildId, "guildId");
    const row = this._currentConfig(id);
    if (!row) return null;

    return {
      guildId: row.guild_id,
      channelId: row.channel_id,
      roleId: row.role_id ?? null,
      sourceUserId: row.source_user_id,
      enabled: row.enabled === 1,
      lastCheckedAt: row.last_checked_at ?? null,
      lastError: row.last_error ?? null,
      nextCheckAt: row.next_check_at ?? null,
    };
  }

  async enable({ guildId, channelId, roleId, sourceUserId } = {}) {
    const config = {
      guildId: requiredId(guildId, "guildId"),
      channelId: requiredId(channelId, "channelId"),
      roleId: optionalId(roleId, "roleId"),
      sourceUserId: requiredId(sourceUserId, "sourceUserId"),
    };

    const operation = this._bumpGuild(config.guildId);
    this._reconfiguring.set(config.guildId, operation);
    const lifecycle = this._lifecycle;

    try {
      return await this._enqueue(() =>
        this._enableInternal(config, operation, lifecycle),
      );
    } finally {
      if (this._reconfiguring.get(config.guildId) === operation) {
        this._reconfiguring.delete(config.guildId);
      }
    }
  }

  async _enableInternal(config, operation, lifecycle) {
    if (!this._canContinue(lifecycle)) throw new Error(STOPPED_ERROR);
    if (this._guildVersion(config.guildId) !== operation) {
      throw new Error(SUPERSEDED_ERROR);
    }

    const before = this._time();
    const sourceState = this.db
      .prepare("SELECT * FROM quest_monitor_sources WHERE source_user_id = ?")
      .get(config.sourceUserId);
    if (sourceState && Number(sourceState.next_fetch_at) > before) {
      const error = new Error(sourceState.last_error || FETCH_ERROR);
      error.retryAfterMs = Number(sourceState.next_fetch_at) - before;
      if (sourceState.last_status != null) error.status = sourceState.last_status;
      throw error;
    }

    const sourceEpoch = this._sourceVersion(config.sourceUserId);
    let quests;
    try {
      quests = await this.fetchQuests(config.sourceUserId);
      if (!Array.isArray(quests)) {
        throw new TypeError("Quest feed did not return an array");
      }
    } catch (error) {
      if (
        !this._canContinue(lifecycle) ||
        this._guildVersion(config.guildId) !== operation ||
        this._sourceVersion(config.sourceUserId) !== sourceEpoch
      ) {
        throw new Error(
          this._canContinue(lifecycle) ? SUPERSEDED_ERROR : STOPPED_ERROR,
        );
      }

      const failure = this._recordFetchFailure(
        config.sourceUserId,
        error,
        this._time(),
      );
      this._safeLog(failure.message);
      throw this._publicFetchError(error, failure);
    }

    if (!this._canContinue(lifecycle)) throw new Error(STOPPED_ERROR);
    if (
      this._guildVersion(config.guildId) !== operation ||
      this._sourceVersion(config.sourceUserId) !== sourceEpoch
    ) {
      throw new Error(SUPERSEDED_ERROR);
    }

    const checkedAt = this._time();
    const nextCheckAt = this._nextPollAt(checkedAt);
    const eligibleIds = [];
    for (const quest of quests) {
      const eligibility = questEligibility(quest, checkedAt);
      if (eligibility.eligible) eligibleIds.push(eligibility.id);
    }

    this.db.transaction(() => {
      const previous = this._currentConfig(config.guildId);
      const revision = Math.max(0, Number(previous?.revision) || 0) + 1;

      this.db
        .prepare(`
          INSERT INTO quest_monitor_configs (
            guild_id, channel_id, role_id, source_user_id, enabled, revision,
            last_checked_at, last_error, last_error_kind, next_check_at,
            failure_count, created_at, updated_at
          ) VALUES (?, ?, ?, ?, 1, ?, ?, NULL, NULL, ?, 0, ?, ?)
          ON CONFLICT(guild_id) DO UPDATE SET
            channel_id = excluded.channel_id,
            role_id = excluded.role_id,
            source_user_id = excluded.source_user_id,
            enabled = 1,
            revision = excluded.revision,
            last_checked_at = excluded.last_checked_at,
            last_error = NULL,
            last_error_kind = NULL,
            next_check_at = excluded.next_check_at,
            failure_count = 0,
            updated_at = excluded.updated_at
        `)
        .run(
          config.guildId,
          config.channelId,
          config.roleId,
          config.sourceUserId,
          revision,
          checkedAt,
          nextCheckAt,
          previous?.created_at || checkedAt,
          checkedAt,
        );

      // A new baseline supersedes notifications queued for an older config.
      this.db
        .prepare("DELETE FROM quest_monitor_outbox WHERE guild_id = ?")
        .run(config.guildId);

      const seed = this.db.prepare(`
        INSERT OR IGNORE INTO quest_monitor_seen (guild_id, quest_id, seen_at)
        VALUES (?, ?, ?)
      `);
      for (const questId of eligibleIds) seed.run(config.guildId, questId, checkedAt);

      this._recordSourceSuccess(config.sourceUserId, checkedAt);
    })();

    return this.status(config.guildId);
  }

  disable(guildId, reason = null) {
    const id = requiredId(guildId, "guildId");
    this._bumpGuild(id);
    this._reconfiguring.delete(id);
    const at = this._time();
    const message = safeReason(reason);

    const result = this.db
      .prepare(`
        UPDATE quest_monitor_configs
        SET enabled = 0,
            revision = COALESCE(revision, 0) + 1,
            last_error = ?,
            last_error_kind = CASE WHEN ? IS NULL THEN NULL ELSE 'disabled' END,
            next_check_at = NULL,
            updated_at = ?
        WHERE guild_id = ?
      `)
      .run(message, message, at, id);
    return result.changes > 0;
  }

  disableForSource(sourceUserId, reason = null) {
    const id = requiredId(sourceUserId, "sourceUserId");
    this._bumpSource(id);
    const guilds = this.db
      .prepare("SELECT guild_id FROM quest_monitor_configs WHERE source_user_id = ?")
      .all(id);
    for (const { guild_id: guildId } of guilds) {
      this._bumpGuild(guildId);
      this._reconfiguring.delete(guildId);
    }

    const at = this._time();
    const message = safeReason(reason);
    const result = this.db
      .prepare(`
        UPDATE quest_monitor_configs
        SET enabled = 0,
            revision = COALESCE(revision, 0) + 1,
            last_error = ?,
            last_error_kind = CASE WHEN ? IS NULL THEN NULL ELSE 'disabled' END,
            next_check_at = NULL,
            updated_at = ?
        WHERE source_user_id = ?
      `)
      .run(message, message, at, id);
    return result.changes;
  }

  start() {
    if (this._running) return;

    if (this._halted) {
      this._halted = false;
      this._lifecycle += 1;
    }
    this._running = true;

    const scanMs = Math.max(1_000, Math.min(5_000, this.intervalMs));
    this._timer = setInterval(() => {
      this.tick().catch(() => {
        this._safeLog("Quest monitor tick failed.");
      });
    }, scanMs);
    this._timer.unref?.();

    this.tick().catch(() => {
      this._safeLog("Quest monitor tick failed.");
    });
  }

  stop() {
    this._running = false;
    this._halted = true;
    this._lifecycle += 1;
    if (this._timer) clearInterval(this._timer);
    this._timer = null;

    // In-flight external calls cannot be cancelled, but lifecycle checks stop
    // their results and prevent any subsequent fetch or send.
    return this._tail.catch(() => undefined);
  }

  async tick() {
    if (this._tickPromise) return this._tickPromise;

    const lifecycle = this._lifecycle;
    const task = this._enqueue(() => this._tickInternal(lifecycle));
    this._tickPromise = task;
    try {
      return await task;
    } finally {
      if (this._tickPromise === task) this._tickPromise = null;
    }
  }

  async _tickInternal(lifecycle) {
    if (!this._canContinue(lifecycle)) return;

    const at = this._time();
    const enabledRows = this.db
      .prepare(`
        SELECT * FROM quest_monitor_configs
        WHERE enabled = 1
          AND next_check_at IS NOT NULL
        ORDER BY source_user_id, guild_id
      `)
      .all();

    // A source is due if any of its servers is due. Fan that one response out
    // to every enabled server so independently enabled/jittered schedules do
    // not turn into one API request per server.
    const dueSources = new Set(enabledRows
      .filter((row) => row.next_check_at <= at && !this._reconfiguring.has(row.guild_id))
      .map((row) => row.source_user_id));

    const groups = new Map();
    for (const row of enabledRows) {
      if (!dueSources.has(row.source_user_id)) continue;
      if (this._reconfiguring.has(row.guild_id)) continue;
      const snapshot = {
        guildId: row.guild_id,
        sourceUserId: row.source_user_id,
        revision: Number(row.revision),
        epoch: this._guildVersion(row.guild_id),
      };
      const group = groups.get(row.source_user_id) ?? [];
      group.push(snapshot);
      groups.set(row.source_user_id, group);
    }

    for (const [sourceUserId, snapshots] of groups) {
      if (!this._canContinue(lifecycle)) return;
      await this._pollSource(sourceUserId, snapshots, lifecycle);
    }

    if (this._canContinue(lifecycle)) {
      await this._deliverPending(lifecycle);
    }
  }

  async _pollSource(sourceUserId, snapshots, lifecycle) {
    const currentSnapshots = snapshots.filter((snapshot) =>
      this._matchesSnapshot(this._currentConfig(snapshot.guildId), snapshot),
    );
    if (!currentSnapshots.length || !this._canContinue(lifecycle)) return;

    const before = this._time();
    const sourceState = this.db
      .prepare("SELECT * FROM quest_monitor_sources WHERE source_user_id = ?")
      .get(sourceUserId);
    if (sourceState && Number(sourceState.next_fetch_at) > before) {
      const next = Number(sourceState.next_fetch_at);
      const update = this.db.prepare(`
        UPDATE quest_monitor_configs
        SET next_check_at = CASE
              WHEN next_check_at IS NULL OR next_check_at < ? THEN ?
              ELSE next_check_at
            END,
            updated_at = ?
        WHERE guild_id = ? AND enabled = 1 AND revision = ?
      `);
      this.db.transaction(() => {
        for (const snapshot of currentSnapshots) {
          update.run(next, next, before, snapshot.guildId, snapshot.revision);
        }
      })();
      return;
    }

    const sourceEpoch = this._sourceVersion(sourceUserId);
    let quests;
    try {
      quests = await this.fetchQuests(sourceUserId);
      if (!Array.isArray(quests)) {
        throw new TypeError("Quest feed did not return an array");
      }
    } catch (error) {
      if (
        this._canContinue(lifecycle) &&
        this._sourceVersion(sourceUserId) === sourceEpoch
      ) {
        const failure = this._recordFetchFailure(sourceUserId, error, this._time());
        this._safeLog(failure.message);
      }
      return;
    }

    if (
      !this._canContinue(lifecycle) ||
      this._sourceVersion(sourceUserId) !== sourceEpoch
    ) {
      return;
    }

    const checkedAt = this._time();
    const candidates = [];
    for (const quest of quests) {
      const eligibility = questEligibility(quest, checkedAt);
      if (!eligibility.eligible) continue;

      try {
        const json = JSON.stringify(quest);
        if (typeof json !== "string") continue;
        candidates.push({
          id: eligibility.id,
          json,
        });
      } catch {
        // A malformed injected item is suppressed rather than poisoning a poll.
      }
    }

    const validSnapshots = currentSnapshots.filter((snapshot) =>
      this._matchesSnapshot(this._currentConfig(snapshot.guildId), snapshot),
    );
    const nextCheckAt = this._nextPollAt(checkedAt);

    this.db.transaction(() => {
      const seen = this.db.prepare(`
        SELECT 1 FROM quest_monitor_seen WHERE guild_id = ? AND quest_id = ?
      `);
      const pending = this.db.prepare(`
        SELECT 1 FROM quest_monitor_outbox WHERE guild_id = ? AND quest_id = ?
      `);
      const insertPending = this.db.prepare(`
        INSERT INTO quest_monitor_outbox (
          guild_id, quest_id, config_revision, quest_json, created_at,
          next_attempt_at, attempts, last_error
        ) VALUES (?, ?, ?, ?, ?, ?, 0, NULL)
      `);
      const refreshPending = this.db.prepare(`
        UPDATE quest_monitor_outbox
        SET quest_json = ?
        WHERE guild_id = ? AND quest_id = ? AND config_revision = ?
      `);
      const updateConfig = this.db.prepare(`
        UPDATE quest_monitor_configs
        SET last_checked_at = ?,
            last_error = CASE WHEN last_error_kind = 'fetch' THEN NULL ELSE last_error END,
            last_error_kind = CASE WHEN last_error_kind = 'fetch' THEN NULL ELSE last_error_kind END,
            next_check_at = ?,
            failure_count = 0,
            updated_at = ?
        WHERE guild_id = ? AND enabled = 1 AND revision = ? AND source_user_id = ?
      `);

      for (const snapshot of validSnapshots) {
        for (const candidate of candidates) {
          if (seen.get(snapshot.guildId, candidate.id)) continue;
          if (pending.get(snapshot.guildId, candidate.id)) {
            refreshPending.run(
              candidate.json,
              snapshot.guildId,
              candidate.id,
              snapshot.revision,
            );
            continue;
          }
          insertPending.run(
            snapshot.guildId,
            candidate.id,
            snapshot.revision,
            candidate.json,
            checkedAt,
            checkedAt,
          );
        }

        updateConfig.run(
          checkedAt,
          nextCheckAt,
          checkedAt,
          snapshot.guildId,
          snapshot.revision,
          sourceUserId,
        );
      }

      this._recordSourceSuccess(sourceUserId, checkedAt);
    })();
  }

  _recordSourceSuccess(sourceUserId, at) {
    this.db
      .prepare(`
        INSERT INTO quest_monitor_sources (
          source_user_id, next_fetch_at, failure_count, last_error,
          last_status, updated_at
        ) VALUES (?, 0, 0, NULL, NULL, ?)
        ON CONFLICT(source_user_id) DO UPDATE SET
          next_fetch_at = 0,
          failure_count = 0,
          last_error = NULL,
          last_status = NULL,
          updated_at = excluded.updated_at
      `)
      .run(sourceUserId, at);
  }

  _recordFetchFailure(sourceUserId, error, at) {
    const status = validStatus(error);
    const unauthorized = status === 401 || status === 403 || Boolean(error?.fatal);
    const message = unauthorized
      ? AUTH_ERROR
      : status === 429
        ? RATE_LIMIT_ERROR
        : FETCH_ERROR;

    const previous = this.db
      .prepare("SELECT failure_count FROM quest_monitor_sources WHERE source_user_id = ?")
      .get(sourceUserId);
    const failureCount = Math.max(0, Number(previous?.failure_count) || 0) + 1;

    let nextFetchAt = 0;
    if (!unauthorized) {
      const exponent = Math.min(20, failureCount - 1);
      const backoff = Math.min(
        MAX_SOURCE_BACKOFF_MS,
        this.intervalMs * 2 ** exponent,
      );
      const retryAfter = retryAfterMilliseconds(error);
      nextFetchAt = at + Math.max(backoff, retryAfter);
    }

    this.db.transaction(() => {
      this.db
        .prepare(`
          INSERT INTO quest_monitor_sources (
            source_user_id, next_fetch_at, failure_count, last_error,
            last_status, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT(source_user_id) DO UPDATE SET
            next_fetch_at = excluded.next_fetch_at,
            failure_count = excluded.failure_count,
            last_error = excluded.last_error,
            last_status = excluded.last_status,
            updated_at = excluded.updated_at
        `)
        .run(sourceUserId, nextFetchAt, failureCount, message, status, at);

      if (unauthorized) {
        this.db
          .prepare(`
            UPDATE quest_monitor_configs
            SET enabled = 0,
                revision = COALESCE(revision, 0) + 1,
                last_checked_at = ?,
                last_error = ?,
                last_error_kind = 'auth',
                next_check_at = NULL,
                failure_count = failure_count + 1,
                updated_at = ?
            WHERE source_user_id = ?
          `)
          .run(at, message, at, sourceUserId);
      } else {
        this.db
          .prepare(`
            UPDATE quest_monitor_configs
            SET last_checked_at = ?,
                last_error = ?,
                last_error_kind = 'fetch',
                next_check_at = CASE
                  WHEN next_check_at IS NULL OR next_check_at < ? THEN ?
                  ELSE next_check_at
                END,
                failure_count = failure_count + 1,
                updated_at = ?
            WHERE source_user_id = ? AND enabled = 1
          `)
          .run(at, message, nextFetchAt, nextFetchAt, at, sourceUserId);
      }
    })();

    if (unauthorized) {
      this._bumpSource(sourceUserId);
      const guilds = this.db
        .prepare("SELECT guild_id FROM quest_monitor_configs WHERE source_user_id = ?")
        .all(sourceUserId);
      for (const { guild_id: guildId } of guilds) {
        this._bumpGuild(guildId);
        this._reconfiguring.delete(guildId);
      }
    }

    return { message, nextFetchAt, status, unauthorized };
  }

  _publicFetchError(error, failure) {
    const result = new Error(failure.message);
    if (failure.status != null) result.status = failure.status;
    if (failure.nextFetchAt > 0) {
      result.retryAfterMs = Math.max(0, failure.nextFetchAt - this._time());
    }
    if (error?.fatal) result.fatal = true;
    return result;
  }

  async _deliverPending(lifecycle) {
    const at = this._time();
    const guildRows = this.db
      .prepare(`
        SELECT DISTINCT outbox.guild_id
        FROM quest_monitor_outbox AS outbox
        JOIN quest_monitor_configs AS config
          ON config.guild_id = outbox.guild_id
         AND config.revision = outbox.config_revision
        WHERE config.enabled = 1 AND outbox.next_attempt_at <= ?
        ORDER BY outbox.guild_id
      `)
      .all(at);

    for (const { guild_id: guildId } of guildRows) {
      if (!this._canContinue(lifecycle)) return;
      if (this._reconfiguring.has(guildId)) continue;

      const initialConfig = this._currentConfig(guildId);
      if (!initialConfig || initialConfig.enabled !== 1) continue;
      const revision = Number(initialConfig.revision);
      const epoch = this._guildVersion(guildId);
      const rows = this.db
        .prepare(`
          SELECT * FROM quest_monitor_outbox
          WHERE guild_id = ? AND config_revision = ? AND next_attempt_at <= ?
          ORDER BY created_at, quest_id
          LIMIT ?
        `)
        .all(guildId, revision, at, MAX_SENDS_PER_GUILD_PER_TICK);

      for (const row of rows) {
        if (!this._canContinue(lifecycle)) return;
        if (
          this._guildVersion(guildId) !== epoch ||
          this._reconfiguring.has(guildId)
        ) {
          break;
        }

        const current = this._currentConfig(guildId);
        if (
          !current ||
          current.enabled !== 1 ||
          Number(current.revision) !== revision ||
          current.source_user_id !== initialConfig.source_user_id
        ) {
          break;
        }

        let quest;
        try {
          quest = JSON.parse(row.quest_json);
        } catch {
          this.db
            .prepare("DELETE FROM quest_monitor_outbox WHERE guild_id = ? AND quest_id = ?")
            .run(guildId, row.quest_id);
          continue;
        }

        const deliveryTime = this._time();
        const eligibility = questEligibility(quest, deliveryTime);
        if (!eligibility.eligible) {
          if (eligibility.reason === "upcoming") {
            this.db
              .prepare(`
                UPDATE quest_monitor_outbox SET next_attempt_at = ?
                WHERE guild_id = ? AND quest_id = ? AND config_revision = ?
              `)
              .run(eligibility.eligibleAt, guildId, row.quest_id, revision);
          } else {
            this.db
              .prepare("DELETE FROM quest_monitor_outbox WHERE guild_id = ? AND quest_id = ?")
              .run(guildId, row.quest_id);
          }
          continue;
        }

        const notificationConfig = {
          guildId: current.guild_id,
          channelId: current.channel_id,
          roleId: current.role_id ?? null,
          sourceUserId: current.source_user_id,
        };

        try {
          // The Discord adapter may await channel/role lookups. Let it recheck
          // cancellation immediately before the external send, not just here.
          await this.sendNotification(notificationConfig, quest, {
            isCurrent: () => this._canContinue(lifecycle) &&
              this._guildVersion(guildId) === epoch &&
              !this._reconfiguring.has(guildId) &&
              this._matchesSnapshot(this._currentConfig(guildId), {
                guildId, sourceUserId: initialConfig.source_user_id, revision, epoch,
              }),
          });
        } catch (error) {
          if (
            !this._canContinue(lifecycle) ||
            this._guildVersion(guildId) !== epoch ||
            this._reconfiguring.has(guildId)
          ) {
            return;
          }

          const after = this._currentConfig(guildId);
          if (
            !after ||
            after.enabled !== 1 ||
            Number(after.revision) !== revision
          ) {
            break;
          }

          const attempts = Math.max(0, Number(row.attempts) || 0) + 1;
          const base = Math.max(1, Math.min(this.intervalMs, 60_000));
          const backoff = Math.min(
            MAX_SOURCE_BACKOFF_MS,
            base * 2 ** Math.min(20, attempts - 1),
          );
          const retryAt = this._time() + Math.max(
            backoff,
            retryAfterMilliseconds(error),
          );

          this.db.transaction(() => {
            this.db
              .prepare(`
                UPDATE quest_monitor_outbox
                SET attempts = ?, next_attempt_at = ?, last_error = ?
                WHERE guild_id = ? AND quest_id = ? AND config_revision = ?
              `)
              .run(attempts, retryAt, SEND_ERROR, guildId, row.quest_id, revision);
            this.db
              .prepare(`
                UPDATE quest_monitor_configs
                SET last_error = ?, last_error_kind = 'send', updated_at = ?
                WHERE guild_id = ? AND enabled = 1 AND revision = ?
              `)
              .run(SEND_ERROR, this._time(), guildId, revision);
          })();
          this._safeLog(SEND_ERROR);
          break;
        }

        // The send was acknowledged. Persist it even if shutdown/disable began
        // during that request; stop() waits for this transaction before closing
        // the DB. Lifecycle checks above still prevent starting another send.
        // A process crash after the external send and before this transaction
        // can duplicate one notification after restart; exactly-once delivery
        // is otherwise impossible without cooperation from the sender.
        this.db.transaction(() => {
          this.db
            .prepare(`
              INSERT OR IGNORE INTO quest_monitor_seen (guild_id, quest_id, seen_at)
              VALUES (?, ?, ?)
            `)
            .run(guildId, row.quest_id, this._time());
          this.db
            .prepare(`
              DELETE FROM quest_monitor_outbox
              WHERE guild_id = ? AND quest_id = ? AND config_revision = ?
            `)
            .run(guildId, row.quest_id, revision);
          this.db
            .prepare(`
              UPDATE quest_monitor_configs
              SET last_error = CASE WHEN last_error_kind = 'send' THEN NULL ELSE last_error END,
                  last_error_kind = CASE WHEN last_error_kind = 'send' THEN NULL ELSE last_error_kind END,
                  updated_at = ?
              WHERE guild_id = ? AND enabled = 1 AND revision = ?
            `)
            .run(this._time(), guildId, revision);
        })();
      }
    }
  }
}
