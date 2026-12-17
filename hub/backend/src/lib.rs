use serde_json::{json, Value};
use worker::*;

const ALLOWED_ORIGIN: &str = "https://dilshanking7.github.io";

fn json_response(body: &Value) -> Result<Response> {
    let mut response = Response::from_json(body)?;
    response.headers_mut().set("Access-Control-Allow-Origin", ALLOWED_ORIGIN)?;
    response.headers_mut().set("Access-Control-Allow-Methods", "GET, OPTIONS")?;
    response.headers_mut().set("Access-Control-Allow-Headers", "Content-Type")?;
    response.headers_mut().set("Cache-Control", "public, max-age=60, stale-while-revalidate=300")?;
    response.headers_mut().set("Vary", "Origin")?;
    Ok(response)
}

async fn list_from_d1(ctx: RouteContext<()>, sql: &'static str, collection: &'static str) -> Result<Response> {
    let db = ctx.d1("DB")?;
    let result = db.prepare(sql).all().await?;
    let rows: Vec<Value> = result.results()?;
    json_response(&json!({"ok": true, "collection": collection, "count": rows.len(), "data": rows}))
}

#[event(fetch, respond_with_errors)]
pub async fn fetch(req: Request, env: Env, _ctx: Context) -> Result<Response> {
    if req.method() == Method::Options {
        let mut response = Response::empty()?;
        response.headers_mut().set("Access-Control-Allow-Origin", ALLOWED_ORIGIN)?;
        response.headers_mut().set("Access-Control-Allow-Methods", "GET, OPTIONS")?;
        response.headers_mut().set("Access-Control-Allow-Headers", "Content-Type")?;
        response.headers_mut().set("Access-Control-Max-Age", "86400")?;
        return Ok(response);
    }

    let router = Router::new()
        .get("/api/health", |_req, _ctx| {
            json_response(&json!({"ok":true,"service":"DK7 Hub API","runtime":"Rust / WebAssembly","database":"Cloudflare D1","version":"0.2.0"}))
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
        .get("/api/projects", |_req, _ctx| {
            json_response(&json!({"ok":true,"count":5,"data":[
                {"name":"Smart Janta","category":"Web application","status":"Live","url":"https://smart-janta.onrender.com/","description":"School portal for notices, attendance, results, study resources and communication."},
                {"name":"JustYou","category":"WebRTC platform","status":"Live","url":"https://justyou.onrender.com/","description":"Browser-based video chat and social experience using peer-to-peer WebRTC."},
                {"name":"Deen-e-Islam","category":"Content website","status":"Live","url":"https://deen-e-islam.onrender.com/","description":"Mobile-friendly Islamic companion and reading website."},
                {"name":"IndiaSite","category":"Social platform","status":"Live / evolving","url":"https://indiasite.vercel.app/","description":"Social feed product concept for connecting, posting and sharing."},
                {"name":"Dropping AI","category":"SaaS / automation","status":"In development","url":"https://dropping-ai.vercel.app/","description":"In-development social automation product concept for Instagram and Facebook workflows."}
            ]}))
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
    response.headers_mut().set("Access-Control-Allow-Origin", ALLOWED_ORIGIN)?;
    response.headers_mut().set("Access-Control-Allow-Methods", "GET, OPTIONS")?;
    response.headers_mut().set("Access-Control-Allow-Headers", "Content-Type")?;
    response.headers_mut().set("Vary", "Origin")?;
    Ok(response)
}
