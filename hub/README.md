# DK7 Hub

DK7 Hub is the public discovery and creator platform inside the portfolio repository: https://dilshanking7.github.io/hub/

## Current release

- Public project browsing does not require an account.
- Search and category filtering work in the static catalogue.
- A built-in Memory Match browser game can be played without login.
- Guest best score is saved in local browser storage on that device only.
- Public project links are open to visitors. Approved downloadable files will also be public without login.
- Creator registration, publishing, file uploads, APK/EXE downloads and cloud-synced game history are not enabled yet.

## Current catalogue

The static catalogue includes Smart Janta, JustYou, Deen-e-Islam, IndiaSite and Dropping AI (in development). The game arcade currently contains one built-in guest-play demo. The D1 database has one seed creator and four published app records.

## Cloudflare resources

- D1 database: dk7-db
- D1 ID: 2591226b-4894-41cb-a946-f02ebf66089b
- Worker name: dk7-hub-api
- Worker URL: https://dk7-hub-api.dropping-ai.workers.dev
- R2 is not configured. Do not enable paid services or billing for this release.

## Deploy the JavaScript Worker

The Worker now uses the native JavaScript runtime with D1. The pinned Wrangler workflow validates the Worker, deploys it, and runs post-deploy smoke tests.

1. In GitHub repository **Settings → Secrets and variables → Actions**, confirm a repository secret named CLOUDFLARE_API_TOKEN exists.
2. The token must have Workers Scripts: Edit and D1: Read on the account that owns dk7-db.
3. Never paste the token into chat or commit it into the repository.
4. Open GitHub **Actions → Deploy DK7 Hub Rust API**.
5. Choose the main branch and click **Run workflow**.
6. Confirm the Rust build, deployment and **Verify deployed API and security boundaries** steps all pass.
7. If it fails, share only the failed step's error text, with all secrets hidden.

The workflow checks the health and profile endpoints, D1 connectivity, anonymous session lookup, origin rejection, unauthenticated publishing rejection, credentialed CORS and security headers. A successful deployment is not assumed until this workflow is green.

## Creator account security foundation

Migration `0002_creator_security_foundation.sql` has been applied to D1. It adds tables for identity providers, one-time auth challenges, hashed sessions, rate-limit buckets, upload quarantine metadata, moderated download assets, game progress and audit events. User rows now have email verification and account status fields.

These are database foundations only. The Worker now implements Google OAuth, email magic links, Turnstile verification, secure sessions, logout, blog drafts/publishing and developer conversation APIs. Provider credentials and the Turnstile widget still need to be configured before real sign-in can work. See [AUTH_SETUP.md](./AUTH_SETUP.md). Do not advertise account creation as available until real provider sign-in passes live tests.

Implemented account flow:
- Cloudflare Turnstile verified server-side for signup/login and other abuse-sensitive actions.
- Email magic-link verification (or a vetted OAuth provider); no plaintext password storage.
- Short-lived, hashed, revocable sessions in Secure, HttpOnly, SameSite cookies.
- CSRF protection, strict origin checks, per-email and per-IP-derived rate limits, resend cooldowns and audit events.
- Suspended accounts cannot publish or upload; role checks happen server-side on every write.

A CAPTCHA alone cannot stop every bot or a determined attacker. Server-side validation, rate limiting, email verification and authorization are all required.

## Upload, review and downloads

Uploads remain disabled. When implemented, files must first enter private quarantine, pass size and signature validation, archive/path checks and isolated malware scanning, then human moderation. Only approved assets become public downloads. A scanner result is not a guarantee of safety.

Public approved downloads will not require a visitor account. Publishing and managing those downloads will require a verified creator account.

## Games and history

- Guest play is open.
- Guest score/history is currently stored locally in that browser.
- An account will allow game progress to sync across devices after login is implemented.
- Submitted games will run on a separate origin in a restrictive sandboxed iframe, never in the Hub page's origin.

## Product roadmap

See [ROADMAP.md](./ROADMAP.md) for phases, security release gates and the next implementation steps.

## Community messaging

D1 now includes conversations, direct messages, user blocks and content reports. The Worker supports message requests, accept, send, read and block endpoints. A complete messaging interface, report-review dashboard and message rate limits remain release tasks.
