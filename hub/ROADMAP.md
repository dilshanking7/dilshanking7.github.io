# DK7 Hub — Product Roadmap & Release Gates

## Phase 0 — Public foundation (current)

- [x] Hub entry point in the portfolio
- [x] Light/bright responsive catalogue
- [x] Static project cards, search and category filter
- [x] D1 schema and initial public project seed
- [x] Rust API source with read-only routes
- [x] GET-only policy, origin allowlist and response security headers
- [x] Dependency audit and secret scanning workflow
- [x] Post-deploy API smoke test script
- [ ] Deploy the Rust Worker and pass the smoke test
- [ ] Confirm live Hub page and API health from a real browser

## Phase 1 — Reliable catalogue

- Add app detail pages with publisher, category, version, platform, release date and changelog.
- Add clear status labels: verified publisher, reviewed, pending review, archived.
- Add filters for web apps, Android, Windows and games.
- Add report/takedown process and an admin moderation queue before public submissions.
- Add pagination and strict response-size limits to catalogue endpoints.
- Add a lightweight public status page and operational error logging.

Release gate: every listed item must have a valid publisher, working destination, clear version/status and report path.

## Phase 2 — Accounts and creator profiles

- Implement secure account registration and email verification.
- Use short-lived sessions, secure HttpOnly cookies, CSRF protection and session revocation.
- Add password hashing using a modern password-hashing algorithm; never store plaintext passwords.
- Add per-account rate limits, login abuse controls and account recovery.
- Add public creator profiles with private-by-default account settings.
- Add admin roles with least privilege and an audit log.

Release gate: authorization tests must prove users cannot edit another creator's profile or content.

## Phase 3 — Blogs and ideas

- Draft, preview, edit, publish and unpublish workflows.
- Markdown sanitization; never render raw user HTML.
- Spam controls, rate limits, reporting and moderation.
- Pagination, search and safe metadata generation.

Release gate: stored content is escaped/sanitized and private drafts never appear in public API responses.

## Phase 4 — Games

- Accept only reviewed web-game bundles initially.
- Serve games from a separate origin, never from the Hub origin.
- Run each game in a sandboxed iframe with the minimum permissions required.
- Disable top navigation, popups, downloads and same-origin privileges by default.
- Use a strict Content Security Policy and a restrictive permissions policy.
- Provide a report/takedown path and manual review.

Release gate: test that game code cannot read Hub cookies/storage, navigate the parent page or call privileged APIs.

## Phase 5 — APK, EXE and creator uploads

- Do not accept executable uploads until a private quarantine and review pipeline exists.
- Authenticate the publisher and apply file size, account quota and request rate limits.
- Allowlist formats and verify file signatures/magic bytes; extension checks alone are insufficient.
- Reject path traversal, malformed archives, nested archive bombs and oversized expanded content.
- Compute SHA-256 checksums and preserve publisher/version metadata.
- Scan files in a disposable isolated environment with no production credentials and no network egress.
- Add manual moderation, user reports, takedown, re-scan and audit trails.
- Serve approved downloads from a separate origin with safe content headers.
- Never run submitted APK, EXE, scripts or game code on the Worker, GitHub runner or Hub origin.

Release gate: a clean antivirus result is only one signal, not a safety guarantee. Every download needs review status, publisher identity, version and checksum.

## Free-tier and cost policy

- Keep the initial catalogue static + D1 + Workers.
- Do not enable R2 or any paid product without explicit approval and a clear cost review.
- Avoid promising unlimited storage, uploads or traffic on free tiers.
- If free storage is insufficient, keep uploads disabled rather than storing files in an unsafe workaround.

## Current user action

The next required action is to manually run **Actions → Deploy DK7 Hub Rust API → Run workflow** after confirming the CLOUDFLARE_API_TOKEN repository secret exists with the documented permissions. Do not send the token in chat.
