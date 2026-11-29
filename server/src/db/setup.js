import pg from 'pg';
import { migrate } from './migrate.js';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const dbUrl = process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/timewise';

async function setup() {
  const url = new URL(dbUrl);
  const targetDb = url.pathname.slice(1);

  // Connect to postgres database to ensure targetDb exists
  url.pathname = '/postgres';
  const adminClient = new pg.Client({ connectionString: url.toString() });

  try {
    await adminClient.connect();
    const res = await adminClient.query('SELECT 1 FROM pg_database WHERE datname = $1', [targetDb]);
    if (res.rows.length === 0) {
      console.log(`Database "${targetDb}" does not exist. Creating it...`);
      await adminClient.query(`CREATE DATABASE "${targetDb}"`);
      console.log(`Database "${targetDb}" created.`);
    } else {
      console.log(`Database "${targetDb}" already exists.`);
    }
  } catch (err) {
    console.warn('Note on admin connection:', err.message);
  } finally {
    try { await adminClient.end(); } catch {}
  }

  // Run schema migration
  console.log('Running migrations on', targetDb, '...');
  await migrate();
  console.log('Migrations applied successfully!');
  process.exit(0);
}

setup().catch((err) => {
  console.error('Setup failed:', err);
  process.exit(1);
});
