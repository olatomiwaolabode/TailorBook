import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import env from "@next/env";
import { Pool } from "@neondatabase/serverless";

env.loadEnvConfig(process.cwd());

if (!process.env.DATABASE_URL) {
  throw new Error("Set DATABASE_URL before running Neon migrations.");
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const migrationsDirectory = join(process.cwd(), "neon", "migrations");
const client = await pool.connect();

try {
  await client.query(`
    create table if not exists public.schema_migrations (
      filename text primary key,
      checksum text not null,
      applied_at timestamptz not null default now()
    )
  `);
  await client.query("begin");
  await client.query("select pg_advisory_xact_lock(hashtext('tailorbook-neon-migrations'))");

  const existingTables = await client.query(`
    select table_name
    from information_schema.tables
    where table_schema = 'public'
      and table_type = 'BASE TABLE'
      and table_name <> 'schema_migrations'
  `);
  const migrationNames = (await readdir(migrationsDirectory))
    .filter((name) => name.endsWith(".sql"))
    .sort();
  if (!migrationNames.length) throw new Error("No Neon SQL migrations were found.");
  if (existingTables.rowCount && migrationNames.includes("0001_initial.sql")) {
    const alreadyApplied = await client.query(
      "select 1 from public.schema_migrations where filename = '0001_initial.sql'",
    );
    if (!alreadyApplied.rowCount) {
      throw new Error("Neon has existing public tables but no initial migration record; refusing to alter an unknown schema.");
    }
  }

  for (const filename of migrationNames) {
    const migration = await readFile(join(migrationsDirectory, filename), "utf8");
    const checksum = createHash("sha256").update(migration).digest("hex");
    const recorded = await client.query(
      "select checksum from public.schema_migrations where filename = $1",
      [filename],
    );
    if (recorded.rowCount) {
      if (recorded.rows[0].checksum !== checksum) {
        throw new Error(`Applied migration ${filename} has changed; create a new migration instead.`);
      }
      console.log(`Already applied: ${filename}`);
      continue;
    }

    await client.query(migration);
    await client.query(
      "insert into public.schema_migrations (filename, checksum) values ($1, $2)",
      [filename, checksum],
    );
    console.log(`Applied: ${filename}`);
  }

  await client.query("commit");
} catch (error) {
  await client.query("rollback").catch(() => {});
  console.error("Neon migration failed:", error instanceof Error ? error.message : "Unknown migration error");
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
