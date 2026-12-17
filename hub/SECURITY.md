# DK7 Hub Security Policy

## Current release boundary

The current DK7 Hub release is a public catalogue and read-only API. It does not accept user uploads, run submitted code, install applications, or distribute uploaded APK/EXE packages. Do not add public upload or execution routes until the review pipeline below is implemented and independently tested.

## Threat model and controls

- Treat every upload, filename, archive, image, game bundle, document and URL as untrusted.
- Never execute an uploaded file on the API Worker, web server, CI runner, or developer workstation.
- Keep new submissions private and quarantined by default. A successful scan is not automatic proof that a file is safe.
- Enforce authentication, email verification, per-user quotas, per-IP throttling, CSRF protection for cookie sessions, and server-side authorization on every write.
- Validate file signatures (magic bytes), not just extensions or browser-provided MIME types.
- Reject path traversal, archive bombs, nested archives beyond strict limits, oversized files, malformed packages and unsupported formats.
- Generate random object keys. Never use a user-provided path as a storage key.
- Keep uploads on a separate origin from the Hub UI and API. Never serve executable or user HTML content from the same origin as the authenticated application.
- Use short-lived, single-purpose upload URLs. The browser must never receive storage credentials.
- Do not render user HTML, SVG, Markdown or rich text without strict sanitization and a restrictive sandbox.
- Escape all text in templates and use parameterized SQL statements.
- Keep secrets out of source control, client JavaScript, logs and public API responses.

## Required upload review pipeline before launch

1. Authenticate the submitter and verify ownership/consent.
2. Enforce extension allowlists, file-size limits, archive expansion limits and rate limits.
3. Upload to a private quarantine bucket with no public read access.
4. Compute SHA-256 and record immutable metadata.
5. Run antivirus scanning in an isolated, disposable scanner environment with no production credentials and no network egress.
6. Run format-specific static checks: APK package/signature inspection, Windows PE metadata checks, archive inspection, HTML/JavaScript linting and dependency/license checks.
7. Optionally perform dynamic analysis only in a purpose-built disposable sandbox. Never run submitted binaries on a production Worker or CI runner.
8. Apply policy checks and human moderation. Quarantine suspicious, encrypted, malformed, unknown or flagged files.
9. Publish only approved artifacts through a separate download origin with safe content headers, checksums, clear publisher identity and a report/withdrawal process.
10. Re-scan on new threat intelligence and provide takedown, rollback and incident-response procedures.

A clean antivirus result is not a guarantee. Unknown files remain quarantined. Store pages must show publisher, version, supported platform, permissions, SHA-256, scan time and review status. Do not claim Play Store, App Store or Microsoft Store certification.

## Game and web-app isolation

- Prefer browser games built from reviewed static assets.
- Run user-created games on a separate origin in a sandboxed iframe with minimum permissions; do not grant same-origin access, top navigation, popups, downloads, camera or microphone by default.
- Apply a restrictive Content Security Policy and disable service workers for untrusted content.
- Do not allow arbitrary user JavaScript to execute with Hub credentials or access Hub APIs.

## Release gates

- Rust dependency audit and reproducible release build.
- Automated tests for CORS, method restrictions, authorization, SQL injection resistance, XSS escaping, file validation and rate limiting.
- Secret scanning and dependency update automation.
- Backup/restore test for D1 before enabling user-generated content.
- Security review and abuse-report workflow before public registration, comments, uploads or downloads are enabled.

## Reporting

Report suspected vulnerabilities privately to the repository owner. Do not publish exploit details or user data. Include the affected page/API, impact and safe reproduction notes.
