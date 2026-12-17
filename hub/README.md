# DK7 Hub

DK7 Hub lives inside the existing portfolio repository at https://dilshanking7.github.io/hub/. The portfolio root remains the canonical personal website.

## Current release status

**Frontend:** Static catalogue is implemented and remains usable without the API. It includes a bright/light responsive design, project search, category filtering and links to public projects.

**Database:** Cloudflare D1 database dk7-db has the schema and initial seed data applied. Current verified records: 1 public creator record and 4 published projects. Blogs, games, creator sites, ideas and comments have tables but no public records yet.

**API:** Rust / WebAssembly Worker source is in the repository, but the Worker has not yet been deployed to the connected Cloudflare account. The static site therefore remains the available experience until the deployment steps below are completed.

**Security checks:** The first GitHub Actions run completed successfully for the Rust dependency advisory audit and Gitleaks secret scan. A second set of formatting, WebAssembly compilation, frontend syntax and post-deploy API smoke checks has now been added; wait for the latest workflow run before treating those checks as passed.

## Working now

- Responsive project catalogue at /hub/
- Search by project name, category, tags and description
- Category filtering
- Project cards link to public project websites
- Static catalogue in frontend/projects.json
- AI-readable documentation at /llms.txt and /hub/llms.txt
- Machine-readable public profile at /ai-profile.json
- D1 schema and seed records for the initial owner and four projects

## Rust API

The API is a Rust Cloudflare Worker compiled to WebAssembly with workers-rs. It exposes GET /api/health, /api/profile, /api/projects, /api/apps, /api/blogs, /api/ideas, /api/games and /api/sites.

D1-backed endpoints are read-only and only return published/public records. Non-GET methods are rejected. Browser requests are restricted to the portfolio origin by CORS/origin checks. This is not authentication and does not prevent direct non-browser reads of public data. Do not put private data in these tables' public fields.

## Cloudflare resources

- D1 database: dk7-db
- D1 database ID: 2591226b-4894-41cb-a946-f02ebf66089b
- R2 is not configured and is not needed for the current static catalogue or read-only API.
- No paid service or billing should be activated for this release.

## Deploy the Rust Worker — your next action

The deployment workflow is manual. It builds the Rust Worker, deploys it, then runs a smoke test against the health/profile endpoints and verifies that untrusted origins and write methods are rejected.

1. Open the repository's **Settings → Secrets and variables → Actions**.
2. Confirm a repository secret named CLOUDFLARE_API_TOKEN exists. Never paste the token into chat, code or a public issue.
3. The token must be scoped to the Cloudflare account that owns dk7-db and have Workers Scripts: Edit and D1: Read permissions.
4. Open the repository's **Actions** tab.
5. Select **Deploy DK7 Hub Rust API** in the left sidebar.
6. Click **Run workflow** on the main branch and confirm.
7. Wait for every step, especially **Verify deployed API and security boundaries**, to show green.
8. If it fails, open the failed step and share only the error text. Do not share secret values or screenshots that reveal tokens.

After a successful run, the API should be available at https://dk7-hub-api.dropping-ai.workers.dev. The frontend config already points to that address. Open https://dk7-hub-api.dropping-ai.workers.dev/api/health; it should return JSON with ok: true and database_connected: true.

## CI checks

The security workflow checks Rust formatting, WebAssembly compilation, frontend JavaScript syntax, Rust dependency advisories and accidentally committed secrets. The deployment workflow adds API smoke tests after deployment.

## Local build check

From the repository root:

~~~powershell
cargo fmt --manifest-path hub/backend/Cargo.toml --all -- --check
cargo check --manifest-path hub/backend/Cargo.toml --target wasm32-unknown-unknown
node --check hub/frontend/app.js
node --check .github/scripts/dk7-hub-smoke.mjs
~~~

## Product and safety boundaries

The current release is a read-only public project directory, not yet a full app store or creator social network. Accounts, publishing, uploads, downloads, APK/EXE hosting, comments and browser-game execution are not enabled.

Before enabling creator uploads, the platform needs authenticated submissions, rate limits and quotas, a private quarantine store, file signature and archive validation, malware scanning in an isolated environment, human moderation, takedown/reporting, checksums and a separate download origin. Uploaded code must never execute on the Hub origin or inside the API Worker. A malware scanner result is not a guarantee that a file is safe.

See ROADMAP.md for the phased product plan and release gates.

## Initial database content

The D1 database contains one non-login public creator record and four published project catalogue records: Smart Janta, JustYou, Deen-e-Islam and IndiaSite. No password or session is stored for the seed owner. Dropping AI remains marked in development in the portfolio catalogue.
