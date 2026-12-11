// Baza danych: wbudowany SQLite z Node.js 22 (node:sqlite) – zero zależności.
// Cała baza to jeden plik (DB_PATH), łatwy do backupu.
'use strict';
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');
const { hashSecret } = require('./auth');

const DEFAULT_SETTINGS = {
  salon_name: 'Barber SHOP Piła',
  stamps_required: '9',
  loyalty_reward: 'Strzyżenie gratis',
  referral_reward: 'Rabat 20 zł na wizytę',
  booking_url: '',
  stamp_valid_months: '12',
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS clients (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  phone             TEXT NOT NULL UNIQUE,
  name              TEXT NOT NULL,
  member_code       TEXT NOT NULL UNIQUE,   -- kod pokazywany barberowi
  referral_code     TEXT NOT NULL UNIQUE,   -- kod do polecania znajomych
  referred_by       INTEGER REFERENCES clients(id),
  stamps            INTEGER NOT NULL DEFAULT 0,
  marketing_consent INTEGER NOT NULL DEFAULT 0,
  created_at        TEXT NOT NULL DEFAULT (datetime('now')),
  last_visit_at     TEXT
);

CREATE TABLE IF NOT EXISTS barbers (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  name     TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  active   INTEGER NOT NULL DEFAULT 1
);

-- Każda pieczątka = jedna wizyta (log: kto i kiedy dodał).
CREATE TABLE IF NOT EXISTS visits (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id  INTEGER NOT NULL REFERENCES clients(id),
  barber_id  INTEGER NOT NULL REFERENCES barbers(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS visits_client ON visits(client_id, created_at);

CREATE TABLE IF NOT EXISTS rewards (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id    INTEGER NOT NULL REFERENCES clients(id),
  type         TEXT NOT NULL CHECK (type IN ('loyalty','referral')),
  description  TEXT NOT NULL,
  source_client_id INTEGER REFERENCES clients(id), -- przy poleceniu: kogo dotyczy
  created_at   TEXT NOT NULL DEFAULT (datetime('now')),
  redeemed_at  TEXT,
  redeemed_by  INTEGER REFERENCES barbers(id)
);
CREATE INDEX IF NOT EXISTS rewards_client ON rewards(client_id);

CREATE TABLE IF NOT EXISTS otp_codes (
  phone      TEXT PRIMARY KEY,
  code_hash  TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts   INTEGER NOT NULL DEFAULT 0,
  sent_at    INTEGER NOT NULL
);
`;

function openDb(dbPath) {
  if (dbPath !== ':memory:') fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  const ins = db.prepare('INSERT OR IGNORE INTO settings(key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) ins.run(k, v);
  if (!db.prepare('SELECT 1 FROM barbers LIMIT 1').get()) {
    db.prepare('INSERT INTO barbers(name, pin_hash) VALUES (?, ?)').run('Jhon', hashSecret('1234'));
  }
  return db;
}

function getSettings(db) {
  const out = {};
  for (const r of db.prepare('SELECT key, value FROM settings').all()) out[r.key] = r.value;
  out.stamps_required = Number(out.stamps_required);
  out.stamp_valid_months = Number(out.stamp_valid_months);
  return out;
}

// Prosta transakcja – node:sqlite nie ma jeszcze helpera.
function tx(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

module.exports = { openDb, getSettings, tx, DEFAULT_SETTINGS };
