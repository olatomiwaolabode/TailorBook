import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL?.trim();

if (!databaseUrl) {
  throw new Error("Set DATABASE_URL to your Neon PostgreSQL connection string.");
}

const sql = neon(databaseUrl);

export const db = drizzle(sql, { schema });
