# DK7 Hub

DK7 Hub is the public creator and discovery platform inside the portfolio repository.

Live site: https://dilshanking7.github.io/hub/

## Public beta status

- Public project catalogue, search and category browsing.
- Guest browser game and local guest score storage.
- Creator dashboard with profile, project publishing requests, analytics, messages, notifications and account settings.
- Community feed with posts, likes and comments.
- Google sign-in is deployed. The owner has confirmed a successful live sign-in test.
- Public Android website-to-app builder generates a native Android Studio source ZIP with app identity, launcher icon, brand colour, optional splash screen, navigation, screenshots and review metadata.

## Important limits — read before using

- The Android builder exports an Android Studio project ZIP, not a ready-made APK. Open it in Android Studio or use the included GitHub Actions Gradle workflow to compile a debug APK. A release APK/AAB must be signed by the app owner.
- Test the generated app on a real Android device before distributing it. Check login, file uploads, downloads, payments, external links and responsive layouts.
- APK compilation and physical-device testing are not represented as complete by the Hub's public-page checks.
- Public creator submissions are reviewed before catalogue publication. Uploaded game/app binaries and public package downloads are not enabled.
- Guest scores are stored only in the current browser. Cross-device game progress sync is not enabled.
- Email sending is not a launch dependency and is not advertised as an available feature.
- R2 storage is not configured or enabled.

## Cloudflare resources

- Worker: `dk7-hub-api`
- Worker URL: https://dk7-hub-api.dropping-ai.workers.dev
- D1 database: `dk7-db`

Do not enable R2 or other paid services as part of this release.

## Verification

The GitHub Actions workflows validate Worker/frontend syntax, public Pages routes, the public auth configuration, the Android builder's generated-source template, API security boundaries, and Worker deployment. A passing public launch check does not replace a real Android APK build or physical-device test.

## Security notes

- Never commit Cloudflare tokens, OAuth secrets, signing keys or passwords.
- Do not share Android signing keys. Keep release credentials private.
- CAPTCHA and rate limiting reduce abuse but cannot guarantee that bots or attackers are completely prevented.
- Report suspected security issues privately rather than posting credentials or personal data in community posts.

## Deployment

The Worker deployment workflow validates the Worker, deploys it with Wrangler and runs post-deploy health/security smoke tests. GitHub Pages publishes the static Hub pages from the repository's configured Pages branch.
