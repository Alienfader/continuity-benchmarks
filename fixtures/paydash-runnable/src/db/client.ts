import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';

const connectionString =
  process.env.DATABASE_URL ?? 'postgres://localhost:5432/paydash';

// postgres.js connects lazily, on the first query.
const sql = postgres(connectionString, { max: 10 });
export const db = drizzle(sql);
