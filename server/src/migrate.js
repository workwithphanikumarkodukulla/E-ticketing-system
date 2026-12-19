import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';
import { normalizeDatabaseUrl } from './database-url.js';

dotenv.config({ path: fileURLToPath(new URL('../../.env.local', import.meta.url)) });
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL_UNPOOLED or DATABASE_URL must be configured.');
const { Client } = pg;
const client = new Client({ connectionString: normalizeDatabaseUrl(connectionString), connectionTimeoutMillis: 10000 });

try {
  await client.connect();
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  const migrationDirectory = new URL('../migrations/', import.meta.url);
  const migrations = (await readdir(migrationDirectory))
    .filter((name) => /^\d+_.+\.sql$/.test(name))
    .sort();

  for (const migration of migrations) {
    const existing = await client.query('SELECT 1 FROM schema_migrations WHERE name = $1', [migration]);
    if (existing.rowCount) {
      console.log(`Migration already applied: ${migration}`);
      continue;
    }

    const sql = await readFile(new URL(migration, migrationDirectory), 'utf8');
    await client.query('BEGIN');
    try {
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [migration]);
      await client.query('COMMIT');
      console.log(`Applied migration: ${migration}`);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  }
} finally {
  await client.end();
}
