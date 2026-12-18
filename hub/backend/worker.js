const ORIGIN = "https://dilshanking7.github.io";
const API_ORIGIN = "https://dk7-hub-api.dropping-ai.workers.dev";
const SESSION_SECONDS = 60 * 60 * 24 * 30;
// Persistent account sessions, creator notifications and activity inbox.
// Email delivery status is persisted separately from in-app notification creation.
const COOKIE = "dk7_session";
const encoder = new TextEncoder();

function json(data, status = 200, extra = {}) {
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
    "permissions-policy": "camera=(), microphone=(), geolocation=()",
    "content-security-policy": "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    "vary": "Origin",
    ...extra
  });
  return new Response(JSON.stringify(data), { status, headers });
}
function redirect(url, cookies = []) {
  const h = new Headers({ location: url, "cache-control": "no-store", "referrer-policy": "no-referrer" });
  for (const c of cookies) h.append("set-cookie", c);
  return new Response(null, { status: 302, headers: h });
}
function cookie(name, value, maxAge, httpOnly = true, path = "/") {
  return name + "=" + value + "; Path=" + path + "; Max-Age=" + maxAge + "; Secure; SameSite=None" + (httpOnly ? "; HttpOnly" : "");
}
function readCookie(request, name) {
  const raw = request.headers.get("cookie") || "";
  for (const part of raw.split(";")) {
    const i = part.trim().indexOf("=");
    if (i > 0 && part.trim().slice(0, i) === name) return part.trim().slice(i + 1);
  }
  return "";
}
function randomHex(bytes = 32) {
  const b = crypto.getRandomValues(new Uint8Array(bytes));
  return [...b].map(x => x.toString(16).padStart(2, "0")).join("");
}
async function hash(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, "0")).join("");
}
async function pkceChallenge(verifier) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(verifier));
  const bytes = new Uint8Array(digest);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
