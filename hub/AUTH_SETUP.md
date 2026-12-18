# DK7 Hub Authentication Setup

The Worker code supports Google OAuth and email magic links. Public account creation remains unavailable until the required provider configuration is added and the live callback tests pass.

## Google sign-in

1. Open Google Cloud Console → APIs & Services → Credentials.
2. Create OAuth client ID → Web application.
3. Add this exact Authorized redirect URI:
   `https://dk7-hub-api.dropping-ai.workers.dev/api/auth/google/callback`
4. Add the Client ID and Client Secret to the Cloudflare Worker **dk7-hub-api** → Settings → Variables and Secrets:
   - `GOOGLE_CLIENT_ID` (secret or variable)
   - `GOOGLE_CLIENT_SECRET` (secret)
5. Keep the OAuth consent screen in Testing until the app's consent configuration is reviewed and ready for public use. Add only the required scopes: openid, email, profile.

## Turnstile

1. In Cloudflare Dashboard → Turnstile, create a widget for `dilshanking7.github.io`.
2. Use Managed mode.
3. Add:
   - `TURNSTILE_SITE_KEY` as a Worker variable.
   - `TURNSTILE_SECRET_KEY` as a Worker secret.

The Worker validates the response with Cloudflare Siteverify; client-side completion alone is not trusted.

## Email magic links

1. Create/verify a sending domain in Resend.
2. Add these Worker settings:
   - `RESEND_API_KEY` as a Worker secret.
   - `RESEND_FROM` as a variable, using the verified sender, e.g. `DK7 Hub <noreply@your-verified-domain.example>`.
3. Do not use a made-up sender domain. Resend must have verified it.

## Session and security notes

- OAuth uses state and PKCE.
- Email tokens are random, stored only as SHA-256 hashes, expire after 10 minutes and are single-use.
- Sessions are random, stored only as hashes, expire after 7 days and are revocable.
- Cookies are Secure, HttpOnly for the session, SameSite=None for cross-origin GitHub Pages ↔ Worker requests.
- Mutating requests require exact Origin and a double-submit CSRF token.
- The Worker rate-limits sign-in email requests by IP-derived bucket.
- Never commit provider secrets or paste them into public source code or chat.

## Deploy and verify

After setting the provider values, run GitHub Actions → **Deploy DK7 Hub API** → Run workflow. The workflow checks JavaScript syntax, deploys the Worker, and runs health, D1, CORS, anonymous-session and unauthenticated-write smoke tests.

A green deployment workflow proves the API and security boundary checks only. Complete Google and email sign-in using real test accounts before announcing account creation publicly.

## Not yet enabled

User file uploads, app packages and game bundles remain disabled. They require private R2 quarantine, file validation, isolated scanning and a moderation process. Public downloads should be enabled only for approved assets. The database and API include conversation requests, accept/block controls and message routes; the full messaging UI and moderation dashboard still need to be completed.
