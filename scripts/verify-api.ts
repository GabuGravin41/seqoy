/**
 * seqoy Live API & CLI End-to-End Verification Script
 *
 * Usage:
 *   npm run verify:api -- https://seqoy.vercel.app admin@seqoy.health YourAdminPassword
 *   npm run verify:api -- http://localhost:3000 admin@seqoy.health seqoy2026!
 */

const baseUrl = (process.argv[2] || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
const email = process.argv[3] || process.env.AUTH_ADMIN_EMAIL || "admin@seqoy.health";
const password = process.argv[4] || process.env.AUTH_ADMIN_PASSWORD || "seqoy2026!";

let passed = 0;
let failed = 0;

function check(ok: boolean, label: string, detail?: string) {
  if (ok) {
    console.log(`  ✅ PASS: ${label}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${label}${detail ? ` — ${detail}` : ""}`);
    failed++;
  }
}

async function run() {
  console.log(`\n🔌 Verifying seqoy Live API at ${baseUrl}\n`);

  // 1. Public Landing Page
  const homeRes = await fetch(`${baseUrl}/`);
  check(homeRes.status === 200, `GET / returns 200`, `got ${homeRes.status}`);

  // 2. Unauthenticated API guard
  const unauthRes = await fetch(`${baseUrl}/api/patients`);
  check(unauthRes.status === 401, `GET /api/patients without session returns 401`, `got ${unauthRes.status}`);

  // 3. Manual Login
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const setCookie = loginRes.headers.get("set-cookie") || "";
  const cookiePair = setCookie.split(";")[0];
  check(loginRes.status === 200 && cookiePair.startsWith("seqoy_session="), `POST /api/auth/login issues signed cookie`, `status ${loginRes.status}`);

  if (!cookiePair.startsWith("seqoy_session=")) {
    console.error("\nCannot continue authenticated API checks without a valid session cookie.");
    process.exit(1);
  }

  const headers = { Cookie: cookiePair, "Content-Type": "application/json" };

  // 4. Profile (/api/me)
  const meRes = await fetch(`${baseUrl}/api/me`, { headers });
  const meJson = await meRes.json().catch(() => ({}));
  check(meRes.status === 200 && Boolean(meJson.profile?.email), `GET /api/me returns signed-in profile`, `status ${meRes.status}`);

  // 5. Hospital Capacity
  const capRes = await fetch(`${baseUrl}/api/hospitals/capacity`, { headers });
  const capJson = await capRes.json().catch(() => ({}));
  check(capRes.status === 200 && Array.isArray(capJson.capacities) && capJson.capacities.length > 0, `GET /api/hospitals/capacity returns seeded facilities (${capJson.capacities?.length ?? 0})`, `status ${capRes.status}`);

  // 6. Patients
  const patRes = await fetch(`${baseUrl}/api/patients`, { headers });
  const patJson = await patRes.json().catch(() => ({}));
  check(patRes.status === 200 && Array.isArray(patJson.patients), `GET /api/patients returns patients (${patJson.patients?.length ?? 0})`, `status ${patRes.status}`);

  // 7. Referrals
  const refRes = await fetch(`${baseUrl}/api/referrals`, { headers });
  const refJson = await refRes.json().catch(() => ({}));
  check(refRes.status === 200 && Array.isArray(refJson.referrals), `GET /api/referrals returns referrals (${refJson.referrals?.length ?? 0})`, `status ${refRes.status}`);

  // 8. HL7 FHIR R4 Bundle
  const fhirRes = await fetch(`${baseUrl}/api/interoperability/fhir`, { headers });
  const fhirJson = await fhirRes.json().catch(() => ({}));
  check(fhirRes.status === 200 && fhirJson.resourceType === "Bundle", `GET /api/interoperability/fhir returns valid HL7 FHIR R4 Bundle`, `status ${fhirRes.status} ${fhirJson.error || ""}`);

  // 9. MPDSR Surveillance
  const mpdsrRes = await fetch(`${baseUrl}/api/analytics/mpdsr`, { headers });
  check(mpdsrRes.status === 200, `GET /api/analytics/mpdsr returns county audit analytics`, `status ${mpdsrRes.status}`);

  // 10. Admin Staff List
  const usersRes = await fetch(`${baseUrl}/api/admin/users`, { headers });
  check(usersRes.status === 200, `GET /api/admin/users returns staff directory`, `status ${usersRes.status}`);

  console.log(`\n========================================`);
  console.log(`✨ LIVE API CHECKS: ${passed} Passed, ${failed} Failed`);
  console.log(`========================================\n`);

  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
