import { Pool, type QueryResult, type QueryResultRow } from "pg";

declare global {
  var __pdrPgPool: Pool | undefined;
}

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to connect to AWS RDS PostgreSQL.");
  }

  return new Pool({
    connectionString,
    ssl: connectionString.includes("localhost") || connectionString.includes("127.0.0.1")
      ? false
      : { rejectUnauthorized: false },
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });
}

export function getDbPool(): Pool {
  if (!globalThis.__pdrPgPool) {
    globalThis.__pdrPgPool = createPool();
  }
  return globalThis.__pdrPgPool;
}

export async function dbQuery<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<QueryResult<T>> {
  return getDbPool().query<T>(text, params);
}
