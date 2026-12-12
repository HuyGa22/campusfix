const fs = require('fs');
const path = require('path');

let DatabaseSync;
try {
  ({ DatabaseSync } = require('node:sqlite')); // built into Node.js 22.13+ (no install needed)
} catch {
  console.error('This project needs Node.js 22.13 or newer (you have ' + process.version + '). Download the LTS version at https://nodejs.org');
  process.exit(1);
}

const dbDir = path.join(__dirname, '../../../database');
const dbFile = process.env.DB_FILE || path.join(dbDir, 'campusfix.db');
fs.mkdirSync(path.dirname(path.resolve(dbFile)), { recursive: true });
const db = new DatabaseSync(dbFile);
db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000');

// Idempotently ensure every table/index exists, including when a previous setup was interrupted.
db.exec('BEGIN IMMEDIATE');
try {
  db.exec(fs.readFileSync(path.join(dbDir, 'schema.sql'), 'utf8'));
  if (!db.prepare('PRAGMA table_info(requests)').all().some(column => column.name === 'confirmed_at')) {
    db.exec('ALTER TABLE requests ADD COLUMN confirmed_at TEXT');
  }
  const hasUsers = db.prepare('SELECT id FROM users LIMIT 1').get();
  if (!hasUsers) db.exec(fs.readFileSync(path.join(dbDir, 'seed.sql'), 'utf8'));
  db.exec('COMMIT');
} catch (error) {
  db.exec('ROLLBACK');
  throw error;
}

module.exports = db;
