const base = (process.env.DK7_API_BASE || "https://dk7-hub-api.dropping-ai.workers.dev").replace(/\/$/, "");
const origin = "https://dilshanking7.github.io";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function get(url, options = {}) { return fetch(url, options); }
async function expect(label, response, expected) {
  if (response.status !== expected) throw new Error(`${label}: expected HTTP ${expected}, received ${response.status}: ${(await response.text()).slice(0, 300)}`);
  console.log(`PASS ${label}: HTTP ${expected}`);
}
let healthResponse;
for (let i=1;i<=12;i++) {
  healthResponse=await get(`${base}/api/health`,{headers:{Origin:origin,Accept:"application/json"}});
  if (healthResponse.status!==404) break;
  if(i===12) throw new Error("Health endpoint was not found after retries.");
  await sleep(5000);
}
await expect("health endpoint",healthResponse,200);
const health=await healthResponse.json();
if(!health.ok||!health.database_connected)throw new Error("Health endpoint did not confirm D1 connectivity.");
console.log("PASS D1 database connection");
const profileResponse=await get(`${base}/api/profile`,{headers:{Origin:origin,Accept:"application/json"}});
await expect("public profile",profileResponse,200);
if((await profileResponse.json()).handle!=="dilshanking7")throw new Error("Unexpected public profile payload.");
const projectsResponse=await get(`${base}/api/projects`,{headers:{Origin:origin,Accept:"application/json"}});
await expect("public project catalogue",projectsResponse,200);
const communityResponse=await get(`${base}/api/community/posts`,{headers:{Origin:origin,Accept:"application/json"}});
await expect("public community feed",communityResponse,200);
const gamesResponse=await get(`${base}/api/games`,{headers:{Origin:origin,Accept:"application/json"}});
await expect("public games catalogue",gamesResponse,200);
const anonymousApps=await get(`${base}/api/apps`,{headers:{Origin:origin,Accept:"application/json"}});
await expect("private creator app list",anonymousApps,401);
const anonymousAnalytics=await get(`${base}/api/analytics/summary`,{headers:{Origin:origin,Accept:"application/json"}});
await expect("admin-only analytics",anonymousAnalytics,403);
const anonymousAdminQueue=await get(`${base}/api/admin/apps?role=admin`,{headers:{Origin:origin,Accept:"application/json"}});
await expect("admin moderation queue cannot be bypassed with URL parameters",anonymousAdminQueue,403);
const anonymousReview=await fetch(`${base}/api/admin/apps/11111111-1111-4111-8111-111111111111/review?role=admin`,{method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify({decision:"approved",role:"admin"})});
await expect("admin review mutation cannot be bypassed with URL or body role",anonymousReview,401);

const authResponse=await get(`${base}/api/auth/me`,{headers:{Origin:origin,Accept:"application/json"}});
await expect("anonymous session lookup",authResponse,200);
const auth=await authResponse.json();
if(auth.user!==null)throw new Error("Anonymous request unexpectedly returned a signed-in user.");
const loginHistory=await get(`${base}/api/auth/login-history`,{headers:{Origin:origin,Accept:"application/json"}});
await expect("private login history",loginHistory,401);
const notificationInbox=await get(`${base}/api/notifications`,{headers:{Origin:origin,Accept:"application/json"}});
await expect("private notification inbox",notificationInbox,401);
const notificationSettings=await get(`${base}/api/me/notification-settings`,{headers:{Origin:origin,Accept:"application/json"}});
await expect("private notification preferences",notificationSettings,401);
const blogLike=await fetch(`${base}/api/blogs/not-a-real-slug/like`,{method:"POST",headers:{Origin:origin,"Content-Type":"application/json"}});
await expect("unauthenticated blog like",blogLike,401);
const configResponse=await get(`${base}/api/config`,{headers:{Origin:origin,Accept:"application/json"}});
await expect("public auth configuration",configResponse,200);
const blocked=await get(`${base}/api/health`,{headers:{Origin:"https://untrusted.example"}});
await expect("untrusted browser origin",blocked,403);
const blockedWrite=await fetch(`${base}/api/blogs`,{method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify({title:"Test",body:"Unauthorized write must not be accepted."})});
await expect("unauthenticated publishing",blockedWrite,401);
const preflight=await fetch(`${base}/api/blogs`,{method:"OPTIONS",headers:{Origin:origin,"Access-Control-Request-Method":"POST","Access-Control-Request-Headers":"content-type,x-dk7-csrf"}});
await expect("CORS preflight",preflight,204);
if(preflight.headers.get("access-control-allow-origin")!==origin||preflight.headers.get("access-control-allow-credentials")!=="true")throw new Error("Credentialed CORS policy is incorrect.");
if(healthResponse.headers.get("x-content-type-options")!=="nosniff")throw new Error("Missing X-Content-Type-Options.");
console.log("PASS security headers and auth boundaries");
console.log("DK7 Hub API smoke test completed.");
