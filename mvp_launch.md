# FretCheat MVP Launch Readiness

**Audit date:** 2026-12-25
**Decision:** Not ready for a paid launch. The tool suite builds locally, but the current production deployment does not serve the new tool routes, and billing/entitlement security is not production-safe.

## Verified in this audit

- `npm run build` and `npm run lint` pass on the local worktree.
- `bun install --frozen-lockfile` passes after synchronizing `bun.lock` with the router dependency. Use Bun as the canonical package manager unless a separate npm lockfile and clean-install path are intentionally maintained.
- The SPA rewrite is configured to serve client routes while excluding `/api/`.
- Vercel Production has `GEMINI_API_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` configured. No Stripe payment-link or server-side Stripe variables were listed.
- A pre-push probe of `https://www.fretcheat.app` returned `200` for `/`, but `404` for `/fretsolo`, `/fretsheet`, `/frettuner`, and `/fretwalk`. `GET /api/youtube/analyze` returned `405`, as expected for its POST-only handler. Recheck the tool routes after the deployment triggered by this push.
- No automated test files or CI workflow were found. The build reports a main JavaScript chunk of about 772 kB minified (about 246 kB gzip), above Vite's 500 kB warning threshold.
- The live YouTube-analysis POST was not called; it can incur third-party usage charges.

## P0 — Required before accepting payments

- [ ] **Choose the MVP billing scope.** Either keep paid checkout disabled for the free launch, or finish the secure paid flow before showing live pricing and purchase calls to action.
- [ ] **Use server-verified entitlements.** `readProUnlocked()` currently treats `?checkout=success` as proof of payment and stores Pro status in browser local storage. Remove this success-shaped client grant; derive access from a verified server/webhook-backed account state. Remove or guard preview-unlock controls in production.
- [ ] **Close Supabase privilege escalation.** The `profiles own update` RLS policy allows a user to update their own profile row, including `plan` and Stripe identifiers. Restrict user updates to safe columns; only trusted server-side code should write entitlement and billing fields.
- [ ] **Protect the lifetime counter RPC.** `decrement_founding_lifetime()` is `SECURITY DEFINER`; revoke execution from public/anonymous/authenticated roles and grant it only to the trusted service role. Reserve lifetime capacity atomically to prevent concurrent checkout sessions from overselling.
- [ ] **Deploy billing endpoints on Vercel.** Checkout, portal, and webhook handlers currently live in Express `server.js`; the Vercel function tree contains only YouTube analysis. Add deployable Vercel functions (or move the server to a supported host) and verify the production webhook signature and event delivery.
- [ ] **Unify checkout identity.** The purchase modal signs in with Firebase and redirects to Stripe Payment Links, while the server checkout/webhook and saved-account schema use Supabase identity. Use one verified account identity end-to-end and associate each Checkout Session with that user.
- [ ] **Complete subscription lifecycle handling.** Make webhook processing idempotent and reconcile subscription updates, cancellations, failed/unpaid invoices, refunds/disputes, and lifetime purchases. Verify access changes against Stripe test-mode events before enabling live prices.
- [ ] **Configure Stripe only after the flow is ready.** Production currently has no `VITE_STRIPE_PAYMENT_LINK`, `VITE_STRIPE_ANNUAL_PAYMENT_LINK`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, or price IDs. Define final prices/currency, cancellation/refund policy, tax handling, and support contact before provisioning Live products.

## P1 — Required for a dependable public MVP

- [ ] **Verify the deployed tool routes.** After Vercel finishes deploying the pushed commit, directly load and refresh `/`, `/fretsolo`, `/fretsheet`, `/frettuner`, and `/fretwalk`; confirm SPA fallback works and no route renders a blank page.
- [ ] **Exercise the YouTube flow in Production.** With a public test video, verify the configured Gemini model, metadata fetch, analysis response, invalid/private video errors, timeout behavior, and generated sheet. Add durable rate limits/quotas: the current per-IP in-memory map is not reliable across serverless instances and can reset on cold starts. Set provider spending limits and monitor usage.
- [ ] **Align saved-sheet behavior with its claims.** Saved FretSheets currently use browser local storage, while account copy and the Supabase schema imply cloud saving. Implement account-backed persistence and test cross-device retrieval, or clearly describe the current local-only behavior.
- [ ] **Validate account setup.** Verify Supabase OAuth redirect URLs, Firebase Google provider/domain authorization, account creation, callback handling, logout/session expiry, and RLS using separate test accounts. Confirm the two providers cannot silently create unrelated user identities.
- [ ] **Add automated checks.** Establish one CI workflow that installs from the canonical Bun lockfile, runs type-check/build, and adds focused tests for route rendering, YouTube URL validation, sheet generation, and entitlement decisions. Add browser-level smoke coverage for navigation, tuner microphone permission, clipboard paste, poster exports, and FretWalk audio/playback/export.
- [ ] **Publish legal and privacy information.** Add reviewed Terms, Privacy, refund/cancellation, and support information. Explain microphone use, local audio handling, third-party YouTube/Gemini processing, and account data retention before collecting personal data or payment.
- [ ] **Fix per-route metadata.** `/fretsolo` currently inherits studio metadata/canonical URL, while the new standalone tool routes use the root document metadata. Set route-accurate title, description, canonical, and social preview metadata.
- [ ] **Run a responsive/accessibility pass.** Check narrow mobile layouts, keyboard navigation, visible focus, modal focus/escape behavior, reduced motion, screen-reader labels, and permission-denied states on current desktop and mobile browsers.
- [ ] **Reduce initial JavaScript.** Split FretSolo and other independent tool routes out of the main chunk; review heavy dependencies and measure a real mobile load before launch.
- [ ] **Verify operations.** Add monitoring/alerts for API errors, Gemini spend/rate limits, auth failures, Stripe webhook delivery, and deployment health. Confirm backups and recovery for Supabase data.

## Release checklist

- [ ] P0 billing and database controls are resolved, or paid functionality is deliberately disabled for the MVP.
- [ ] Production routes return `200` on direct navigation and refresh after deploy.
- [ ] CI, automated checks, and browser smoke tests pass from a clean lockfile install.
- [ ] YouTube analysis, auth, tuner, FretSheet exports, and FretWalk playback are manually exercised in production-like conditions.
- [ ] Legal/privacy copy, support path, and production monitoring are live.
- [ ] Confirm the deployment commit and rollback procedure before announcing launch.
