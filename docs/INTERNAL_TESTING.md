# Internal team testing — release readiness

## Environment

| App | Required configuration |
|---|---|
| Backend | `NODE_ENV=production`; `CORS_ORIGIN` contains the exact user/admin app origins |
| ConviaUi | `VITE_API_BASE_URL` points to the intended backend environment |
| ConviaAdmin | `VITE_API_BASE_URL` points to the same backend environment |

Use dedicated test accounts, provider sandboxes and test assets. Never use production customer identity documents, real seed phrases or real payment credentials during QA.

## Authentication

1. Test email signup: OTP delivery, OTP verification, password creation and authenticated landing.
2. Test phone signup: OTP delivery, OTP verification and the session returned by the backend.
3. Test email/password login, logout, expired sessions and public invoice resume after login.
4. Confirm Google and Apple sign-in are not offered.
5. Confirm no local/demo authentication path grants access.

## Profile and KYC

1. Confirm Recently used profile shortcuts remain available.
2. Confirm users without a saved avatar see the branded Convia default avatar and no upload control.
3. Nigeria Basic: choose NIN or BVN, enter the 11-digit number, legal name and date of birth, capture face and review.
4. Nigeria Top: verify that the backend-reported Basic identity type determines the opposite required identity number.
5. Other countries: check government identity document, proof-of-address upload and face capture.
6. Confirm both Basic and Top limits are displayed only when supplied by the backend.
7. Until the tier-aware identity, secure upload and face/liveness routes are deployed, confirm there is no KYC submission or fabricated approval.

## Wallet and money movement

1. Seed supported chains, tokens and provider test accounts in the backend.
2. Confirm deposit/receive addresses and minimums come from the authenticated wallet API.
3. Test send, internal transfer, withdrawal, swap, on-ramp and off-ramp with sandbox/test funds.
4. Verify fees, quotes, limits, PIN prompts, idempotent retries and server-authoritative status transitions.
5. Test pending, processing, failed, reversed and unknown outcomes; never interpret an uncertain response as completed.
6. Confirm local-payment settlement remains unavailable while its backend route is disabled.
7. Confirm Dollar Vault remains unavailable until its backend routes exist.

## Services, rewards and notifications

1. Seed supported bill providers and test airtime, data, electricity and TV payment flows.
2. Confirm country policy applies to both normal service routes and legacy service deep links.
3. Verify reward tasks, badges, referral code and counts against backend responses; malformed responses must show errors, not empty success states.
4. Claim a test reward and verify points only update after an explicit successful backend response.
5. Verify inbox count, mark-read, delete and notification preference failures are visible and retryable.

## Support and public payments

1. Test the AI support agent with read-only account and transaction questions.
2. Test transaction attachment and reconciliation; only explicit backend success may be shown as completed.
3. Create a human support case, attach an allowed file, reply and close the case.
4. Open a public invoice preview while signed out, then sign in and resume the pending payment.
5. Verify payment status is read from the backend and cannot be fabricated by the browser.

## Cross-device and accessibility release gate

Run the full application on:
- Small and large Android phones, including safe-area behavior.
- iPhone Safari/WebView safe areas.
- Tablet and desktop breakpoints.
- Light and dark themes.

For each, check:
- No horizontal overflow, clipped dialogs, hidden primary actions or overlapping bottom navigation.
- Keyboard-only navigation, visible focus, logical focus order and usable form labels.
- Screen-reader names, headings, status/error announcements and dialog focus management.
- Reduced-motion preference, browser zoom and text scaling.
- Loading, empty, unavailable, malformed-response, retry and offline states.

## Known backend/product dependencies

- Tiered KYC identity verification, document upload and face/liveness endpoints are not implemented; KYC submission stays disabled.
- Avatar upload has no authenticated media route; the Convia default avatar remains in use.
- TOTP/MFA enrollment UI is not wired.
- Forgotten transaction-PIN reset has no verified recovery route.
- Email/SMS notification delivery is not configured; channel controls remain unavailable where appropriate.
- Local-payment settlement returns HTTP 503; keep it unavailable.
- Dollar Vault routes do not exist; no balances or actions are shown.
- Daily login streak rewards were retired by the backend (HTTP 410) and must not be reintroduced as a local counter.
- Native biometric unlock is not available in the browser build.

## Automated checks

Run:

```sh
npm ci
npm run test:source-contracts
npm run build
```

The source-contract suite protects important no-fake-data and access-control invariants. The production build bundles the application. Neither replaces full TypeScript type-checking, end-to-end tests, cross-device visual QA or assistive-technology testing. Record the tested commit and results before release approval.
