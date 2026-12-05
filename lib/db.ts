/**
 * Members database (Neon Postgres). DATABASE_URL comes from the Vercel ↔ Neon integration.
 * Schema: db/schema.sql.
 */
import { Pool } from '@neondatabase/serverless';

/** A fresh pool per request: Neon's serverless driver must not share sockets across requests. */
export function dbPool(): Pool {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set (connect the Neon database to this Vercel project)');
  return new Pool({ connectionString: url });
}

/** Run one query and close the pool. */
export async function query<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const pool = dbPool();
  try {
    const res = await pool.query(text, params);
    return res.rows as T[];
  } finally {
    await pool.end();
  }
}
