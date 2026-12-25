# Profile, account, security, and KYC API coverage

Backend route source was checked on 25 December 2026. Route handlers and service behavior are authoritative; proposed contracts below are not live endpoints.

## Implemented against current backend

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
| Legacy KYC media upload / submission / status | `POST /compliance/:userId/kyc/upload`, `POST /compliance/:userId/kyc/submit`, `GET /compliance/:userId/kyc`; this is not the new tier-aware KYC contract. |
| Notification channel preferences | `GET/PUT /notifications/:userId/preferences`; in-app and push are exposed. Email/SMS delivery remains unavailable because providers are unconfigured. |
| Referral code | `GET /referrals/:userId/code` |

The profile endpoint returns the authenticated user's email, profile fields, freeze state, and KYC name-lock status. Email is the only active account contact/identifier; username is used for Convia user discovery and P2P requests.

## Unavailable or incomplete — do not simulate

| Feature | Current state | Required contract before enabling |
|---|---|---|
| Change email | No complete authenticated email-change flow is exposed. Email verification delivery is unconfigured and verification does not bind a new email address. | Verified email-change flow, actual delivery, ownership checks, OTP challenge, security-change policy, and recovery behavior. Phone is not an active account identifier. |
| Username change | Username is registration-time only. | Authenticated rename endpoint with uniqueness and reserved-name validation. |
| Avatar upload | No authenticated avatar media-upload endpoint exists. Profile surfaces use the Convia default avatar when no saved avatar URL exists. | Add authenticated upload, file validation, storage policy, moderation/abuse handling, and persisted URL. |
| Tiered KYC — Nigeria | Current KYC submit route accepts document and selfie URLs only. It does not validate NIN/BVN numbers or record which identity source was used for Basic. | Implement Nigeria Basic (NIN or BVN) and Nigeria Top (the opposite identity source), including identity-provider validation, DOB/name matching, face/liveness checks, consent, status, and audit records. See `docs/BACKEND_KYC_TIERS_SPEC.md`. |
| Tiered KYC — international | Current KYC route does not connect government ID, proof-of-address media, country-specific policy, and tier upgrades into one workflow. | Implement international identity-document + proof-of-address + selfie submission, country-specific accepted documents/recency policy, and backend-defined Top-tier requirements. |
| KYC tier limits | Current KYC response does not provide authoritative Basic and Top account limits. | Return both tiers' limits from the authenticated KYC status response with currency, scope, amount, and period/unit metadata. Enforce the same limits on backend money routes. |
| KYC media purpose | Existing upload kinds are document, selfie, and utility; no opaque media-reference contract for the new international identity/address workflow is established. | Support identity-document, proof-of-address, and selfie media IDs with private storage, ownership checks, validation, retention, and malware scanning where available. |
| Forgotten transaction PIN reset | Set/change routes exist, but no verified reset/recovery endpoint exists. | Add secure identity re-authentication and step-up verification before exposing reset. |
| Two-factor authentication | Backend MFA endpoints exist, but enrollment, QR/secret handling, confirmation, challenge, recovery, and disable flows are not connected end-to-end. | Complete tested TOTP enrollment and login/step-up challenge UX. |
| Biometric unlock | No native device-bound credential enrollment or server session policy is connected. | Native secure storage/device binding and server-side session policy; never store biometric secrets in app storage. |
| Email/SMS notification delivery | Preference rows can be stored, but email and SMS channels are unconfigured stubs. | Configure and verify providers, failure handling, and security-event delivery. |
| Event-specific login/transaction alerts | Channel-level preferences are live; event-specific controls are not. | Event-specific preference schema and enforcement. |
| Whitelist enforcement status | List/add/remove are live. Adding an address does not prove enforcement is active. | Authenticated policy/status contract describing enforcement and withdrawal behavior. |
| Local-payment settlement | Backend `/local-payments/settle` returns HTTP 503 while the provider integration is disabled. | Enable only after provider connection and authoritative settlement reconciliation. |
| Dollar Vault | Current backend route tree has no Vault routes. | Implement and deploy balance, quote, execution, and activity routes before enabling. |
| Daily login streak rewards | Backend `/rewards/:userId/daily-login` returns HTTP 410 (`daily_login_removed`). | Do not re-enable unless the backend owner restores a real contract. |
| Privacy visibility controls | `PUT /profiles/me/privacy` exists; no UI is connected. | Confirm read semantics and provide persisted, server-loaded settings. |
| API key management UI | Backend list/create/revoke endpoints exist; no user-facing screen is connected. | Secure one-time secret display, confirmation, revocation, and recovery UX. |
| Saved payment cards | Bank-account APIs exist; there is no card vault API. | Provider-backed card tokenization. Never store card data locally. |
| Display currency preference | Current picker persists in local device storage, not through profile API. | Load/save account preference with explicit device-vs-account precedence. |
| Theme preference | Theme selection is app-level state; account-level persistence is not confirmed. | Persist and load `themePreference` or clearly document device-only behavior. |

## Dormant phone identity scope

Phone-number registration, phone OTP sign-in, account phone linking, contact-based Convia user matching, and phone-number recipient discovery are excluded from the active product. Their frontend reference code is isolated under `src/features/dormant/phone/` and must not be imported into production screens or API flows. Reconsider only after explicit product approval and a fresh privacy, enumeration, abuse, and account-recovery review. Phone numbers entered as third-party airtime/data beneficiaries or supported mobile-money payout destinations remain provider-specific payment details, not Convia account identifiers.

## Security and behavior rules

- A failed PIN-status request must never be interpreted as “PIN not set.”
- A session disappears from the UI only after the backend confirms revocation.
- Whitelist entries are not described as enforced unless backend policy confirms enforcement.
- The redesigned tiered KYC screen keeps final submission disabled. Selected identity numbers, documents, and selfie previews remain in component memory only; nothing is uploaded or submitted to the legacy endpoint.
- Do not connect the Nigeria identity-number flow to the legacy document-only KYC submit route.
- Show Basic and Top limits only when returned by the authenticated KYC response. Never estimate limits in the frontend.
- Email/SMS notification delivery remains unavailable until provider delivery and failure handling are verified.
- Keep unsupported controls absent or visibly unavailable. Never use a local toggle to imply a security setting was saved.