function validOrigin(request) {
  const origin = request.headers.get("Origin");
  return !origin || origin === ORIGIN;
}
function cors(response, request) {
  if (request.headers.get("Origin") === ORIGIN) {
    response.headers.set("access-control-allow-origin", ORIGIN);
    response.headers.set("access-control-allow-credentials", "true");
    response.headers.set("access-control-allow-methods", "GET, POST, OPTIONS");
    response.headers.set("access-control-allow-headers", "Content-Type, X-DK7-CSRF");
  }
  return response;
}
async function bodyJson(request, max = 12000) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > max) throw new Error("Request too large");
  const raw = await request.text();
  if (raw.length > max) throw new Error("Request too large");
  return JSON.parse(raw || "{}");
}
function cleanText(value, max) {
  return String(value || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
}
async function rateLimit(env, request, action, limit = 8) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const bucket = await hash(ip + ":" + action);
  const now = new Date();
  const window = new Date(Math.floor(now.getTime() / 900000) * 900000).toISOString();
  await env.DB.prepare("INSERT INTO auth_rate_limits(bucket_hash,action,window_started_at,attempts) VALUES(?,?,?,1) ON CONFLICT(bucket_hash,action,window_started_at) DO UPDATE SET attempts=attempts+1").bind(bucket, action, window).run();
  const row = await env.DB.prepare("SELECT attempts FROM auth_rate_limits WHERE bucket_hash=? AND action=? AND window_started_at=?").bind(bucket, action, window).first();
  return Number(row?.attempts || 0) <= limit;
}
async function verifyTurnstile(env, token, request) {
  if (!env.TURNSTILE_SECRET_KEY || !token) return false;
  const form = new FormData();
  form.set("secret", env.TURNSTILE_SECRET_KEY);
  form.set("response", token);
  const ip = request.headers.get("CF-Connecting-IP");
  if (ip) form.set("remoteip", ip);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
  const result = await res.json();
  return result.success === true && (!result.hostname || result.hostname === "dilshanking7.github.io");
}
async function createSession(env, userId, provider, userAgent = "") {
  const raw = randomHex(32), tokenHash = await hash(raw);
  const expires = new Date(Date.now() + SESSION_SECONDS * 1000).toISOString();
  await env.DB.prepare("INSERT INTO auth_sessions(token_hash,user_id,expires_at,last_seen_at) VALUES(?,?,?,datetime('now'))").bind(tokenHash, userId, expires).run();
  await env.DB.prepare("INSERT INTO auth_login_events(id,user_id,provider,user_agent) VALUES(?,?,?,?)").bind(crypto.randomUUID(),userId,provider,cleanText(userAgent,240)).run();
  const csrf = randomHex(24);
  return { raw, csrf, expires };
}
async function currentUser(request, env) {
  const token = readCookie(request, COOKIE);
  if (!token) return null;
  const tokenHash = await hash(token);
  const user=await env.DB.prepare("SELECT u.id,u.email,u.username,u.display_name,u.avatar_key,u.bio,u.role,u.account_status,u.email_notifications FROM auth_sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.revoked_at IS NULL AND julianday(s.expires_at)>julianday('now') AND u.account_status='active'").bind(tokenHash).first();
  if(user)await env.DB.prepare("UPDATE auth_sessions SET last_seen_at=datetime('now') WHERE token_hash=?").bind(tokenHash).run();return user;
}
async function requireCsrf(request) {
  const cookieToken = readCookie(request, "dk7_csrf");
  const headerToken = request.headers.get("X-DK7-CSRF") || "";
  return Boolean(cookieToken && headerToken && cookieToken.length === headerToken.length && cookieToken === headerToken && request.headers.get("Origin") === ORIGIN);
}
function escapeHtml(s){return String(s||"").replace(/[&<>\"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'\"':"&quot;","'":"&#39;"}[c]));}
function notificationHref(s){s=String(s||"");return s.startsWith("/")&&!s.startsWith("//")&&!s.includes("\\")?s.slice(0,300):"/hub/dashboard/notifications/";}
async function notifyUser(env,id,type,title,message,href="/hub/dashboard/notifications/"){const notificationId=crypto.randomUUID();try{const u=await env.DB.prepare("SELECT email,email_notifications,account_status FROM users WHERE id=?").bind(id).first();if(!u||u.account_status!=="active")return;href=notificationHref(href);await env.DB.prepare("INSERT INTO notifications(id,user_id,type,title,message,href,email_status) VALUES(?,?,?,?,?,?,?)").bind(notificationId,id,cleanText(type,40),cleanText(title,120),cleanText(message,500),href,"pending").run();if(!u.email_notifications){await env.DB.prepare("UPDATE notifications SET email_status='disabled' WHERE id=?").bind(notificationId).run();return;}if(!env.RESEND_API_KEY||!env.RESEND_FROM){await env.DB.prepare("UPDATE notifications SET email_status='not_configured' WHERE id=?").bind(notificationId).run();return;}const resp=await fetch("https://api.resend.com/emails",{method:"POST",headers:{authorization:"Bearer "+env.RESEND_API_KEY,"content-type":"application/json"},body:JSON.stringify({from:env.RESEND_FROM,to:[u.email],subject:"DK7 Hub · "+cleanText(title,100),html:"<div style='font-family:Arial,sans-serif'><h2>DK7 Hub</h2><h3>"+escapeHtml(title)+"</h3><p>"+escapeHtml(message)+"</p><p><a href='"+ORIGIN+href+"'>Open dashboard</a></p></div>"})});if(!resp.ok){const status=resp.status===403?"sender_rejected":"failed";await env.DB.prepare("UPDATE notifications SET email_status=?,email_error=? WHERE id=?").bind(status,"Resend rejected the email request (HTTP "+resp.status+").",notificationId).run();console.error("notification_email_failed",resp.status);return;}const sent=await resp.json().catch(()=>({}));await env.DB.prepare("UPDATE notifications SET email_status='sent',email_id=? WHERE id=?").bind(sent.id||null,notificationId).run();}catch(e){try{await env.DB.prepare("UPDATE notifications SET email_status='failed',email_error='Email delivery could not be completed.' WHERE id=?").bind(notificationId).run();}catch{}console.error("notification_failed",String(e).slice(0,160));}}
async function loginHistory(env,user){const q=await env.DB.prepare("SELECT provider,user_agent,created_at FROM auth_login_events WHERE user_id=? ORDER BY created_at DESC LIMIT 20").bind(user.id).all();return json({ok:true,data:q.results||[]});}
async function notificationList(env,user){const q=await env.DB.prepare("SELECT id,type,title,message,href,created_at,read_at,email_status,email_error FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 50").bind(user.id).all();return json({ok:true,data:q.results||[]});}
async function markNotificationRead(request,env,user,path){if(request.method!=="POST"||!await requireCsrf(request))return json({error:"CSRF check failed."},403);const m=path.match(/^\/api\/notifications\/([a-f0-9-]+)\/read$/);if(!m)return json({error:"Not found."},404);await env.DB.prepare("UPDATE notifications SET read_at=datetime('now') WHERE id=? AND user_id=?").bind(m[1],user.id).run();return json({ok:true});}
async function notificationSettings(request,env,user){if(request.method==="GET")return json({ok:true,email_notifications:Boolean(user.email_notifications)});if(!await requireCsrf(request))return json({error:"CSRF check failed."},403);const d=await bodyJson(request,1000),on=d.email_notifications===true;await env.DB.prepare("UPDATE users SET email_notifications=? WHERE id=?").bind(on?1:0,user.id).run();return json({ok:true,email_notifications:on});}
function usernameFrom(email) {
  const base = (email.split("@")[0] || "creator").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 18) || "creator";
  return base + "_" + randomHex(3);
}
async function upsertVerifiedUser(env, email, name, provider, subject) {
  email = email.toLowerCase();
  let identity = await env.DB.prepare("SELECT user_id FROM auth_identities WHERE provider=? AND provider_subject=?").bind(provider, subject).first();
  if (identity) return identity.user_id;
  let existing = await env.DB.prepare("SELECT id FROM users WHERE email=?").bind(email).first();
  const userId = existing?.id || crypto.randomUUID();
  if (!existing) {
    const username = usernameFrom(email);
    await env.DB.prepare("INSERT INTO users(id,email,username,display_name,role,email_verified_at,account_status) VALUES(?,?,?,?, 'creator',datetime('now'),'active')").bind(userId,email,username,cleanText(name,80) || username).run();
  } else {
    await env.DB.prepare("UPDATE users SET email_verified_at=COALESCE(email_verified_at,datetime('now')),account_status='active',updated_at=datetime('now') WHERE id=?").bind(userId).run();
  }
  await env.DB.prepare("INSERT INTO auth_identities(id,user_id,provider,provider_subject,verified_at) VALUES(?,?,?,?,datetime('now'))").bind(crypto.randomUUID(),userId,provider,subject).run();
  return userId;
}
async function finishLogin(env, userId, provider, userAgent = "") {
  const session = await createSession(env, userId, provider, userAgent);
  return redirect(ORIGIN + "/hub/dashboard/", [
    cookie(COOKIE, session.raw, SESSION_SECONDS, true, "/"),
    cookie("dk7_csrf", session.csrf, SESSION_SECONDS, false, "/")
  ]);
}
async function googleStart(env) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return redirect(ORIGIN + "/hub/login/?error=google_not_configured");
  const state = randomHex(24), verifier = randomHex(48);
  const challenge = await pkceChallenge(verifier);
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: API_ORIGIN + "/api/auth/google/callback",
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account"
  }).toString();
  return redirect(url.toString(), [
    cookie("dk7_oauth_state", state, 600, true, "/api/auth/google/callback"),
    cookie("dk7_pkce", verifier, 600, true, "/api/auth/google/callback")
  ]);
}
async function googleCallback(request, env) {
  const url = new URL(request.url), code = url.searchParams.get("code") || "";
  const state = url.searchParams.get("state") || "";
  const stateCookie = readCookie(request, "dk7_oauth_state");
  const verifier = readCookie(request, "dk7_pkce");
  const clear = [
    cookie("dk7_oauth_state", "", 0, true, "/api/auth/google/callback"),
    cookie("dk7_pkce", "", 0, true, "/api/auth/google/callback")
  ];
  if (!code || !state || !stateCookie || state !== stateCookie || !verifier) return redirect(ORIGIN + "/hub/login/?error=oauth_state", clear);
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: API_ORIGIN + "/api/auth/google/callback", grant_type: "authorization_code", code_verifier: verifier
    })
  });
  if (!tokenRes.ok) {
    const tokenError = await tokenRes.json().catch(() => ({}));
    const allowedReasons = new Set(["invalid_client", "invalid_grant", "redirect_uri_mismatch", "unauthorized_client", "invalid_request"]);
    const reason = allowedReasons.has(tokenError.error) ? tokenError.error : "unknown";
    console.error("google_token_exchange_failed", { status: tokenRes.status, reason });
    return redirect(ORIGIN + "/hub/login/?error=google_exchange&reason=" + encodeURIComponent(reason), clear);
  }
  const tokens = await tokenRes.json();
  if (!tokens.id_token) return redirect(ORIGIN + "/hub/login/?error=google_token", clear);
  const verifyRes = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(tokens.id_token));
  if (!verifyRes.ok) return redirect(ORIGIN + "/hub/login/?error=google_verify", clear);
  const claims = await verifyRes.json();
  if (claims.aud !== env.GOOGLE_CLIENT_ID || claims.iss !== "https://accounts.google.com" || claims.email_verified !== "true" || Number(claims.exp) * 1000 < Date.now() || !claims.sub || !claims.email) {
    return redirect(ORIGIN + "/hub/login/?error=google_claims", clear);
  }
  const userId = await upsertVerifiedUser(env, claims.email, claims.name || claims.email.split("@")[0], "google", claims.sub);
  const response = await finishLogin(env, userId, "google", request.headers.get("User-Agent") || "");
  for (const c of clear) response.headers.append("set-cookie", c);
  return response;
}
async function magicRequest(request, env) {
  if (!env.TURNSTILE_SITE_KEY || !env.TURNSTILE_SECRET_KEY) return json({ error: "Email sign-in is not ready: bot-protection settings are missing." }, 503);
  if (!env.RESEND_API_KEY || !env.RESEND_FROM) return json({ error: "Email sign-in is not ready: the verified email sender is not configured." }, 503);
  if (!await rateLimit(env, request, "magic-request", 5)) return json({ ok: true, message: "If the address can be used, a sign-in link will arrive shortly." });
  const data = await bodyJson(request, 5000);
  const email = cleanText(data.email, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Enter a valid email address." }, 400);
  if (!await verifyTurnstile(env, data.turnstileToken, request)) return json({ error: "Bot verification failed. Please try again." }, 400);
  const token = randomHex(32), tokenHash = await hash(token), expires = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  await env.DB.prepare("INSERT INTO auth_challenges(id,email,purpose,token_hash,expires_at) VALUES(?,?,'login',?,?)").bind(crypto.randomUUID(),email,tokenHash,expires).run();
  const link = ORIGIN + "/hub/login/?verify=" + encodeURIComponent(token);
  const send = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ from: env.RESEND_FROM, to: [email], subject: "Your DK7 Hub sign-in link", html: "<p>Use this one-time link to sign in to DK7 Hub. It expires in 10 minutes.</p><p><a href=\"" + link + "\">Sign in to DK7 Hub</a></p><p>If you did not request this, you can ignore this email.</p>" })
  });
  if (!send.ok) {
    await env.DB.prepare("DELETE FROM auth_challenges WHERE token_hash=? AND consumed_at IS NULL").bind(tokenHash).run();
    return json({ error: "Email provider rejected the message. Check the verified sender domain and Resend account restrictions." }, 502);
  }
  return json({ ok: true, message: "If the address can be used, a sign-in link will arrive shortly." });
}
async function magicVerify(request, env) {
  const token = new URL(request.url).searchParams.get("token") || "";
  if (!/^[a-f0-9]{64}$/.test(token)) return redirect(ORIGIN + "/hub/login/?error=invalid_link");
  const tokenHash = await hash(token);
  const challenge = await env.DB.prepare("UPDATE auth_challenges SET consumed_at=datetime('now') WHERE token_hash=? AND consumed_at IS NULL AND expires_at>datetime('now') RETURNING email").bind(tokenHash).first();
  if (!challenge?.email) return redirect(ORIGIN + "/hub/login/?error=expired_link");
  const userId = await upsertVerifiedUser(env, challenge.email, challenge.email.split("@")[0], "email_magic_link", challenge.email);
  return finishLogin(env, userId, "email_magic_link", request.headers.get("User-Agent") || "");
}
async function logout(request, env) {
  const token = readCookie(request, COOKIE);
  if (token) await env.DB.prepare("UPDATE auth_sessions SET revoked_at=datetime('now') WHERE token_hash=?").bind(await hash(token)).run();
  const response = json({ ok: true }); response.headers.append("set-cookie", cookie(COOKIE, "", 0)); response.headers.append("set-cookie", cookie("dk7_csrf", "", 0, false)); return response;
}
async function publicBlogs(env) {
  const rows = await env.DB.prepare("SELECT b.slug,b.title,b.excerpt,b.body_md,b.published_at,u.username,u.display_name,(SELECT COUNT(*) FROM blog_likes l WHERE l.blog_id=b.id) AS like_count FROM blogs b JOIN users u ON u.id=b.author_id WHERE b.status='published' ORDER BY b.published_at DESC LIMIT 50").all();return json({ok:true,data:rows.results||[]});
}
async function blogLike(request,env,user,path){if(request.method!=="POST"||!await requireCsrf(request))return json({error:"CSRF check failed."},403);const m=path.match(/^\/api\/blogs\/([a-z0-9-]+)\/like$/);if(!m)return json({error:"Not found."},404);const b=await env.DB.prepare("SELECT id,author_id,title FROM blogs WHERE slug=? AND status='published'").bind(m[1]).first();if(!b)return json({error:"Article not found."},404);const old=await env.DB.prepare("SELECT 1 FROM blog_likes WHERE blog_id=? AND user_id=?").bind(b.id,user.id).first();if(old)await env.DB.prepare("DELETE FROM blog_likes WHERE blog_id=? AND user_id=?").bind(b.id,user.id).run();else{await env.DB.prepare("INSERT OR IGNORE INTO blog_likes(blog_id,user_id) VALUES(?,?)").bind(b.id,user.id).run();if(b.author_id!==user.id)await notifyUser(env,b.author_id,"blog_like","Your blog received a like","@"+user.username+" liked: "+b.title,"/hub/blog/");}const n=await env.DB.prepare("SELECT COUNT(*) AS count FROM blog_likes WHERE blog_id=?").bind(b.id).first();return json({ok:true,liked:!old,like_count:Number(n?.count||0)});}
async function createBlog(request, env, user) {
  if (!await requireCsrf(request)) return json({ error: "CSRF check failed." }, 403);
  const data = await bodyJson(request, 30000);
  const title = cleanText(data.title, 120), body = cleanText(data.body, 20000);
  if (title.length < 3 || body.length < 20) return json({ error: "Title and article content are required." }, 400);
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70) + "-" + randomHex(3);
  const status = data.publish === true ? "published" : "draft";
  await env.DB.prepare("INSERT INTO blogs(id,author_id,slug,title,excerpt,body_md,status,published_at) VALUES(?,?,?,?,?,?,?,CASE WHEN ?='published' THEN datetime('now') ELSE NULL END)").bind(crypto.randomUUID(),user.id,slug,title,cleanText(data.excerpt,240),body,status,status).run();
  return json({ ok: true, slug, status }, 201);
}
async function conversations(request, env, user, path) {
  if (!await requireCsrf(request)) return json({ error: "CSRF check failed." }, 403);
  if (request.method === "GET") {
    const rows = await env.DB.prepare("SELECT c.id,c.status,c.updated_at,CASE WHEN c.requester_id=? THEN u2.username ELSE u1.username END AS other_username,CASE WHEN c.requester_id=? THEN u2.display_name ELSE u1.display_name END AS other_name,CASE WHEN c.recipient_id=? THEN 1 ELSE 0 END AS can_accept FROM conversations c JOIN users u1 ON u1.id=c.requester_id JOIN users u2 ON u2.id=c.recipient_id WHERE c.requester_id=? OR c.recipient_id=? ORDER BY c.updated_at DESC LIMIT 50").bind(user.id,user.id,user.id,user.id,user.id).all();
    return json({ ok: true, data: rows.results || [] });
  }
  if (path === "/api/conversations" && request.method === "POST") {
    if (!await rateLimit(env,request,"conversation-request",8)) return json({error:"Too many requests. Try again later."},429);
    const data = await bodyJson(request, 6000), username = cleanText(data.username, 32).toLowerCase(), body = cleanText(data.message, 4000);
    const target = await env.DB.prepare("SELECT id FROM users WHERE username=? AND account_status='active'").bind(username).first();
    if (!target || target.id === user.id || !body) return json({ error: "Recipient or message is invalid." }, 400);
    const blocked = await env.DB.prepare("SELECT 1 FROM user_blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?)").bind(user.id,target.id,target.id,user.id).first();
    if (blocked) return json({ error: "Conversation is unavailable." }, 403);
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO conversations(id,requester_id,recipient_id,status) VALUES(?,?,?,'pending') ON CONFLICT(requester_id,recipient_id) DO UPDATE SET updated_at=datetime('now')").bind(id,user.id,target.id).run();
    const conv = await env.DB.prepare("SELECT id,status FROM conversations WHERE requester_id=? AND recipient_id=?").bind(user.id,target.id).first();
    if (conv.status === "blocked" || conv.status === "closed") return json({ error: "Conversation is unavailable." }, 403);
    await env.DB.prepare("INSERT INTO direct_messages(id,conversation_id,sender_id,body) VALUES(?,?,?,?)").bind(crypto.randomUUID(),conv.id,user.id,body).run();
    await notifyUser(env,target.id,"message_request","New collaboration request","@"+user.username+" sent you a collaboration request.","/hub/dashboard/messages/");
    return json({ ok: true, conversation_id: conv.id, status: conv.status }, 201);
  }
  const match = path.match(/^\/api\/conversations\/([a-f0-9-]+)\/(accept|messages|block)$/);
  if (!match) return json({ error: "Not found." }, 404);
  const [, id, action] = match;
  const conv = await env.DB.prepare("SELECT * FROM conversations WHERE id=? AND (requester_id=? OR recipient_id=?)").bind(id,user.id,user.id).first();
  if (!conv) return json({ error: "Not found." }, 404);
  if (action === "accept" && request.method === "POST" && conv.recipient_id === user.id) {
    await env.DB.prepare("UPDATE conversations SET status='accepted',updated_at=datetime('now') WHERE id=?").bind(id).run();
    return json({ ok: true });
  }
  if (action === "messages" && request.method === "GET") {
    if (conv.status !== "accepted" && conv.requester_id !== user.id) return json({ error: "Accept the request before reading messages." }, 403);
    const rows = await env.DB.prepare("SELECT m.id,m.body,m.created_at,u.username,u.display_name FROM direct_messages m JOIN users u ON u.id=m.sender_id WHERE m.conversation_id=? ORDER BY m.created_at ASC LIMIT 100").bind(id).all();
    return json({ ok: true, data: rows.results || [] });
  }
  if (action === "messages" && request.method === "POST" && conv.status === "accepted") {
    if (!await rateLimit(env,request,"direct-message",20)) return json({error:"You are sending messages too quickly."},429);
    const data = await bodyJson(request, 5000), body = cleanText(data.message, 4000);
    if (!body) return json({ error: "Message cannot be empty." }, 400);
    await env.DB.prepare("INSERT INTO direct_messages(id,conversation_id,sender_id,body) VALUES(?,?,?,?)").bind(crypto.randomUUID(),id,user.id,body).run();
    await env.DB.prepare("UPDATE conversations SET updated_at=datetime('now') WHERE id=?").bind(id).run();
    const recipientId=conv.requester_id===user.id?conv.recipient_id:conv.requester_id;await notifyUser(env,recipientId,"direct_message","New direct message","@"+user.username+" sent you a message.","/hub/dashboard/messages/");
    return json({ ok: true }, 201);
  }
  if (action === "block" && request.method === "POST") {
    const other = conv.requester_id === user.id ? conv.recipient_id : conv.requester_id;
    await env.DB.prepare("INSERT OR IGNORE INTO user_blocks(blocker_id,blocked_id) VALUES(?,?)").bind(user.id,other).run();
    await env.DB.prepare("UPDATE conversations SET status='blocked',updated_at=datetime('now') WHERE id=?").bind(id).run();
    return json({ ok: true });
  }
  return json({ error: "Not allowed." }, 403);
}
function safeHttpsUrl(value,max=500){
  if(!value)return null;
  try{const u=new URL(String(value));if(u.protocol!=="https:"||u.username||u.password||u.hostname==="localhost"||u.hostname.endsWith(".local"))return null;return u.toString().slice(0,max)}
  catch{return null}
}
async function creatorApps(request,env,user){
  if(request.method==="GET"){
    const rows=await env.DB.prepare("SELECT id,slug,name,tagline,description,category,demo_url,status,review_status,submitted_at,created_at FROM apps WHERE owner_id=? ORDER BY created_at DESC LIMIT 50").bind(user.id).all();
    return json({ok:true,data:rows.results||[]});
  }
  if(request.method!=="POST")return json({error:"Method not allowed."},405);
  if(!await requireCsrf(request))return json({error:"CSRF check failed."},403);
  if(!await rateLimit(env,request,"app-submit",5))return json({error:"Too many project submissions. Try later."},429);
  const data=await bodyJson(request,8000);
  const name=cleanText(data.name,80),tagline=cleanText(data.tagline,140),description=cleanText(data.description,2000),category=cleanText(data.category,30).toLowerCase()||"other";
  const demoUrl=safeHttpsUrl(data.demo_url),sourceUrl=safeHttpsUrl(data.source_url);
  if(name.length<2||description.length<15||!demoUrl)return json({error:"Add a project name, a useful description and a valid HTTPS website URL."},400);
  if(!["web","ai","developer-tools","education","productivity","games","other"].includes(category))return json({error:"Choose a valid category."},400);
  const base=name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,48)||"project";
  const slug=base+"-"+randomHex(3),id=crypto.randomUUID();
  await env.DB.prepare("INSERT INTO apps(id,owner_id,slug,name,tagline,description,category,source_url,demo_url,visibility,status,review_status,submitted_at) VALUES(?,?,?,?,?,?,?,?,?,'public','published','pending',datetime('now'))").bind(id,user.id,slug,name,tagline,description,category,sourceUrl,demoUrl).run();
  await env.DB.prepare("INSERT INTO audit_events(id,actor_user_id,event_type,target_type,target_id,details_json) VALUES(?,?,?,?,?,?)").bind(crypto.randomUUID(),user.id,"app_submitted","app",id,JSON.stringify({slug,review_status:"pending"})).run();
  return json({ok:true,id,slug,status:"pending_review",message:"Project submitted. It will appear publicly after review."},201);
}
async function reviewApp(request,env,user,path){
  if(user.role!=="admin")return json({error:"Admin access required."},403);
  if(!await requireCsrf(request))return json({error:"CSRF check failed."},403);
  const m=path.match(/^\/api\/admin\/apps\/([a-f0-9-]+)\/review$/);if(!m)return json({error:"Not found."},404);
  const data=await bodyJson(request,1000),decision=data.decision;
  if(!["approved","rejected"].includes(decision))return json({error:"Choose approved or rejected."},400);
  const row=await env.DB.prepare("SELECT id,owner_id,name FROM apps WHERE id=?").bind(m[1]).first();if(!row)return json({error:"Project not found."},404);
  await env.DB.prepare("UPDATE apps SET review_status=?,status=CASE WHEN ?='approved' THEN 'published' ELSE 'draft' END,updated_at=datetime('now') WHERE id=?").bind(decision,decision,m[1]).run();
  await notifyUser(env,row.owner_id,decision+"_project",decision==="approved"?"Your project was approved":"Your project was not approved",row.name+" review status: "+decision+".","/hub/dashboard/publish/");
  await env.DB.prepare("INSERT INTO audit_events(id,actor_user_id,event_type,target_type,target_id,details_json) VALUES(?,?,?,?,?,?)").bind(crypto.randomUUID(),user.id,"app_reviewed","app",m[1],JSON.stringify({decision})).run();
  return json({ok:true,decision});
}
async function communityFeed(env, user) {
  const rows = await env.DB.prepare(`SELECT p.id,p.body,p.project_title,p.project_url,p.created_at,u.username,u.display_name,u.avatar_key,
    (SELECT COUNT(*) FROM community_likes l WHERE l.post_id=p.id) AS like_count,
    (SELECT COUNT(*) FROM community_comments c WHERE c.post_id=p.id) AS comment_count,
    CASE WHEN ? IS NULL THEN 0 ELSE EXISTS(SELECT 1 FROM community_likes l WHERE l.post_id=p.id AND l.user_id=?) END AS liked
    FROM community_posts p JOIN users u ON u.id=p.author_id
    WHERE p.status='published' AND u.account_status='active'
    ORDER BY p.created_at DESC LIMIT 60`).bind(user?.id || null,user?.id || null).all();
  return json({ok:true,data:rows.results || [],viewer:user ? {username:user.username} : null});
}
async function communityCreate(request, env, user) {
  if (!await requireCsrf(request)) return json({error:"CSRF check failed."},403);
  if (!await rateLimit(env,request,"community-post",5)) return json({error:"You are posting too quickly. Try again later."},429);
  const data=await bodyJson(request,5000);
  const body=cleanText(data.body,2000);
  const projectTitle=cleanText(data.project_title,100);
  let projectUrl=null;
  if(data.project_url){
    try{const u=new URL(String(data.project_url));if(u.protocol!=="https:"||u.username||u.password)throw new Error();projectUrl=u.toString().slice(0,500)}
    catch{return json({error:"Project link must be a valid HTTPS URL."},400)}
  }
  if(body.length<2)return json({error:"Write a little more before posting."},400);
  const id=crypto.randomUUID();
  await env.DB.prepare("INSERT INTO community_posts(id,author_id,body,project_title,project_url) VALUES(?,?,?,?,?)").bind(id,user.id,body,projectTitle||null,projectUrl).run();
  return json({ok:true,id},201);
}
async function communityAction(request,env,user,path){
  if(request.method!=="GET" && !await requireCsrf(request))return json({error:"CSRF check failed."},403);
  const match=path.match(/^\/api\/community\/posts\/([a-f0-9-]+)\/(like|comments)$/);
  if(!match)return json({error:"Not found."},404);
  const [,id,action]=match;
  const post=await env.DB.prepare("SELECT id FROM community_posts WHERE id=? AND status='published'").bind(id).first();
  if(!post)return json({error:"Post not found."},404);
  if(action==="like"&&request.method==="POST"){
    const existing=await env.DB.prepare("SELECT 1 FROM community_likes WHERE post_id=? AND user_id=?").bind(id,user.id).first();
    if(existing)await env.DB.prepare("DELETE FROM community_likes WHERE post_id=? AND user_id=?").bind(id,user.id).run();
    else {await env.DB.prepare("INSERT OR IGNORE INTO community_likes(post_id,user_id) VALUES(?,?)").bind(id,user.id).run();const owner=await env.DB.prepare("SELECT author_id,body FROM community_posts WHERE id=?").bind(id).first();if(owner&&owner.author_id!==user.id)await notifyUser(env,owner.author_id,"community_like","Your post got a like","@"+user.username+" liked your community post.","/hub/community/");}
    const count=await env.DB.prepare("SELECT COUNT(*) AS count FROM community_likes WHERE post_id=?").bind(id).first();
    return json({ok:true,liked:!existing,like_count:Number(count?.count||0)});
  }
  if(action==="comments"&&request.method==="GET"){
    const rows=await env.DB.prepare("SELECT c.id,c.body,c.created_at,u.username,u.display_name FROM community_comments c JOIN users u ON u.id=c.author_id WHERE c.post_id=? ORDER BY c.created_at ASC LIMIT 100").bind(id).all();
    return json({ok:true,data:rows.results||[]});
  }
  if(action==="comments"&&request.method==="POST"){
    if(!await rateLimit(env,request,"community-comment",12))return json({error:"Too many comments. Slow down a little."},429);
    const data=await bodyJson(request,2500),body=cleanText(data.body,1000);
    if(body.length<1)return json({error:"Comment cannot be empty."},400);
    const commentId=crypto.randomUUID();
    await env.DB.prepare("INSERT INTO community_comments(id,post_id,author_id,body) VALUES(?,?,?,?)").bind(commentId,id,user.id,body).run();
    const owner=await env.DB.prepare("SELECT author_id FROM community_posts WHERE id=?").bind(id).first();if(owner&&owner.author_id!==user.id)await notifyUser(env,owner.author_id,"community_comment","New comment on your post","@"+user.username+" commented: "+body.slice(0,150),"/hub/community/");
    return json({ok:true,id:commentId},201);
  }
  return json({error:"Method not allowed."},405);
}
async function collectAnalytics(request, env) {
  if (request.headers.get("Origin") !== ORIGIN) return json({ error: "Origin not allowed." }, 403);
  if (!await rateLimit(env, request, "analytics-collect", 60)) return json({ error: "Rate limit exceeded." }, 429);
  const agent = (request.headers.get("User-Agent") || "").slice(0, 240);
  if (/bot|crawler|spider|preview|headless|lighthouse/i.test(agent)) return cors(json({ ok: true, ignored: true }, 202), request);
  const data = await bodyJson(request, 1500);
  const visitor = cleanText(data.visitor_id, 80);
  if (!/^[a-zA-Z0-9-]{20,80}$/.test(visitor)) return cors(json({ error: "Invalid visitor identifier." }, 400), request);
  let path = cleanText(data.path, 160);
  if (!path.startsWith("/") || path.includes("?") || path.includes("#") || !/^\/[a-zA-Z0-9/_-]*$/.test(path)) path = "/other";
  if (path.length > 1) path = path.replace(/\/$/, "");
  const visitorHash = await hash("dk7-analytics-v1:" + visitor);
  const now = new Date().toISOString();
  const day = now.slice(0, 10);
  await env.DB.prepare("INSERT INTO analytics_visitors(visitor_hash,first_seen_at,last_seen_at) VALUES(?,?,?) ON CONFLICT(visitor_hash) DO UPDATE SET last_seen_at=excluded.last_seen_at").bind(visitorHash, now, now).run();
  await env.DB.prepare("INSERT INTO analytics_pageviews(id,visitor_hash,path,viewed_at,day) VALUES(?,?,?,?,?)").bind(crypto.randomUUID(), visitorHash, path, now, day).run();
  return cors(json({ ok: true }), request);
}
async function analyticsSummary(env) {
  const [all, today, week, month, pages, daily] = await Promise.all([
    env.DB.prepare("SELECT COUNT(*) AS views,COUNT(DISTINCT visitor_hash) AS visitors FROM analytics_pageviews").first(),
    env.DB.prepare("SELECT COUNT(*) AS views,COUNT(DISTINCT visitor_hash) AS visitors FROM analytics_pageviews WHERE day=date('now')").first(),
    env.DB.prepare("SELECT COUNT(*) AS views,COUNT(DISTINCT visitor_hash) AS visitors FROM analytics_pageviews WHERE day>=date('now','-6 days')").first(),
    env.DB.prepare("SELECT COUNT(*) AS views,COUNT(DISTINCT visitor_hash) AS visitors FROM analytics_pageviews WHERE day>=date('now','-29 days')").first(),
    env.DB.prepare("SELECT path,COUNT(*) AS views,COUNT(DISTINCT visitor_hash) AS visitors FROM analytics_pageviews WHERE day>=date('now','-29 days') GROUP BY path ORDER BY views DESC LIMIT 8").all(),
    env.DB.prepare("SELECT day,COUNT(*) AS views,COUNT(DISTINCT visitor_hash) AS visitors FROM analytics_pageviews WHERE day>=date('now','-13 days') GROUP BY day ORDER BY day").all()
  ]);
  return json({ ok: true, totals: all, today, last_7_days: week, last_30_days: month, top_pages: pages.results || [], daily: daily.results || [], privacy: "Anonymous visitor IDs only; no raw IP, email, or full referrer is stored." });
}
export default {
 async fetch(request, env) {
  if (!validOrigin(request)) return json({ error: "Origin not allowed." }, 403);
  const url = new URL(request.url), path = url.pathname;
  if (request.method === "OPTIONS") return cors(new Response(null,{status:204,headers:{"access-control-max-age":"86400"}}),request);
  try {
   if (path === "/api/health" && request.method === "GET") {
    const row = await env.DB.prepare("SELECT 1 AS database_ok").first();
    return cors(json({ok:true,service:"DK7 Hub API",runtime:"Cloudflare Workers JavaScript",database:"Cloudflare D1",database_connected:!!row,auth_ready:!!(env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET&&env.RESEND_API_KEY&&env.RESEND_FROM&&env.TURNSTILE_SITE_KEY&&env.TURNSTILE_SECRET_KEY),google_ready:!!(env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET),email_ready:!!(env.RESEND_API_KEY&&env.RESEND_FROM&&env.TURNSTILE_SITE_KEY&&env.TURNSTILE_SECRET_KEY),version:"1.1.0"}),request);
   }
   if (path === "/api/profile" && request.method === "GET") return cors(json({name:"Dilshan Ansari",handle:"dilshanking7",title:"Full-Stack Developer & AI Automation Builder",location:"Dhanbad, Jharkhand, India",bio:"Independent developer building websites, full-stack web applications and practical AI-powered automation.",brand:{name:"dilshanking7",portfolio:ORIGIN+"/",hub:ORIGIN+"/hub/",github:"https://github.com/dilshanking7"}}),request);
   if (path === "/api/analytics/collect" && request.method === "POST") return await collectAnalytics(request,env);
   if (path === "/api/auth/google/start" && request.method === "GET") return googleStart(env);
   if (path === "/api/auth/google/callback" && request.method === "GET") return googleCallback(request,env);
   if (path === "/api/auth/email/request" && request.method === "POST") return cors(await magicRequest(request,env),request);
   if (path === "/api/auth/email/verify" && request.method === "GET") return magicVerify(request,env);
   if (path === "/api/auth/me" && request.method === "GET") return cors(json({ok:true,user:await currentUser(request,env),csrf_token:readCookie(request,"dk7_csrf")||null}),request);
   if (path === "/api/config" && request.method === "GET") return cors(json({turnstile_site_key:env.TURNSTILE_SITE_KEY||"",google_ready:!!(env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET),email_ready:!!(env.RESEND_API_KEY&&env.RESEND_FROM&&env.TURNSTILE_SITE_KEY&&env.TURNSTILE_SECRET_KEY)}),request);
   if (path === "/api/auth/logout" && request.method === "POST") {
    if (!await requireCsrf(request)) return cors(json({error:"CSRF check failed."},403),request);
    return cors(await logout(request,env),request);
   }
   if (path === "/api/blogs" && request.method === "GET") return cors(await publicBlogs(env),request);
   const user = await currentUser(request,env);
    if(path==="/api/auth/login-history"&&request.method==="GET"){if(!user)return cors(json({error:"Sign in required."},401),request);return cors(await loginHistory(env,user),request);}
    if(path==="/api/me/notification-settings"&&(request.method==="GET"||request.method==="PATCH")){if(!user)return cors(json({error:"Sign in required."},401),request);return cors(await notificationSettings(request,env,user),request);}
    if(path==="/api/notifications"&&request.method==="GET"){if(!user)return cors(json({error:"Sign in required."},401),request);return cors(await notificationList(env,user),request);}
    if(path.startsWith("/api/notifications/")&&path.endsWith("/read")){if(!user)return cors(json({error:"Sign in required."},401),request);return cors(await markNotificationRead(request,env,user,path),request);}
    if(path.startsWith("/api/blogs/")&&path.endsWith("/like")){if(!user)return cors(json({error:"Sign in to like blogs."},401),request);return cors(await blogLike(request,env,user,path),request);}
   if (path === "/api/community/posts" && request.method === "GET") return cors(await communityFeed(env,user),request);
   if (path === "/api/community/posts" && request.method === "POST") {
    if (!user) return cors(json({error:"Sign in to share a post."},401),request);
    return cors(await communityCreate(request,env,user),request);
   }
   if (path.startsWith("/api/community/posts/")) {
    if (request.method !== "GET" && !user) return cors(json({error:"Sign in to like or comment."},401),request);
    return cors(await communityAction(request,env,user,path),request);
   }
   if (path === "/api/me/profile" && request.method === "GET") {
    if (!user) return cors(json({error:"Sign in required."},401),request);
    return cors(json({ok:true,profile:{username:user.username,display_name:user.display_name,bio:user.bio||"",email:user.email,role:user.role}}),request);
   }
   if (path === "/api/me/profile" && request.method === "PATCH") {
    if (!user) return cors(json({error:"Sign in required."},401),request);
    if (!await requireCsrf(request)) return cors(json({error:"CSRF check failed."},403),request);
    const data=await bodyJson(request,3000),displayName=cleanText(data.display_name,80),bio=cleanText(data.bio,280);
    if(displayName.length<2)return cors(json({error:"Display name must be at least 2 characters."},400),request);
    await env.DB.prepare("UPDATE users SET display_name=?,bio=?,updated_at=datetime('now') WHERE id=?").bind(displayName,bio,user.id).run();
    return cors(json({ok:true,profile:{username:user.username,display_name:displayName,bio}}),request);
   }
   if (path === "/api/admin/apps" && request.method === "GET") {
    if (!user || user.role !== "admin") return cors(json({error:"Admin access required."},403),request);
    const rows=await env.DB.prepare("SELECT a.id,a.slug,a.name,a.description,a.category,a.demo_url,a.source_url,a.submitted_at,u.username,u.display_name FROM apps a JOIN users u ON u.id=a.owner_id WHERE a.review_status='pending' ORDER BY a.submitted_at ASC LIMIT 100").all();
    return cors(json({ok:true,data:rows.results||[]}),request);
   }
   if (path === "/api/analytics/summary" && request.method === "GET") {
    if (!user || user.role !== "admin") return cors(json({error:"Admin access required."},403),request);
    return cors(await analyticsSummary(env),request);
   }
   if (path === "/api/blogs" && request.method === "POST") {
    if (!user) return cors(json({error:"Sign in required."},401),request);
    return cors(await createBlog(request,env,user),request);
   }
   if (path === "/api/conversations" || path.startsWith("/api/conversations/")) {
    if (!user) return cors(json({error:"Sign in required."},401),request);
    return cors(await conversations(request,env,user,path),request);
   }
   if (path === "/api/reports" && request.method === "POST") {
    if (!user) return cors(json({error:"Sign in required."},401),request);
    if (!await requireCsrf(request)) return cors(json({error:"CSRF check failed."},403),request);
    const data = await bodyJson(request,5000), type = cleanText(data.target_type,20), target = cleanText(data.target_id,100), reason = cleanText(data.reason,500);
    if (!["user","app","game","blog","message"].includes(type) || !target || reason.length < 8) return cors(json({error:"Please provide a valid report and reason."},400),request);
    await env.DB.prepare("INSERT INTO content_reports(id,reporter_id,target_type,target_id,reason) VALUES(?,?,?,?,?)").bind(crypto.randomUUID(),user.id,type,target,reason).run();
    return cors(json({ok:true,message:"Report received for review."},201),request);
   }
   if (path === "/api/apps") {
    if (!user) return cors(json({error:"Sign in required."},401),request);
    return cors(await creatorApps(request,env,user),request);
   }
   if (path.startsWith("/api/admin/apps/") && path.endsWith("/review")) {
    if (!user) return cors(json({error:"Sign in required."},401),request);
    return cors(await reviewApp(request,env,user,path),request);
   }
   if ((path === "/api/games" && request.method !== "GET") || path === "/api/uploads") return cors(json({error:"Game bundle uploads and file uploads remain disabled until private quarantine storage and malware review are configured."},503),request);
   if (path === "/api/projects" && request.method === "GET") {
    const rows = await env.DB.prepare("SELECT id,slug,name,tagline,description,category,source_url,demo_url,status,created_at FROM apps WHERE status='published' AND visibility='public' AND review_status='approved' ORDER BY created_at DESC LIMIT 100").all();
    return cors(json({ok:true,collection:"projects",count:rows.results.length,data:rows.results}),request);
   }
   if (path === "/api/games" && request.method === "GET") {
    const rows = await env.DB.prepare("SELECT slug,name,description,genre,entry_key,created_at FROM games WHERE status='published' AND visibility='public' ORDER BY created_at DESC LIMIT 50").all();
    return cors(json({ok:true,data:rows.results}),request);
   }
   if (path === "/api/sites" && request.method === "GET") {
    const rows = await env.DB.prepare("SELECT slug,title,description,custom_domain,created_at FROM user_sites WHERE status='published' AND visibility='public' ORDER BY created_at DESC LIMIT 50").all();
    return cors(json({ok:true,data:rows.results}),request);
   }
   if (path === "/api/ideas" && request.method === "GET") {
    const rows = await env.DB.prepare("SELECT id,title,problem,proposed_solution,category,status,created_at FROM ideas WHERE status!='closed' ORDER BY created_at DESC LIMIT 50").all();
    return cors(json({ok:true,data:rows.results}),request);
   }
   return cors(json({error:"API route not found."},404),request);
  } catch (error) {
   return cors(json({error:"Request could not be completed.",detail:env.ENVIRONMENT==="development"?String(error):undefined},500),request);
  }
 }
};
