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


## Phase 6 — Analytics, community and creator workspaces (implementation added; deploy verification pending)

- [x] Privacy-first anonymous page-view collector and D1 analytics tables.
- [x] Owner-only analytics summary endpoint with page and daily aggregates.
- [x] Instrument portfolio, Hub, login, creators, blog, games, community and creator workspace pages.
- [x] Publish a privacy notice describing analytics and account/community data.
- [x] Add a light professional dashboard with separate profile, publishing, messaging, analytics and moderation pages.
- [x] Add profile display-name and bio editing API.
- [x] Add developer community feed with text posts, optional HTTPS project links, likes and comments.
- [x] Add rate limits and CSRF checks for community mutations.
- [x] Add website project submissions with pending-review state and owner moderation actions.
- [x] Add a browser-side Android Studio WebView project ZIP generator with HTTPS-only navigation and Safe Browsing configuration.
- [ ] Deploy the latest Worker and run live API smoke tests for analytics, community, profile, project submissions and moderation.
- [ ] Run real browser tests for feed posting, comments, likes and cross-session messaging.
- [ ] Add abuse reporting and moderation tools for community posts/comments.

## Phase 7 — Native app builds and public file distribution

- [x] Generate a downloadable Android Studio source project from a website URL.
- [ ] Build APK/AAB in an isolated Android build pipeline.
- [ ] Configure app signing and secure key custody.
- [ ] Enable private R2 quarantine after storage/billing configuration is confirmed.
- [ ] Scan uploads in an isolated environment; require human review before public release.
- [ ] Publish approved APKs with checksums, versions, release notes and takedown controls.
- [ ] Add user-facing download history and project release management.

The generated Android ZIP is source code only. It is not a signed APK and does not automatically publish a binary. Keep binary uploads/downloads disabled until the release pipeline and quarantine controls pass their release gates.

- [x] Add sandboxed browser Code Studio with HTML/CSS/JavaScript editing, local drafts and project ZIP export.
- [x] Deploy latest Worker source directly through Cloudflare content upload; latest deployment is at 100% traffic and all existing Worker bindings/secrets remain present.
- [ ] Complete external browser E2E checks after GitHub Pages finishes publishing the latest static pages.


## Phase 8 — Account continuity and notifications

- [x] Secure login cookie extended to 30 days; closing a browser does not sign the user out.
- [x] Record login provider, timestamp and browser user-agent in persistent history.
- [x] In-app notifications and optional Resend email alerts.
- [x] Alerts for community likes/comments, messages, collaboration requests and project review results.
- [x] Blog likes with author notification.
- [ ] Verify real browser persistence and Resend delivery.


## Phase 9 — Email delivery observability

- [x] Store Resend delivery result per notification (sent, sender rejected, disabled, not configured, failed).
- [x] Show email delivery status beside each in-app notification; don't imply an email was sent when Resend rejects it.
- [ ] Verify a sender domain in Resend and set RESEND_FROM to that domain before sending to all users. Current sender is onboarding@resend.dev, a test sender with recipient restrictions.
