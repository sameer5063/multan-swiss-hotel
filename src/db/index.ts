import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

function poolConfig(url: string) {
  const u = new URL(url);
  const isLocal = ["localhost", "127.0.0.1", "::1"].includes(u.hostname);
  // `sslmode=` in the URL would override the ssl option below, so drop it.
  u.searchParams.delete("sslmode");
  return {
    connectionString: u.toString(),
    // Each serverless instance has its own pool — keep it tiny so many instances
    // don't exhaust Supabase's connection limit.
    max: Number(process.env.DATABASE_POOL_MAX ?? 3),
    idleTimeoutMillis: 10_000,
    // Supabase signs its database certificate with its own CA, which Node does not
    // trust by default. The connection is still encrypted; only the CA check is relaxed.
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
  };
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool = globalForDb.__arenaNextJsPostgresqlPool ?? new Pool(poolConfig(databaseUrl));

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);
