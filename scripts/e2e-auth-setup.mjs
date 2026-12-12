/** Local-only helper for the @auth BDD scenario (docs/TESTING.md).
 *  Usage:  node scripts/e2e-auth-setup.mjs create   -> writes /tmp/e2e-session.json (token + userId)
 *          node scripts/e2e-auth-setup.mjs cleanup  -> deletes that user + progress row
 *  Then:   E2E_SESSION_TOKEN=$(node -pe "JSON.parse(require('fs').readFileSync('/tmp/e2e-session.json','utf8')).token") \
 *          E2E_TEST_USER_ID=$(node -pe "JSON.parse(require('fs').readFileSync('/tmp/e2e-session.json','utf8')).userId") \
 *          npx playwright test --project=bdd -g "Signed-in learner"
 *  Never commit /tmp/e2e-session.json or paste the token anywhere. */
import "dotenv/config";
import { writeFileSync, readFileSync, unlinkSync } from "node:fs";

const API = "https://api.clerk.com/v1";
const headers = { Authorization: `Bearer ${process.env.CLERK_SECRET_KEY}`, "Content-Type": "application/json" };
const FILE = "/tmp/e2e-session.json";

async function create() {
  const email = `e2e-${Date.now()}@example.com`;
  const res = await fetch(`${API}/users`, { method: "POST", headers, body: JSON.stringify({ email_address: [email], password: "E2ePassw0rd!23", first_name: "E2E" }) });
  const user = await res.json();
  if (!res.ok) throw new Error(`create user failed ${res.status}: ${JSON.stringify(user).slice(0, 200)}`);
  const sessRes = await fetch(`${API}/sessions`, { method: "POST", headers, body: JSON.stringify({ user_id: user.id }) });
  const session = await sessRes.json();
  if (!sessRes.ok) throw new Error(`create session failed ${sessRes.status}`);
  const tokRes = await fetch(`${API}/sessions/${session.id}/tokens`, { method: "POST", headers, body: "{}" });
  const tokenBody = await tokRes.json();
  if (!tokRes.ok || !tokenBody.jwt) throw new Error(`mint token failed ${tokRes.status}`);
  writeFileSync(FILE, JSON.stringify({ token: tokenBody.jwt, userId: user.id, email }), { mode: 0o600 });
  console.log("created test user + session -> /tmp/e2e-session.json (userId:", user.id + ")");
}

async function cleanup() {
  const { userId } = JSON.parse(readFileSync(FILE, "utf8"));
  const pg = (await import("pg")).default;
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
  await client.connect();
  for (const tbl of ["challenge_progress", "srs_progress", "user_progress"]) {
    await client.query(`delete from ${tbl} where user_id = $1`, [userId]).catch(() => undefined);
  }
  await client.end();
  await fetch(`${API}/users/${userId}`, { method: "DELETE", headers });
  unlinkSync(FILE);
  console.log("cleaned up test user", userId);
}

if (process.argv[2] === "cleanup") await cleanup(); else await create();
