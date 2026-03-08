/**
 * global-setup.ts — runs once before all test files
 *
 * Creates the test database (aramis_test_db) if it doesn't exist,
 * then pushes the Drizzle schema so tables are ready.
 */
import { execSync } from "node:child_process";
import { Client } from "pg";

export async function setup() {
  const host = process.env.POSTGRES_HOST || "localhost";
  const port = parseInt(process.env.POSTGRES_PORT || "5432");
  const user = process.env.POSTGRES_USER || "aramis_user";
  const password = process.env.POSTGRES_PASSWORD || "aramis_password_2026";
  const testDb = "aramis_test_db";

  // Connect to the default "postgres" maintenance DB to create the test DB
  const client = new Client({ host, port, user, password, database: "postgres" });
  await client.connect();

  const { rows } = await client.query(
    "SELECT 1 FROM pg_database WHERE datname = $1",
    [testDb],
  );

  if (rows.length === 0) {
    await client.query(`CREATE DATABASE ${testDb}`);
    console.log(`[test] Created database: ${testDb}`);
  }

  await client.end();

  // Push the Drizzle schema into the test DB
  execSync("npx drizzle-kit push --config=drizzle.test.config.ts", {
    cwd: process.cwd(),
    stdio: "pipe",
  });

  console.log("[test] Schema pushed to aramis_test_db");
}
