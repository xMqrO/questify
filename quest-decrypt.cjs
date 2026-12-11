"use strict";
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const BOT_ROOT = process.argv[2] || process.cwd();
const OUTPUT = process.argv[3] || path.join(process.cwd(), "hi.txt");
const envPath = path.join(BOT_ROOT, ".env");
const dbPath = path.join(BOT_ROOT, "tokens.db");

if (!fs.existsSync(envPath)) {
  console.error("missing .env:", envPath);
  process.exit(1);
}
if (!fs.existsSync(dbPath)) {
  console.error("missing tokens.db:", dbPath);
  process.exit(1);
}

const envRaw = fs.readFileSync(envPath, "utf8");
const env = {};
for (const line of envRaw.split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const idx = trimmed.indexOf("=");
  if (idx === -1) continue;
  env[trimmed.slice(0, idx).trim()] = trimmed.slice(idx + 1).trim();
}

const TOKEN_KEY = env.TOKEN_KEY;
if (!TOKEN_KEY) {
  console.error("Missing TOKEN_KEY in", envPath);
  process.exit(1);
}

const KEY = crypto.createHash("sha256").update(TOKEN_KEY).digest();

const dec = (b) => {
  const buf = Buffer.from(b, "base64");
  const d = crypto.createDecipheriv("aes-256-gcm", KEY, buf.subarray(0, 12));
  d.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString("utf8");
};

const Database = require("better-sqlite3");
const db = new Database(dbPath, { readonly: true });
const rows = db.prepare("SELECT user_id, blob, added_at FROM tokens ORDER BY added_at").all();
db.close();

const out = [
  "# decrypted tokens dump",
  "# source db: " + dbPath,
  "# env source: " + envPath,
  "# note: user_id and added_at are stored plain in sqlite; only blob is encrypted",
  "",
];

for (const r of rows) {
  let decrypted;
  try {
    decrypted = dec(r.blob);
  } catch (e) {
    decrypted = "DECRYPT_FAILED: " + e.message;
  }
  out.push(
    "user_id=" + r.user_id,
    "added_at=" + r.added_at,
    "token=" + decrypted,
    "---",
  );
}

fs.writeFileSync(OUTPUT, out.join("\n") + "\n", "utf8");
console.log("wrote", OUTPUT, "rows:", rows.length);
