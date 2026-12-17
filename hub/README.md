# DK7 Hub

DK7 Hub lives inside the existing portfolio repository at https://dilshanking7.github.io/hub/. The portfolio root remains the canonical personal website.

## Working now
- Responsive project catalogue at /hub/
- Search by project name, category, tags and description
- Category filtering
- Project cards link to public project websites
- Static catalogue in frontend/projects.json
- AI-readable documentation at /llms.txt and /hub/llms.txt
- Machine-readable public profile at /ai-profile.json

## Rust API
The API is a Rust Cloudflare Worker compiled to WebAssembly with workers-rs.
It exposes GET /api/health, /api/profile, /api/projects, /api/apps, /api/blogs, /api/ideas, /api/games and /api/sites.

D1-backed endpoints are read-only and only return published/public records. Authentication and public write endpoints are not enabled yet; adding them without secure sessions, abuse controls and moderation would put user data and the database at risk.

## Cloudflare resources
- D1 database: dk7-db
- D1 database ID: 2591226b-4894-41cb-a946-f02ebf66089b
- R2 is not configured and is not needed for the current static catalogue or read-only API.

## Deploy the Rust Worker
From the repository root:
1. cd hub
2. rustup target add wasm32-unknown-unknown
3. npx wrangler deploy

The Wrangler build command installs worker-build and compiles the Rust backend. The first deployment requires a Cloudflare login and Wrangler. Use the Cloudflare account that owns dk7-db. Do not enable paid products or billing to deploy this read-only Worker.

After deployment, Cloudflare will provide a workers.dev URL. Put that URL in hub/frontend/config.js as window.DK7_API_BASE, then commit and push the config change. The static catalogue remains usable if the API is not configured.

## Local build check
From the repository root:
cargo check --manifest-path hub/backend/Cargo.toml --target wasm32-unknown-unknown

## Free-tier and safety rules
- No R2 requirement.
- No paid service or billing activation without explicit approval.
- No public user-generated writes until authentication, rate limiting, spam controls, moderation and data deletion flows are implemented.
- Keep private user data out of public endpoints.


## GitHub Actions deployment
A manual deployment workflow is provided at `.github/workflows/dk7-hub-deploy.yml`. Before running it, add these repository Actions secrets:
- `CLOUDFLARE_API_TOKEN`: Cloudflare API token with Workers Scripts: Edit and D1: Read permissions for the account that owns `dk7-db`.
- `CLOUDFLARE_ACCOUNT_ID`: the Cloudflare account ID that owns `dk7-db`.

Never paste the API token into source files, issues or chat. Then open GitHub Actions, select **Deploy DK7 Hub Rust API**, and choose **Run workflow**. Deployment is manual so missing credentials cannot cause repeated failed deployments.

## Initial database content
The D1 database contains a non-login public creator record and four published project catalogue records. No password, session or private user information is stored. Dropping AI remains marked in development in the static portfolio catalogue.
