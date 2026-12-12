# Questify

Discord bot that automates Discord quests (game, stream, video, activity, achievement) and forges profile badges (game time, played games, HypeSquad) headlessly over plain HTTP. No Discord client required.

## Features

- `/quests link` stores your token (AES-256-GCM encrypted at rest)
- `/quests run` lists every quest Discord exposes for the account, then runs the selected ones or all of them
- `/quests claim` claims completed-but-unclaimed rewards
- `/quests unlink` deletes your stored token
- `/quests notify enable channel role` monitors new quests and pings a server role
- `/quests notify disable` stops server alerts; `/quests notify status` shows health
- `/gametime hours games` forges game-time hours
- `/played games hours` forges played-game sessions
- `/hypesquad house` sets HypeSquad house (bravery/brilliance/balance)
- `/help` help panel

## Auto-claim captcha solving (optional)

Discord gates `claim-reward` behind Enterprise hCaptcha. With a [NoneCap](https://nonecap.com) key the bot solves the challenge and retries the claim automatically; without a key it behaves exactly as before and marks captcha-gated quests `needs_manual`.

```
NONECAP_KEY=nc_live_...
# Optional
CAPTCHA_PROXY=http://user:pass@host:port   # sticky exit: Discord binds the token to the solve IP
CAPTCHA_TIMEOUT_MS=120000
CAPTCHA_SOLVER=off                         # disable solving without removing the key
```

How it works:

- A failed claim returns `captcha_sitekey`, and often `captcha_rqdata` / `captcha_rqtoken` / `captcha_session_id`.
- The sitekey and **fresh** `rqdata` are sent to the solver as an `hcaptcha_enterprise` task.
- The solved `P1_` token is replayed as `X-Captcha-Key`, with `X-Captcha-Rqtoken` and `X-Captcha-Session-Id` when present, and the solver's `user_agent` as `User-Agent`.
- A solve that Discord accepts is reported `accepted`; a rejected one is reported `rejected` and the loop asks for a fresh challenge. Failed solves are not billed.
- Proxyless solves egress from the solver's pool. If claims keep returning `invalid-response` while the token is valid, set `CAPTCHA_PROXY` to a sticky proxy on the account's own network.

## Web dashboard

The bot serves a token-gated control panel on `PORT` (default `8080`).

```
DASHBOARD_TOKEN=some_long_random_string
```

It is a Discord-style client running as the bot account:

- server rail, channel list and member list, with message history loaded over REST
- send messages, reply, edit, delete, react, upload images/videos/files (drag-drop or paste)
- live message polling, markdown, embeds, attachments and reactions rendered inline
- member list grouped by top role; click a member (or any message author) to open a Discord-style profile popout with joined dates, user id and **role management** — click `+ Add role` to assign, ✕ on a role pill to remove, hierarchy/managed roles marked and locked
- light / dark theme toggle in the top bar (light palette from the Discord-UI-Clone reference)
- invite link generator that copies the link to the clipboard
- **Linked tokens** tab: every stored account with profile (id, username, email, verification), live valid/dead status, reveal/copy token, per-account re-check and unlink
- a bot console for the built-in commands

The token can also be passed as `?token=...` once, or as an `x-dash-token` header for scripting:

```sh
curl -H "x-dash-token: $DASHBOARD_TOKEN" https://your-service.up.railway.app/api/me
curl -H "x-dash-token: $DASHBOARD_TOKEN" -H "content-type: application/json" \
     -d '{"cmd":"guilds"}' https://your-service.up.railway.app/api/exec
```

### API

| Endpoint | Purpose |
| --- | --- |
| `GET /api/me` | bot identity, ping, guild list |
| `GET /api/guild?id=` | channels, roles, members count |
| `GET /api/members?id=` | member roster |
| `GET /api/messages?channel=&before=&after=` | channel history |
| `POST /api/send` | `{channel, content, reply, attachments}` |
| `POST /api/upload` | raw body, `x-file-name` header; returns an upload id |
| `POST /api/edit`, `POST /api/delete`, `POST /api/react`, `POST /api/typing` | message actions |
| `POST /api/invite` | `{guild}` → invite URL |
| `GET /api/tokens` | linked accounts with live status |
| `POST /api/tokens/reveal` | `{user_id}` → raw token |
| `POST /api/tokens/check`, `POST /api/tokens/unlink` | single-account actions |
| `GET /api/logs`, `POST /api/exec` | console output and bot commands |

## Setup

1. Install Node.js 24 LTS (minimum 22.12).
2. `npm ci`
3. Create `.env`:
   ```
   BOT_TOKEN=your_bot_token
   CLIENT_ID=your_application_id
    TOKEN_KEY=any_random_string
    QUEST_POLL_MINUTES=5
   ```
4. `npm start`

## Server role alerts

1. Create a role such as **QuestAlerts**, and assign it to members who want pings.
2. Give the bot **View Channel** and **Send Messages** in the announcements channel. Alerts are sent as Components V2 containers, so no Embed Links permission is needed.
3. Make the chosen role mentionable, or grant the bot **Mention All Roles** in that channel. Alerts explicitly allow only the chosen role; they never use `@everyone` or mention individual users.
4. As a member with **Manage Server**, link the account that will supply the quest feed using the existing `/quests link` command. Only the monitoring account needs to be linked, not role members.
5. Run:
   ```text
   /quests notify enable channel:#quests role:@QuestAlerts
   /quests notify status
   ```

The bot checks `GET /api/v9/quests/@me` about every **5 minutes**, plus up to 10% jitter. `QUEST_POLL_MINUTES` accepts 1–60 minutes. This is periodic polling, not an instantaneous gateway event. When a new active quest appears, the bot posts its name, available reward text, expiry, and a Discord link, and pings the configured role. Members' own Discord notification settings still apply.

- The first successful setup fetch is a **silent baseline**: existing quests do not flood the channel. Upcoming and preview quests can trigger later once active.
- Configuration, discovered IDs, pending delivery retries, and rate-limit backoff persist in `tokens.db`. Normal restarts do not reannounce old quests. A crash immediately after Discord accepts a message but before SQLite records it can cause a duplicate on retry.
- Each server has one channel/role configuration. Running `enable` again replaces it and takes a fresh silent baseline, preserving historical dedupe. Disabled-period quests are not backfilled on re-enable.
- `/quests notify disable` stops that server's monitor. Unlinking or re-linking the source account disables all monitors using it, preventing stale alerts from a replaced source. Authentication failures also disable monitoring; relink and enable again to recover.
- Network errors and rate limits back off automatically. Failed channel sends remain queued and retry; check `/quests notify status` and restore channel/role permissions if needed.
- The feed is an undocumented **user-session** endpoint, not a public feed or supported bot-token API. It only shows quests available to the source account; campaigns can vary by region, account, and platform. This cannot guarantee a complete worldwide release feed.

Notification monitoring is read-only: it never enrolls in, progresses, or claims a quest.

## Offline checks

```text
npm run check
npm test
```

Tests use fake Discord/API responses and isolated SQLite databases; no linked tokens or live Discord connection are needed.

## Hosting

- Continuous monitoring requires an **always-on computer/VPS** or a non-sleeping worker host. Closing a foreground terminal, shutting down the PC, or using a sleeping free host stops polling; code alone does not provide 24/7 uptime.
- Run **one instance only** against the database; do not use a PM2 cluster or multiple replicas.
- A PM2 configuration is included:
  ```text
  npm install --global pm2
  pm2 start ecosystem.config.cjs
  pm2 save
  pm2 logs questify
  ```
  On a Linux VPS, run `pm2 startup` and follow its printed command to restore the process after reboot. On Windows, configure a startup task/service to run `pm2 resurrect` under the same user. PM2 does not prevent the machine from sleeping.
- The included `.dockerignore` excludes local credentials, databases, and host dependencies. Pass environment variables/secrets at runtime and mount the persistent database rather than copying them into the image.
- Docker example:
  ```
   FROM node:24-bookworm-slim
  WORKDIR /app
  COPY package*.json ./
  RUN npm ci --omit=dev
  COPY . .
  CMD ["node", "bot.js"]
  ```
- Expose nothing; the bot only needs outbound HTTPS/WebSocket to discord.com.
- Persist `tokens.db` across restarts/redeploys (volume mount in Docker), and keep `TOKEN_KEY` stable so linked credentials remain readable. Protect both the database and environment file; do not bake them into a public image.
- Graceful SIGINT/SIGTERM shutdown stops polling before closing SQLite. No always-on deployment is provisioned automatically by this repository.

## How it works

All quest and badge logic is plain HTTP against `discord.com/api/v9`:

- GAME / STREAM / ACTIVITY: `POST /quests/{id}/heartbeat` every ~20s
- VIDEO: `POST /quests/{id}/video-progress` ramping timestamp to target
- ACHIEVEMENT: OAuth authorize -> proxy-tickets -> discordsays acf chain
- Game time / played games: science events
- HypeSquad: `POST /hypesquad/online`

Tokens are AES-256-GCM encrypted at rest. Captcha claims are reported back as `needs_manual`.

## Notes

- Per-token runs are serial. Global concurrency capped at 4.
- Revoke tokens via Discord -> Settings -> Devices when unlinking.
- Automating user accounts may violate Discord's Terms of Service. Use at your own risk.
