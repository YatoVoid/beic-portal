import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

const client = postgres(process.env.DATABASE_URL, { max: 1, connect_timeout: 10, onnotice: () => {} });
const migrationsFolder = path.join(path.dirname(fileURLToPath(import.meta.url)), "migrations");

try {
  await migrate(drizzle(client), { migrationsFolder });
  console.log("migrations up to date");
} catch (err) {
  console.error("migration failed:", err);
  process.exitCode = 1;
} finally {
  await client.end({ timeout: 5 });
}
