const db = require('better-sqlite3')('/app/data/tokens.db');
db.exec('ALTER TABLE tokens ADD COLUMN banned INTEGER NOT NULL DEFAULT 0;');
console.log('Column added');