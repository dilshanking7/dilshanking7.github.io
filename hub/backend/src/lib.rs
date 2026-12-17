use worker::*;

#[event(fetch)]
pub async fn fetch(req: Request, env: Env, _ctx: Context) -> Result<Response> {
    let router = Router::new();
    router
        .get("/api/health", |_, _| {
            Response::from_json(&serde_json::json!({
                "ok": true,
                "service": "DK7 Hub API",
                "phase": 1
            }))
        })
        .get("/api/*path", |_, _| {
            Response::error("API route not implemented yet", 501)
        })
        .run(req, env)
        .await
}
