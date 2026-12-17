const base = (process.env.DK7_API_BASE || "https://dk7-hub-api.dropping-ai.workers.dev").replace(/\/$/, "");
const origin = "https://dilshanking7.github.io";

async function expect(label, response, expected) {
  if (response.status !== expected) {
    const body = await response.text();
    throw new Error(`${label}: expected HTTP ${expected}, received ${response.status}: ${body.slice(0, 300)}`);
  }
  console.log(`PASS ${label}: HTTP ${expected}`);
}

const healthResponse = await fetch(`${base}/api/health`, { headers: { Origin: origin, Accept: "application/json" } });
await expect("health endpoint", healthResponse, 200);
const health = await healthResponse.json();
if (!health.ok || !health.database_connected) {
  throw new Error("Health endpoint did not confirm a connected D1 database.");
}
console.log("PASS D1 database connection");

const profileResponse = await fetch(`${base}/api/profile`, { headers: { Origin: origin, Accept: "application/json" } });
await expect("public profile endpoint", profileResponse, 200);
const profile = await profileResponse.json();
if (profile.handle !== "dilshanking7") throw new Error("Unexpected public profile payload.");
console.log("PASS public profile payload");

const blockedOrigin = await fetch(`${base}/api/health`, { headers: { Origin: "https://untrusted.example" } });
await expect("untrusted browser origin", blockedOrigin, 403);

const blockedMethod = await fetch(`${base}/api/projects`, { method: "POST", headers: { Origin: origin } });
await expect("write method remains disabled", blockedMethod, 405);

const preflight = await fetch(`${base}/api/health`, {
  method: "OPTIONS",
  headers: { Origin: origin, "Access-Control-Request-Method": "GET" }
});
await expect("CORS preflight", preflight, 200);
if (preflight.headers.get("access-control-allow-origin") !== origin) {
  throw new Error("CORS preflight did not return the portfolio origin.");
}
console.log("PASS CORS allowlist");

if (healthResponse.headers.get("x-content-type-options") !== "nosniff") {
  throw new Error("Missing X-Content-Type-Options security header.");
}
console.log("PASS security response headers");
console.log("DK7 Hub API smoke test completed successfully.");
