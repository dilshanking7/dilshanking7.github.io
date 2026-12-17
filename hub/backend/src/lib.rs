use serde_json::{json, Value};
use worker::*;

const ALLOWED_ORIGIN: &str = "https://dilshanking7.github.io";

fn apply_security_headers(response: &mut Response) -> Result<()> {
    let headers = response.headers_mut();
    headers.set("X-Content-Type-Options", "nosniff")?;
    headers.set("X-Frame-Options", "DENY")?;
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin")?;
    headers.set(
        "Permissions-Policy",
        "camera=(), microphone=(), geolocation=()",
    )?;
    headers.set(
        "Content-Security-Policy",
        "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    )?;
    headers.set("Cache-Control", "no-store")?;
    headers.set("Vary", "Origin")?;
    Ok(())
}

fn json_response(body: &Value) -> Result<Response> {
    let mut response = Response::from_json(body)?;
    response
        .headers_mut()
        .set("Access-Control-Allow-Origin", ALLOWED_ORIGIN)?;
    response
        .headers_mut()
        .set("Access-Control-Allow-Methods", "GET, OPTIONS")?;
    apply_security_headers(&mut response)?;
    Ok(response)
}

async fn list_from_d1(
    ctx: RouteContext<()>,
    sql: &'static str,
    collection: &'static str,
) -> Result<Response> {
    let db = ctx.d1("DB")?;
    let result = db.prepare(sql).all().await?;
    let rows: Vec<Value> = result.results()?;
    json_response(&json!({"ok": true, "collection": collection, "count": rows.len(), "data": rows}))
}

#[event(fetch, respond_with_errors)]
pub async fn fetch(req: Request, env: Env, _ctx: Context) -> Result<Response> {
    // Reject cross-origin browser requests. Non-browser clients can still
    // read public GET endpoints, but cannot write or execute anything.
    if let Some(origin) = req.headers().get("Origin")? {
        if origin != ALLOWED_ORIGIN {
            let mut response = Response::error("Origin not allowed", 403)?;
            apply_security_headers(&mut response)?;
            return Ok(response);
        }
    }

    if req.method() == Method::Options {
        let mut response = Response::empty()?;
        response
            .headers_mut()
            .set("Access-Control-Allow-Origin", ALLOWED_ORIGIN)?;
        response
            .headers_mut()
            .set("Access-Control-Allow-Methods", "GET, OPTIONS")?;
        response
            .headers_mut()
            .set("Access-Control-Max-Age", "86400")?;
        apply_security_headers(&mut response)?;
        return Ok(response);
    }

    if req.method() != Method::Get {
        let mut response = Response::error("Method not allowed", 405)?;
        response.headers_mut().set("Allow", "GET, OPTIONS")?;
        apply_security_headers(&mut response)?;
        return Ok(response);
    }

    let router = Router::new()
        .get_async("/api/health", |_req, ctx| async move {
            let db = ctx.d1("DB")?;
            let result = db.prepare("SELECT 1 AS database_ok").all().await?;
            let rows: Vec<Value> = result.results()?;
            json_response(&json!({"ok":true,"service":"DK7 Hub API","runtime":"Rust / WebAssembly","database":"Cloudflare D1","database_connected":!rows.is_empty(),"version":"0.3.1"}))
        })
        .get("/api/profile", |_req, _ctx| {
            json_response(&json!({
                "name":"Dilshan Ansari",
                "handle":"dilshanking7",
                "title":"Full-Stack Developer & AI Automation Builder",
                "location":"Dhanbad, Jharkhand, India",
                "bio":"Independent developer building websites, full-stack web applications and practical AI-powered automation.",
                "brand":{"name":"dilshanking7","portfolio":"https://dilshanking7.github.io/","hub":"https://dilshanking7.github.io/hub/","github":"https://github.com/dilshanking7"},
                "expertise":["Web development","Full-stack development","Python","Django","JavaScript","Node.js","MongoDB","REST APIs","WebRTC","AI automation","Database design","Deployment"]
            }))
        })
        .get_async("/api/projects", |_req, ctx| async move {
            list_from_d1(ctx, "SELECT id, slug, name, tagline, description, category, source_url, demo_url, status, created_at FROM apps WHERE status = 'published' AND visibility = 'public' ORDER BY created_at DESC LIMIT 100", "projects").await
        })
        .get_async("/api/apps", |_req, ctx| async move {
            list_from_d1(ctx, "SELECT id, slug, name, tagline, description, category, source_url, demo_url, created_at FROM apps WHERE status = 'published' AND visibility = 'public' ORDER BY created_at DESC LIMIT 50", "apps").await
        })
        .get_async("/api/blogs", |_req, ctx| async move {
            list_from_d1(ctx, "SELECT slug, title, excerpt, body_md, published_at FROM blogs WHERE status = 'published' ORDER BY published_at DESC LIMIT 50", "blogs").await
        })
        .get_async("/api/ideas", |_req, ctx| async move {
            list_from_d1(ctx, "SELECT id, title, problem, proposed_solution, category, status, created_at FROM ideas WHERE status != 'closed' ORDER BY created_at DESC LIMIT 50", "ideas").await
        })
        .get_async("/api/games", |_req, ctx| async move {
            list_from_d1(ctx, "SELECT slug, name, description, genre, entry_key, created_at FROM games WHERE status = 'published' AND visibility = 'public' ORDER BY created_at DESC LIMIT 50", "games").await
        })
        .get_async("/api/sites", |_req, ctx| async move {
            list_from_d1(ctx, "SELECT slug, title, description, custom_domain, created_at FROM user_sites WHERE status = 'published' AND visibility = 'public' ORDER BY created_at DESC LIMIT 50", "sites").await
        })
        .get("/api/*path", |_req, _ctx| Response::error("API route not found", 404));

    let mut response = router.run(req, env).await?;
    response
        .headers_mut()
        .set("Access-Control-Allow-Origin", ALLOWED_ORIGIN)?;
    response
        .headers_mut()
        .set("Access-Control-Allow-Methods", "GET, OPTIONS")?;
    apply_security_headers(&mut response)?;
    Ok(response)
}
