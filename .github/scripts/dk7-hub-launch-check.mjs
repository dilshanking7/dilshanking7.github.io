const origin = "https://dilshanking7.github.io";
const pages = [
  ["/hub/", "DK7 Hub"],
  ["/hub/converter/", "Website to Android App Builder"],
  ["/hub/store/", "DK7 Hub Store"],
  ["/hub/developer-signin/", "Developer sign in"],
  ["/hub/games/", "Free Online Browser Games"],
  ["/hub/llms.txt", "DK7 Hub"],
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
async function checkIndexingRules(path, expected) {
  const response = await fetch(origin + path, { headers: { "user-agent": "DK7-Hub-Launch-Check/1.0" } });
  const body = await response.text();
  if (response.status !== 200) throw new Error(path + " SEO check returned HTTP " + response.status);
  if (!body.toLowerCase().includes(expected.toLowerCase())) throw new Error(path + " is missing expected SEO content: " + expected);
  if (!body.includes('name="description"')) throw new Error(path + " is missing a meta description");
  if (!body.includes('rel="canonical"')) throw new Error(path + " is missing a canonical URL");
  console.log("PASS SEO metadata " + path);
}
for (const [path, title] of [
  ["/hub/", "DK7 Hub"],
  ["/hub/store/", "DK7 Hub Store"],
  ["/hub/games/", "Free Online Browser Games"],
  ["/hub/community/", "Developer Feed & Community"],
  ["/hub/converter/", "Website to Android App Builder"],
  ["/hub/developer-signin/", "Developer Sign In"]
]) await checkIndexingRules(path, title);
for (const path of ["/hub/login/", "/hub/dashboard/", "/hub/dashboard/moderation/"]) {
  const response = await fetch(origin + path);
  const body = await response.text();
  if (response.status !== 200 || !body.includes('name="robots" content="noindex')) throw new Error("Private route must be noindex: " + path);
  console.log("PASS private route noindex " + path);
}
const sitemapResponse = await fetch(origin + "/sitemap.xml");
const sitemap = await sitemapResponse.text();
if (!sitemapResponse.ok) throw new Error("Sitemap returned HTTP " + sitemapResponse.status);
for (const path of ["/hub/store/","/hub/developer-signin/","/hub/games/","/hub/converter/","/hub/community/"]) {
  if (!sitemap.includes(origin + path)) throw new Error("Sitemap is missing " + path);
}
if (sitemap.includes(origin + "/hub/login/") || sitemap.includes(origin + "/hub/dashboard/")) throw new Error("Private routes must not be in the sitemap");
console.log("PASS sitemap public routes and private-route exclusions");
let aiProfileReady = false;
for (let attempt = 1; attempt <= 12; attempt++) {
  try {
    const profileResponse = await fetch(origin + "/ai-profile.json", { headers: { "cache-control": "no-cache" } });
    if (profileResponse.ok) {
      const aiProfile = await profileResponse.json();
      aiProfileReady = Array.isArray(aiProfile["@graph"]) && aiProfile["@graph"].some(x => x.name === "DK7 Hub");
    }
  } catch {}
  if (aiProfileReady) break;
  await new Promise(resolve => setTimeout(resolve, 5000));
}
if (!aiProfileReady) throw new Error("AI-readable structured profile is unavailable or missing DK7 Hub data after deployment retries.");
console.log("PASS AI-readable structured profile");

