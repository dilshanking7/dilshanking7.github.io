# DK7 Hub — Product Roadmap & Release Gates

## Phase 0 — Public discovery and guest play

- [x] Portfolio entry point and bright/light responsive Hub
- [x] Public project catalogue with search and category filter
- [x] No-login guest Memory Match browser game
- [x] Save guest best score locally on the current device
- [x] 3D pointer tilt and animated card hover interactions
- [x] Rust read-only API source, D1 catalogue and security headers
- [x] Creator security schema migration applied to D1
- [x] Pinned Wrangler CLI deployment workflow and post-deploy smoke tests
- [ ] Deploy Worker and pass API smoke tests

## Phase 1 — Complete public catalogue

- Add app/game detail pages with publisher, category, version, platform, changelog and review status.
- Add public APK/EXE/web download links only for reviewed assets.
- Public visitors can download approved files without creating an account.
- Add reports, takedown process, moderation queue and public status labels.

Release gate: every download must have publisher, version, checksum, review status and a takedown path.

## Phase 2 — Secure creator accounts

D1 schema groundwork is in place: auth identities, one-time challenges, hashed sessions, rate-limit buckets and audit events.

Implementation still required:
- Turnstile widget and server-side Siteverify validation for signup/login.
- Email magic-link delivery or a vetted OAuth provider.
- Verify email before enabling publishing.
- Secure, HttpOnly, SameSite cookies; store only hashed session tokens.
- Short session lifetime, rotation, revocation and logout-all-sessions.
- CSRF protection, exact origin checks and server-side authorization.
- Per-email and IP-derived rate limits, resend cooldowns and abuse audit logs.
- Suspended account handling and least-privilege admin moderation.

No public signup/login endpoint should be enabled before the complete flow passes tests. Turnstile is one layer, not a guarantee that all bots or attacks are stopped.

## Phase 3 — Creator publishing and uploads

- Account required for app, game, blog and site publishing.
- Public browsing and public approved downloads remain no-login.
- Uploads go to private quarantine only; never directly to public storage.
- Verify file signatures, MIME, size, archive expansion, paths and SHA-256.
- Scan in a disposable isolated environment with no production credentials or network egress.
- Require human moderation before publication.
- Add quota, request limits, report/takedown and audit trail.

Release gate: no unreviewed upload is publicly addressable; no submitted code executes in the Hub origin or API Worker.

## Phase 4 — Browser games and saved history

- Guest games run without login in a restrictive sandboxed iframe from a separate origin.
- Guest progress stays local to the browser.
- Signed-in players can sync progress through the game_progress table.
- Apply CSP, sandbox flags and permissions policy; prevent games from reading Hub cookies/storage or navigating the parent page.

Release gate: isolation tests prove game content cannot access Hub session or privileged APIs.

## Phase 5 — Blogs, ideas and community

- Author drafts, previews, publish/unpublish and edit history.
- Sanitize Markdown output; never render raw user HTML.
- Comments and idea submissions require verified accounts and rate limits.
- Moderation, spam controls, reporting and account suspension.

## Free-tier and cost policy

- Keep current public catalogue and guest game lightweight.
- No R2 or paid product activation without explicit approval and cost review.
- If private quarantine storage is unavailable, keep uploads disabled rather than using an unsafe public bucket or repository.

## Immediate next action

Run **Actions → Deploy DK7 Hub Rust API → Run workflow**. The workflow now installs pinned Wrangler v4 explicitly, builds the Rust Worker from hub/backend, deploys, then tests the live API. Share only the failed step's sanitized error if it fails.
