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
- [x] Implement JavaScript Worker and API smoke-test coverage
- [x] Deploy Worker and pass API smoke tests (GitHub Actions run 50239087438 passed on 2026-12-18)

## Phase 1 — Complete public catalogue

- Add app/game detail pages with publisher, category, version, platform, changelog and review status.
- Add public APK/EXE/web download links only for reviewed assets.
- Public visitors can download approved files without creating an account.
- Add reports, takedown process, moderation queue and public status labels.

Release gate: every download must have publisher, version, checksum, review status and a takedown path.

## Phase 2 — Secure creator accounts

- [x] Implement Google OAuth authorization-code flow with state and PKCE.
- [x] Implement email magic-link flow with single-use hashed tokens.
- [x] Add server-side Turnstile Siteverify validation.
- [x] Add hashed, revocable seven-day sessions and logout.
- [x] Add CSRF token and strict origin checks for writes.
- [x] Add IP-derived sign-in rate limiting.
- [x] Add creator dashboard and blog draft/publish API.
- [x] Configure Google, Resend and Turnstile credentials in Cloudflare Worker.
- [ ] Complete real Google and email sign-in E2E tests.
- [ ] Add per-email rate limiting, session rotation and admin moderation.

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

- [x] Add blog draft/publish endpoint.
- [x] Add conversation requests, accept, direct messages and user blocks at API level.
- [x] Add D1 content-report storage.
- [ ] Build full messaging inbox and conversation UI.
- [ ] Add blog editing, preview, revision history and safe Markdown rendering.
- [ ] Add report-review moderation dashboard, spam controls and message rate limits.

## Free-tier and cost policy

- Keep current public catalogue and guest game lightweight.
- No R2 or paid product activation without explicit approval and cost review.
- If private quarantine storage is unavailable, keep uploads disabled rather than using an unsafe public bucket or repository.

## Immediate next action

Provider credentials are present in the Cloudflare Worker and the automated deployment + API/security smoke test passed on 2026-12-18. Next release gate is browser-based end-to-end verification of Google OAuth and Resend magic-link sign-in, including session persistence with third-party cookies. Do not mark authentication production-ready until both flows are completed in a real browser.
