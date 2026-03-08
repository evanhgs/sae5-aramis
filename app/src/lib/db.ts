import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../db/schema";

const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL, ssl: true })
  : new Pool({
      host: process.env.POSTGRES_HOST || "localhost",
      port: parseInt(process.env.POSTGRES_PORT || "5432"),
      user: process.env.POSTGRES_USER || "aramis_user",
      password: process.env.POSTGRES_PASSWORD || "aramis_password_2026",
      database: process.env.POSTGRES_DB || "aramis_db",
    });

export const db = drizzle(pool, { schema });
