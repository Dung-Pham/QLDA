import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';
import { createSeedState } from './seedData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_ROOT = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(SERVER_ROOT, '.env') });

const STATE_KEY = 'qlda_state';
const SQLITE_PATH = path.join(SERVER_ROOT, 'data', 'qlda.sqlite');

let driver = null; // 'mysql' | 'sqlite'
let dbMode = 'Initializing...';
let mysqlPool = null;
let sqliteDb = null;

function sanitizeDbName(name) {
  const cleaned = String(name || 'qlda').replace(/[^a-zA-Z0-9_]/g, '');
  return cleaned || 'qlda';
}

async function initMySQL() {
  const host = process.env.DB_HOST || '127.0.0.1';
  const port = Number(process.env.DB_PORT || 3306);
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD ?? '';
  const database = sanitizeDbName(process.env.DB_NAME || 'qlda');

  const bootstrapConn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    connectTimeout: 1500
  });

  try {
    await bootstrapConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } finally {
    await bootstrapConn.end();
  }

  mysqlPool = mysql.createPool({
    host,
    port,
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: 10,
    connectTimeout: 1500
  });

  await mysqlPool.query(`
    CREATE TABLE IF NOT EXISTS qlda_kv_store (
      state_key VARCHAR(64) NOT NULL PRIMARY KEY,
      payload LONGTEXT NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  driver = 'mysql';
  dbMode = 'MySQL 8 Connected';
}

function initSQLite() {
  fs.mkdirSync(path.dirname(SQLITE_PATH), { recursive: true });
  sqliteDb = new DatabaseSync(SQLITE_PATH);
  sqliteDb.exec(`
    CREATE TABLE IF NOT EXISTS qlda_kv_store (
      state_key TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  driver = 'sqlite';
  dbMode = 'SQLite Local (Sẵn sàng MySQL qua .env)';
}

export async function initDatabase() {
  if (driver) return dbMode;

  const requestedDriver = String(process.env.DB_DRIVER || 'auto').toLowerCase();

  if (requestedDriver === 'sqlite') {
    initSQLite();
    await ensureSeeded();
    return dbMode;
  }

  if (requestedDriver === 'mysql' || requestedDriver === 'auto') {
    try {
      await initMySQL();
      await ensureSeeded();
      return dbMode;
    } catch (err) {
      if (requestedDriver === 'mysql') {
        throw new Error(`MySQL connection failed (DB_DRIVER=mysql): ${err.message}`);
      }
      initSQLite();
      await ensureSeeded();
      return dbMode;
    }
  }

  initSQLite();
  await ensureSeeded();
  return dbMode;
}

export function getDbMode() {
  return dbMode;
}

async function readRawPayload() {
  if (!driver) {
    await initDatabase();
  }

  if (driver === 'mysql') {
    const [rows] = await mysqlPool.query(
      'SELECT payload FROM qlda_kv_store WHERE state_key = ? LIMIT 1',
      [STATE_KEY]
    );
    return rows.length > 0 ? rows[0].payload : null;
  }

  const stmt = sqliteDb.prepare('SELECT payload FROM qlda_kv_store WHERE state_key = ? LIMIT 1');
  const row = stmt.get(STATE_KEY);
  return row ? row.payload : null;
}

export async function saveState(state) {
  if (!driver) {
    await initDatabase();
  }

  const normalized = {
    intakeRequests: Array.isArray(state?.intakeRequests) ? state.intakeRequests : [],
    projects: Array.isArray(state?.projects) ? state.projects : []
  };
  const payload = JSON.stringify(normalized);

  if (driver === 'mysql') {
    await mysqlPool.query(
      `INSERT INTO qlda_kv_store (state_key, payload)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE payload = VALUES(payload), updated_at = CURRENT_TIMESTAMP`,
      [STATE_KEY, payload]
    );
    return normalized;
  }

  const stmt = sqliteDb.prepare(
    `INSERT INTO qlda_kv_store (state_key, payload, updated_at)
     VALUES (?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(state_key) DO UPDATE SET
       payload = excluded.payload,
       updated_at = CURRENT_TIMESTAMP`
  );
  stmt.run(STATE_KEY, payload);
  return normalized;
}

async function ensureSeeded() {
  const existing = await readRawPayload();
  if (!existing) {
    await saveState(createSeedState());
  }
}

export async function loadState() {
  const raw = await readRawPayload();
  if (!raw) {
    const seeded = createSeedState();
    await saveState(seeded);
    return seeded;
  }

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.projects) || !Array.isArray(parsed.intakeRequests)) {
      throw new Error('Invalid state structure');
    }
    return parsed;
  } catch {
    const seeded = createSeedState();
    await saveState(seeded);
    return seeded;
  }
}

export async function resetState() {
  const seeded = createSeedState();
  await saveState(seeded);
  return seeded;
}

export async function closeDatabase() {
  if (mysqlPool) {
    await mysqlPool.end();
    mysqlPool = null;
  }
  if (sqliteDb) {
    sqliteDb.close();
    sqliteDb = null;
  }
  driver = null;
}
