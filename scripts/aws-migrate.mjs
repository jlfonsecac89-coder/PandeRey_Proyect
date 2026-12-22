import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const { Pool } = pg;

const SKIP_FILES = new Set([
  "20260805000100_storage_product_images.sql",
  "20260807000100_storage_banners.sql",
]);

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("ERROR: DATABASE_URL environment variable is required.");
    process.exit(1);
  }

  const targetUrl = new URL(databaseUrl);
  const targetDb = targetUrl.pathname.replace(/^\//, "") || "postgres";

  if (targetDb !== "postgres") {
    const adminUrl = new URL(databaseUrl);
    adminUrl.pathname = "/postgres";
    const adminPool = new Pool({
      connectionString: adminUrl.toString(),
      ssl: databaseUrl.includes("localhost") ? false : { rejectUnauthorized: false },
    });
    try {
      const { rows } = await adminPool.query("SELECT 1 FROM pg_database WHERE datname = $1", [targetDb]);
      if (rows.length === 0) {
        console.log(`0. Creating database "${targetDb}"...`);
        await adminPool.query(`CREATE DATABASE "${targetDb.replace(/"/g, "")}"`);
      }
    } finally {
      await adminPool.end();
    }
  }

  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: databaseUrl.includes("localhost") ? false : { rejectUnauthorized: false },
  });

  try {
    console.log("1. Bootstrapping auth schema and migration table...");
    await pool.query(`
      CREATE EXTENSION IF NOT EXISTS pgcrypto;
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role NOLOGIN; END IF;
      END $$;
      CREATE SCHEMA IF NOT EXISTS auth;
      CREATE TABLE IF NOT EXISTS auth.users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        email text UNIQUE,
        encrypted_password text,
        raw_user_meta_data jsonb NOT NULL DEFAULT '{}'::jsonb,
        email_confirmed_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid
      LANGUAGE sql STABLE AS $$
        SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid;
      $$;
      CREATE TABLE IF NOT EXISTS public._aws_migrations (
        filename text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      );
    `);

    const { rows: appliedRows } = await pool.query("SELECT filename FROM public._aws_migrations");
    const applied = new Set(appliedRows.map((r) => r.filename));

    const migrationsDir = path.resolve(process.cwd(), "supabase", "migrations");
    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith(".sql") && !SKIP_FILES.has(f))
      .sort();

    console.log(`2. Found ${files.length} SQL migrations (${applied.size} already applied).`);

    for (const file of files) {
      if (applied.has(file)) continue;
      const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
      console.log(`   -> Applying ${file}...`);
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query("INSERT INTO public._aws_migrations (filename) VALUES ($1)", [file]);
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK");
        console.error(`FAILED on ${file}:`, err.message);
        throw err;
      } finally {
        client.release();
      }
    }

    console.log("All AWS RDS PostgreSQL migrations applied cleanly.");
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
