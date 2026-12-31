/**
 * sync-indexes.mjs
 * Non-destructive, idempotent index sync that runs during Vercel builds using
 * Vercel's encrypted Postgres env vars (no credential export required).
 *
 * Runs ONLY when VERCEL=1 (or --force is passed) and a Postgres URL is set.
 */

import pg from "pg";

const isVercel = process.env.VERCEL === "1" || process.env.VERCEL === "true";
const isForced = process.argv.includes("--force");

const connectionString =
  process.env.DATABASE_URL ||
  process.env.STORAGE_DATABASE_URL ||
  process.env.STORAGE_POSTGRES_URL ||
  process.env.POSTGRES_URL ||
  "";

if (!isVercel && !isForced) {
  console.log("[db-sync] Skipping outside Vercel build (pass --force to run manually).");
  process.exit(0);
}

if (!connectionString) {
  console.log("[db-sync] No Postgres connection URL found in environment; skipping.");
  process.exit(0);
}

const isLocalDb =
  connectionString.includes("localhost") || connectionString.includes("127.0.0.1");

const INDEX_STATEMENTS = [
  ["facilities", "CREATE INDEX IF NOT EXISTS facilities_county_tier_idx ON facilities (county, tier)"],
  ["patients", "CREATE INDEX IF NOT EXISTS patients_primary_facility_idx ON patients (primary_facility_id)"],
  ["patients", "CREATE INDEX IF NOT EXISTS patients_risk_level_idx ON patients (current_risk_level)"],
  ["patients", "CREATE INDEX IF NOT EXISTS patients_phone_idx ON patients (phone_number)"],
  ["health_checkins", "CREATE INDEX IF NOT EXISTS health_checkins_patient_created_idx ON health_checkins (patient_id, created_at)"],
  ["health_checkins", "CREATE INDEX IF NOT EXISTS health_checkins_risk_level_idx ON health_checkins (risk_level)"],
  ["facility_referrals", "CREATE INDEX IF NOT EXISTS referrals_patient_idx ON facility_referrals (patient_id)"],
  ["facility_referrals", "CREATE INDEX IF NOT EXISTS referrals_receiving_status_idx ON facility_referrals (receiving_facility_id, status)"],
  ["facility_referrals", "CREATE INDEX IF NOT EXISTS referrals_referring_idx ON facility_referrals (referring_facility_id)"],
  ["mpdsr_audit_logs", "CREATE INDEX IF NOT EXISTS mpdsr_county_idx ON mpdsr_audit_logs (county)"],
  ["mpdsr_audit_logs", "CREATE INDEX IF NOT EXISTS mpdsr_patient_idx ON mpdsr_audit_logs (patient_id)"],
  ["user_profiles", "CREATE INDEX IF NOT EXISTS user_profiles_email_idx ON user_profiles (email)"],
  ["user_profiles", "CREATE INDEX IF NOT EXISTS user_profiles_facility_idx ON user_profiles (facility_id)"],
  ["audit_logs", "CREATE INDEX IF NOT EXISTS audit_logs_actor_created_idx ON audit_logs (actor_user_id, created_at)"],
  ["audit_logs", "CREATE INDEX IF NOT EXISTS audit_logs_entity_idx ON audit_logs (entity_type, entity_id)"],
];

async function main() {
  const client = new pg.Client({
    connectionString,
    ssl: isLocalDb ? undefined : { rejectUnauthorized: false },
  });
  await client.connect();
  let created = 0;
  let skipped = 0;
  try {
    for (const [table, sql] of INDEX_STATEMENTS) {
      const check = await client.query("SELECT to_regclass($1) AS tbl", [`public.${table}`]);
      if (!check.rows[0]?.tbl) {
        skipped++;
        continue;
      }
      await client.query(sql);
      created++;
    }
    console.log(`[db-sync] Ensured ${created} Seqoy Postgres indexes (${skipped} skipped).`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("[db-sync] Seqoy index sync failed:", err?.message || err);
  process.exit(1);
});
