import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { sql as drizzleSql } from "drizzle-orm";
import * as schema from "./schema";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

async function seed() {
  const connectionString =
    process.env.DATABASE_URL ||
    process.env.STORAGE_DATABASE_URL ||
    process.env.STORAGE_POSTGRES_URL;

  if (!connectionString) {
    console.log("ℹ️ No DATABASE_URL provided. Skipping live DB seed (in-memory mock is active).");
    return;
  }

  console.log("🌱 Seeding Neon Database with Kenyan facilities, capacities, patients & referrals...");
  const sql = neon(connectionString);
  const db = drizzle(sql, { schema });

  // 1. Insert Facilities (Level 3 clinic + County/National + CHAK Mission Hospital)
  console.log("Inserting facilities...");
  await db
    .insert(schema.facilities)
    .values([
      {
        id: 1,
        name: "Kangemi Health Centre",
        tier: "LEVEL_3_CLINIC",
        county: "Nairobi",
        subCounty: "Westlands",
        latitude: -1.2618,
        longitude: 36.7513,
        emergencyPhone: "+254711000101",
        isReferralCenter: false,
      },
      {
        id: 2,
        name: "Pumwani Maternity Hospital",
        tier: "LEVEL_5_COUNTY",
        county: "Nairobi",
        subCounty: "Kamukunji",
        latitude: -1.2789,
        longitude: 36.8488,
        emergencyPhone: "+254711000202",
        isReferralCenter: true,
      },
      {
        id: 3,
        name: "Kenyatta National Hospital (KNH)",
        tier: "LEVEL_6_NATIONAL",
        county: "Nairobi",
        subCounty: "Kibra",
        latitude: -1.3015,
        longitude: 36.8073,
        emergencyPhone: "+254711000303",
        isReferralCenter: true,
      },
      {
        id: 4,
        name: "Kiambu County Referral Hospital",
        tier: "LEVEL_5_COUNTY",
        county: "Kiambu",
        subCounty: "Kiambu Town",
        latitude: -1.1714,
        longitude: 36.8356,
        emergencyPhone: "+254711000404",
        isReferralCenter: true,
      },
      {
        id: 5,
        name: "AIC Kijabe Hospital (CHAK Mission)",
        tier: "LEVEL_5_COUNTY",
        county: "Kiambu",
        subCounty: "Lari",
        latitude: -0.9415,
        longitude: 36.5973,
        emergencyPhone: "+254711000505",
        isReferralCenter: true,
      },
    ])
    .onConflictDoNothing();

  // 2. Insert Hospital Capacities
  console.log("Inserting hospital capacities...");
  await db
    .insert(schema.hospitalCapacities)
    .values([
      {
        facilityId: 2,
        icuBedsTotal: 8,
        icuBedsAvailable: 3,
        hduBedsTotal: 12,
        hduBedsAvailable: 5,
        maternityBedsAvailable: 24,
        operatingTheatresTotal: 4,
        operatingTheatresAvailable: 2,
        theatreReadinessStatus: "READY",
        bloodStockA_Pos: 6,
        bloodStockA_Neg: 2,
        bloodStockB_Pos: 8,
        bloodStockB_Neg: 1,
        bloodStockAb_Pos: 3,
        bloodStockAb_Neg: 1,
        bloodStockO_Pos: 14,
        bloodStockO_Neg: 4,
        unreservedEmergencyONeg: 3,
        obstetricianOnDuty: true,
        anesthesiologistOnDuty: true,
        neonatologistOnDuty: true,
        dutyStationWhatsappPhone: "+254711000202",
      },
      {
        facilityId: 3,
        icuBedsTotal: 30,
        icuBedsAvailable: 0,
        hduBedsTotal: 25,
        hduBedsAvailable: 1,
        maternityBedsAvailable: 3,
        operatingTheatresTotal: 8,
        operatingTheatresAvailable: 0,
        theatreReadinessStatus: "SURGERY_IN_PROGRESS",
        bloodStockA_Pos: 2,
        bloodStockA_Neg: 0,
        bloodStockB_Pos: 3,
        bloodStockB_Neg: 0,
        bloodStockAb_Pos: 1,
        bloodStockAb_Neg: 0,
        bloodStockO_Pos: 5,
        bloodStockO_Neg: 0,
        unreservedEmergencyONeg: 0,
        isApexReferralCenter: true,
        hemodialysisAvailable: true,
        bloodIrradiationAvailable: true,
        obstetricianOnDuty: true,
        anesthesiologistOnDuty: true,
        neonatologistOnDuty: true,
        dutyStationWhatsappPhone: "+254711000303",
      },
      {
        facilityId: 4,
        icuBedsTotal: 6,
        icuBedsAvailable: 4,
        hduBedsTotal: 8,
        hduBedsAvailable: 4,
        maternityBedsAvailable: 18,
        operatingTheatresTotal: 3,
        operatingTheatresAvailable: 2,
        theatreReadinessStatus: "READY",
        bloodStockA_Pos: 8,
        bloodStockA_Neg: 3,
        bloodStockB_Pos: 6,
        bloodStockB_Neg: 2,
        bloodStockAb_Pos: 4,
        bloodStockAb_Neg: 2,
        bloodStockO_Pos: 16,
        bloodStockO_Neg: 5,
        unreservedEmergencyONeg: 4,
        obstetricianOnDuty: true,
        anesthesiologistOnDuty: true,
        neonatologistOnDuty: true,
        dutyStationWhatsappPhone: "+254711000404",
      },
      {
        facilityId: 5,
        icuBedsTotal: 10,
        icuBedsAvailable: 5,
        hduBedsTotal: 12,
        hduBedsAvailable: 7,
        maternityBedsAvailable: 22,
        operatingTheatresTotal: 4,
        operatingTheatresAvailable: 3,
        theatreReadinessStatus: "READY",
        bloodStockA_Pos: 9,
        bloodStockA_Neg: 3,
        bloodStockB_Pos: 7,
        bloodStockB_Neg: 2,
        bloodStockAb_Pos: 4,
        bloodStockAb_Neg: 2,
        bloodStockO_Pos: 18,
        bloodStockO_Neg: 6,
        unreservedEmergencyONeg: 5,
        obstetricianOnDuty: true,
        anesthesiologistOnDuty: true,
        neonatologistOnDuty: true,
        dutyStationWhatsappPhone: "+254711000505",
      },
    ])
    .onConflictDoNothing();

  // 3. Insert Initial Sample Expectant Mothers (ODPC consent granted)
  console.log("Inserting sample patients...");
  await db
    .insert(schema.patients)
    .values([
      {
        id: 1,
        fullName: "Wanjiku Muthoni",
        phoneNumber: "+254712345678",
        age: 28,
        gravida: 2,
        parity: 1,
        gestationalWeeks: 34,
        estimatedDeliveryDate: "2027-01-18",
        bloodType: "O-",
        preferredLanguage: "SWAHILI",
        primaryFacilityId: 1,
        currentRiskLevel: "CRITICAL_EMERGENCY",
        contactChannel: "SMS",
        consentStatus: "GRANTED",
        consentChannel: "VERBAL_CLINIC",
        consentVersion: "ODPC-2026-v1",
        lastCheckinAt: new Date(),
      },
      {
        id: 2,
        fullName: "Amina Hassan",
        phoneNumber: "+254722110044",
        age: 24,
        gravida: 1,
        parity: 0,
        gestationalWeeks: 31,
        estimatedDeliveryDate: "2027-02-08",
        bloodType: "A+",
        preferredLanguage: "SWAHILI",
        primaryFacilityId: 1,
        currentRiskLevel: "ELEVATED_RISK",
        contactChannel: "SMS",
        consentStatus: "GRANTED",
        consentChannel: "WRITTEN_ANC",
        consentVersion: "ODPC-2026-v1",
        lastCheckinAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      },
      {
        id: 3,
        fullName: "Beatrice Atieno",
        phoneNumber: "+254733998811",
        age: 30,
        gravida: 3,
        parity: 2,
        gestationalWeeks: 26,
        estimatedDeliveryDate: "2027-03-14",
        bloodType: "B+",
        preferredLanguage: "ENGLISH",
        primaryFacilityId: 1,
        currentRiskLevel: "NORMAL",
        contactChannel: "SMS",
        consentStatus: "GRANTED",
        consentChannel: "VERBAL_CLINIC",
        consentVersion: "ODPC-2026-v1",
        lastCheckinAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      },
    ])
    .onConflictDoNothing();

  // 4. Insert Initial Verified Referral (so /api/interoperability/fhir & /referrals work out of the box)
  console.log("Inserting sample referral...");
  await db
    .insert(schema.facilityReferrals)
    .values([
      {
        id: 1,
        referralCode: "SEQ-REF-2026-001",
        patientId: 1,
        referringFacilityId: 1,
        receivingFacilityId: 2,
        clinicalIndication: "SEVERE_PREECLAMPSIA",
        urgencyLevel: "CRITICAL_STAT",
        acuityTier: "EMERGENCY",
        icuBedReserved: true,
        theatreReserved: true,
        bloodUnitsReserved: 2,
        bloodTypeReserved: "O-",
        unreservedBloodReserved: 2,
        status: "ACCEPTED",
        preArrivalHandoverNote: "BP 168/112, severe frontal headache, blurred vision. MgSO4 4g IV loading dose given at Kangemi HC.",
      },
    ])
    .onConflictDoNothing();

  // 5. Insert Initial MPDSR Audit Log
  await db
    .insert(schema.mpdsrAuditLogs)
    .values([
      {
        id: 1,
        referralId: 1,
        patientId: 1,
        county: "Nairobi",
        delay1DurationMinutes: 25,
        delay3DurationMinutes: 12,
        delay1Factor: "Caught early via SMS check-in + midwife follow-up call",
        delay3Factor: "Diverted from KNH (0 ICU) to Pumwani Maternity (3 ICU + O- confirmed)",
        wasPreventableDelayIdentified: true,
        clinicalOutcome: "SAVED_STABLE",
        executiveAuditSummary: "Blind referral to KNH avoided; mother stabilized at Pumwani Maternity within 12 minutes of arrival.",
      },
    ])
    .onConflictDoNothing();

  // 6. Sync PostgreSQL serial sequences so subsequent POST inserts never hit duplicate-key errors
  console.log("Syncing PostgreSQL primary-key sequences...");
  const tables = [
    "facilities",
    "hospital_capacities",
    "patients",
    "facility_referrals",
    "mpdsr_audit_logs",
  ];
  for (const table of tables) {
    await db.execute(
      drizzleSql.raw(
        `SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE((SELECT MAX(id) FROM ${table}), 1), true)`
      )
    );
  }

  console.log("✅ Neon Database seeded and sequences synced successfully!");
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
