# Profile, account, and security API coverage

Backend route source was checked on 25 December 2026. Treat route handlers and service behavior as authoritative; older frontend integration notes may be stale.

## Implemented against live API

| UI / flow | Backend contract |
|---|---|
| Current profile | `GET /profiles/me` |
| Public profile fallback | `GET /profiles/:username` |
| Edit legal name and bio | `PATCH /profiles/me` |
| Sign out | `POST /auth/logout` |
| Active sessions | `GET /security/:userId/sessions` |
| Revoke an individual session | `DELETE /security/:userId/sessions/:sessionId` |
| Transaction PIN status / set / change | `GET /security/:userId/transaction-pin/status`, `POST/PUT /security/:userId/transaction-pin` |
| Anti-phishing code | `GET /security/:userId/anti-phishing-code` |
| Withdrawal whitelist entries | `GET/POST/DELETE /security/:userId/withdrawal-whitelist` |
| KYC media upload | `POST /compliance/:userId/kyc/upload` |
| Legacy KYC document upload/submission and status | `POST /compliance/:userId/kyc/upload`, `POST /compliance/:userId/kyc/submit`, `GET /compliance/:userId/kyc`; this is not the new tier-aware contract. |
| Notification channel preferences | `GET/PUT /notifications/:userId/preferences`; In-app and push preferences are exposed. Email/SMS controls stay unavailable because backend delivery providers are unconfigured. |
| Referral code | `GET /referrals/:userId/code` |

The profile endpoint returns the authenticated user's email, profile fields, freeze state, and KYC name-lock status. Login also returns the username; phone OTP verification may not return all profile fields, so the profile endpoint remains the source of truth.

## Unavailable or incomplete — do not simulate

| Feature | Current state | Required contract before enabling |
|---|---|---|
| Phone-only profile initialization | Phone OTP verification creates a user/session but does not create a `UserProfile` row. `GET /profiles/me` and `PATCH /profiles/me` return not-found until a profile exists. | Backend must create the profile during phone verification or add an authenticated profile-bootstrap route. |\n| Change email / phone | No complete authenticated account-linking/change flow is exposed in the profile UI. The email verification send service currently returns 503 because delivery is not configured, and verification does not bind a new email address to the account. | Verified add/change flow, actual email delivery, ownership checks, OTP challenge, session/security-change policy, and recovery behavior. |
| Username change | Username is registration-time only. | Authenticated rename endpoint with uniqueness and reserved-name validation. |\n| Nigeria NIN/BVN-only verification | KYC submission requires a document image URL and selfie image URL; the backend does not accept NIN/BVN verification payloads. | Dedicated identity-provider contract with validation, consent, status, and audit semantics. |
| Avatar upload | Profile PATCH accepts an HTTPS `avatarUrl`; no avatar media-upload endpoint exists. The edit screen displays the saved image but does not offer a fake local upload. | Authenticated image upload, file validation, private/public storage policy, and persisted URL contract. |
| Forgotten transaction PIN reset | Set/change routes exist, but there is no verified forgotten-PIN reset or recovery endpoint. Users must know the current PIN to change it. | Add a secure identity/re-authentication and step-up verification recovery contract before exposing a reset option. |
| Two-factor authentication | Backend MFA endpoints exist, but enrollment, QR/secret handling, confirmation, challenge, recovery, and disable flows are not connected end-to-end. The control remains unavailable. | Complete tested TOTP enrollment and login/step-up challenge contract. |
| Biometric unlock | No native device-bound credential enrollment or server session policy is connected. | Native secure storage/device binding and server-side session policy; never store biometric secrets in app storage. |
| Email/SMS notification delivery | Preference rows can be stored, but backend email and SMS notification channels are unconfigured stubs. The UI keeps these controls unavailable. | Configure and verify delivery providers, failure handling, and security-event delivery before enabling. |\n| Event-specific login/transaction alerts | Channel-level preferences are live; event-specific alert controls are not. | Event-specific preference schema and enforcement. |
| Whitelist enforcement status | List/add/remove are live. The UI does not infer that adding an address means enforcement is enabled. | Authenticated policy/status contract describing whether enforcement is active and how changes affect withdrawals. |
| NIN/BVN-only verification | The backend KYC submit route requires a document image URL and selfie image URL; it does not accept NIN/BVN verification payloads. The Nigeria NIN/BVN-only path is not enabled. | Dedicated identity-provider contract with validation, consent, status, and audit semantics. |
| International proof of address | Existing address endpoints are not connected to the KYC tier workflow and do not provide the document upload, validation, recency policy, review state, or tier-upgrade contract required by the UI. | Integrate proof-of-address media and review into international Basic/Top KYC; return supported document types, recency rules, and required upgrade actions from backend policy. |
| Privacy visibility controls | `PUT /profiles/me/privacy` exists; no UI is connected. | Confirm read semantics and provide a persisted, server-loaded setting. |
| API key management UI | Backend list/create/revoke endpoints exist; no user-facing screen is connected. | Secure one-time secret display, confirmation, revocation, and recovery UX. |
| Saved payment cards | Bank-account APIs exist; there is no card vault API. | A compliant provider-backed card-tokenization contract. Do not store card data locally. |
| Display currency preference | Current picker persists in local device storage. It does not yet persist `preferredCurrency` through `PATCH /profiles/me`. | Load and save the account preference, with an explicit device-vs-account precedence rule. |
| Theme preference | Theme selection is currently controlled by app-level state; account-level persistence is not confirmed. | Persist and load `themePreference` through the profile API or clearly document device-only behavior. |

## Security and behavior rules

- A failed PIN-status request must never be interpreted as “PIN not set.” The PIN flow blocks changes until the server status can be loaded.
- A session disappears from the UI only after the backend confirms revocation.
- Whitelist entries are not described as enforced unless the backend policy confirms enforcement.
- The tiered KYC UI currently holds selected files and selfie preview in component memory only. It does not upload or submit identity data. Do not connect it to the legacy document-only submit endpoint; use the tier-aware media and verification contract in `docs/BACKEND_KYC_TIERS_SPEC.md`.
- Notification preference rows absent from the database are treated by the backend as enabled. The Settings UI mirrors that default and writes preferences using the documented `{ channel, enabled }` request.
- Keep unsupported controls absent or visibly unavailable. Never use a local toggle to imply a security setting was saved.
