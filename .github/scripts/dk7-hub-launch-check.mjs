const origin = "https://dilshanking7.github.io";
const pages = [
  ["/hub/", "DK7 Hub"],
  ["/hub/converter/", "Android"],
  ["/hub/login/", "Sign in"],
  ["/hub/community/", "Developer community"],
  ["/hub/blog/", "Creator Blogs"],
  ["/hub/privacy/", "Privacy"],
  ["/hub/terms/", "Terms of use"]
];
async function check(path, expected) {
  let last;
  for (let attempt = 1; attempt <= 12; attempt++) {
    try {
      const response = await fetch(origin + path, { redirect: "follow", headers: { "user-agent": "DK7-Hub-Launch-Check/1.0" } });
      const body = await response.text();
      if (response.status === 200 && body.toLowerCase().includes(expected.toLowerCase())) {
        console.log("PASS Pages " + path + " HTTP 200");
        return;
      }
      last = new Error(path + " returned HTTP " + response.status + " or expected content was missing");
    } catch (error) { last = error; }
    await new Promise(resolve => setTimeout(resolve, 5000));
  }
  throw last || new Error("Pages check failed: " + path);
}
for (const [path, expected] of pages) await check(path, expected);
const api = "https://dk7-hub-api.dropping-ai.workers.dev";
const health = await fetch(api + "/api/health");
if (!health.ok) throw new Error("Worker health endpoint returned HTTP " + health.status);
const healthData = await health.json();
if (!healthData.ok) throw new Error("Worker health payload is not ok");
console.log("PASS Worker health endpoint");
const config = await fetch(api + "/api/config");
if (!config.ok) throw new Error("Public auth configuration endpoint failed");
const configData = await config.json();
if (typeof configData.google_ready !== "boolean" || typeof configData.email_ready !== "boolean") throw new Error("Auth config response shape is invalid");
console.log("PASS Public auth configuration");
