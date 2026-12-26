import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool = databaseUrl
  ? (globalForDb.__arenaNextJsPostgresqlPool ?? new Pool({ connectionString: databaseUrl }))
  : null;

if (process.env.NODE_ENV !== "production" && pool) {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

type Db = ReturnType<typeof drizzle>;
const missingDb = new Proxy({} as Db, {
  get() {
    throw new Error("DATABASE_URL is required");
  },
});

// Без DATABASE_URL модуль не падает при импорте (сборка, страницы): ошибка — только при попытке запроса,
// search.ts её ловит и работает в памяти.
export const db: Db = pool ? (drizzle(pool) as Db) : missingDb;
