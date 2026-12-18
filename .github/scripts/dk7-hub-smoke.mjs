const base = (process.env.DK7_API_BASE || "https://dk7-hub-api.dropping-ai.workers.dev").replace(/\/$/, "");
const origin = "https://dilshanking7.github.io";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchWithRetry(url, options, label, attempts = 12) {
  let lastResponse;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    lastResponse = await fetch(url, options);
    if (lastResponse.status !== 404) return lastResponse;

    const body = await lastResponse.clone().text();
    let transientWorkersDevNotReady = false;
    try {
      const payload = JSON.parse(body);
      transientWorkersDevNotReady =
        payload.error_code === 1042 ||
        payload.error_name === "workers_dev_script_not_found";
    } catch {
      // A non-JSON 404 is not treated as a propagation delay.
    }

    if (!transientWorkersDevNotReady || attempt === attempts) {
      throw new Error(`${label}: HTTP ${lastResponse.status}: ${body.slice(0, 300)}`);
    }
    console.log(`WAIT ${label}: workers.dev route is still propagating (attempt ${attempt}/${attempts}); retrying in 5s`);
    await sleep(5000);
  }
  return lastResponse;
}

async function expect(label, response, expected) {
  if (response.status !== expected) {
    const body = await response.text();
    throw new Error(`${label}: expected HTTP ${expected}, received ${response.status}: ${body.slice(0, 300)}`);
  }
  console.log(`PASS ${label}: HTTP ${expected}`);
}

const healthResponse = await fetchWithRetry(
  `${base}/api/health`,
  { headers: { Origin: origin, Accept: "application/json" } },
  "health endpoint"
);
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
