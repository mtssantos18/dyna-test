import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { Pool } from 'pg';

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('Configure DATABASE_URL (ou DIRECT_URL) no ambiente antes de rodar as migrations.');
}

const pool = new Pool({
  connectionString,
  ssl: connectionString.includes('neon.tech') ? { rejectUnauthorized: false } : undefined,
});

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const version = '001_create_products';
    const alreadyApplied = await client.query(
      'SELECT 1 FROM schema_migrations WHERE version = $1',
      [version],
    );

    if (alreadyApplied.rowCount === 0) {
      const sql = await readFile(new URL('../migrations/001_create_products.sql', import.meta.url), 'utf8');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [version]);
      console.log(`Migration ${version} aplicada.`);
    } else {
      console.log(`Migration ${version} já estava aplicada.`);
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((error: unknown) => {
  console.error('Falha ao aplicar migrations. Verifique a conexão e as credenciais do PostgreSQL.');
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
