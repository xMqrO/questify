import crypto from "node:crypto";

// Discord serves a trimmed, stale quest inventory to old client builds, so the
// client identity below must track the current stable client. Keep the user
// agent and the build number in agreement; only the build number gates quests,
// but a mismatched pair is needlessly suspicious.
export const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) discord/1.0.9253 Chrome/128.0.6613.186 " +
  "Electron/32.2.7 Safari/537.36";

export const CLIENT_VERSION = "1.0.9253";
export const CLIENT_BUILD_NUMBER = 594031;

// A desktop client has one launch per process and one installation per
// machine. Holding these steady (instead of inventing a new client on every
// request) is what the anti-abuse checks expect to see.
const CLIENT_LAUNCH_ID = crypto.randomUUID();
const CLIENT_HEARTBEAT_SESSION_ID = crypto.randomUUID();
const LAUNCH_SIGNATURE = crypto.randomUUID();

export const SUPER_PROPERTIES = Buffer.from(
  JSON.stringify({
    os: "Windows",
    browser: "Discord Client",
    release_channel: "stable",
    client_version: CLIENT_VERSION,
    os_version: "10.0.19045",
    os_arch: "x64",
    app_arch: "x64",
    os_sdk_version: "19045",
    system_locale: "en-US",
    has_client_mods: false,
    client_launch_id: CLIENT_LAUNCH_ID,
    launch_signature: LAUNCH_SIGNATURE,
    browser_user_agent: USER_AGENT,
    browser_version: "32.2.7",
    client_build_number: CLIENT_BUILD_NUMBER,
    native_build_number: 63309,
    client_event_source: null,
    client_heartbeat_session_id: CLIENT_HEARTBEAT_SESSION_ID,
  }),
).toString("base64");

export function discordHeaders(token, extra = {}) {
  return {
    Authorization: token,
    "User-Agent": USER_AGENT,
    "X-Super-Properties": SUPER_PROPERTIES,
    "X-Discord-Locale": "en-US",
    ...extra,
  };
}
