# DK7 Hub

DK7 Hub is being developed inside the existing Dilshan portfolio repository. The public entry point is `/hub/`; the portfolio root remains unchanged.

## Phase 1 foundation
- Cloudflare D1 database: `dk7-db`
- Cloudflare R2 bucket: `dk7-storage` (pending one-time R2 activation in the Cloudflare dashboard)
- Rust Worker API scaffold
- Static frontend shell
- D1 schema for users, apps, user sites, blogs, ideas, comments and games

## Free-tier policy
This project is configured for Cloudflare's free allowances only. Free allowances are limited, not unlimited. Do not enable paid plans, paid add-ons, or overage billing without explicit approval.

## Layout
- `frontend/`: static web app served at `/hub/`
- `backend/`: Rust Cloudflare Worker
- `shared/`: shared Rust models
- `schema.sql`: D1 schema
- `wrangler.toml`: Cloudflare bindings

## Local development
Install Rust, the `wasm32-unknown-unknown` target, and Wrangler. From this directory run:

```sh
cd backend
cargo check --target wasm32-unknown-unknown
```

Do not deploy until the R2 bucket is activated and the Worker bindings are verified.
