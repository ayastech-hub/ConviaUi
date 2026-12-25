# Convia UI production-readiness plan

Status: Session 1 still requires final acceptance; Sessions 2–4 implementation complete; Session 5 source-level implementation complete and CI passed; manual release QA gates remain open  
Target branch: `chore/uiux-production-readiness`  
Base branch: `main`  
Base commit: `a194c9c6d3f4b464fc5dd6f18c0f7fbab0d12fd5`

This work is split into five ordered implementation sessions. Each session must leave the app in a truthful state: a feature either uses a real backend contract or is visibly unavailable. No mock balances, simulated transactions, generated wallet addresses, fake authentication, or client-side success fallbacks are permitted.

## Product and authentication decisions

- Google and Apple sign-in are intentionally excluded for security reasons. Do not restore them or add placeholder social-auth buttons.
- Email signup uses the backend email OTP send/verify routes, followed by account registration.
- Phone signup uses the backend phone OTP send/verify routes. Successful phone verification returns the session tokens and creates/resolves the user; it does not require a password.
- Provider on-ramp orders require a real email address. Phone-only accounts must add and verify an email before creating those orders; the frontend must never synthesize one.
- A successful signup requires a successful OTP verification response. Missing, unavailable, or failing OTP endpoints must fail closed.
- Never report a payment, withdrawal, swap, bill, or other money movement as successful based on client-side calculations or optimistic state.

## Five implementation sessions

### Session 1 — Security and transaction correctness
Priority: P0. Do this before visual polish.

- Remove every path that treats a failed/missing backend call as success.
- Require successful email OTP verification before account creation.
- Treat provider-pending payments as processing, not completed; prevent a second submission while the first result is unresolved.
- Make PIN/OTP flows fail closed and align client validation with the backend contract.
- Remove interactive controls that only change local state while implying a persisted security setting.
- Fix route guards and public invoice access without losing the invoice during sign-in.
- Add strict TypeScript checking and a production build gate.

Acceptance: no money or authentication flow can advance to a success state without authoritative server confirmation.

### Session 2 — Shared UI foundation
Status: implementation complete; production build passed for the final application-code commit. Cross-device visual, keyboard, and screen-reader QA remains in Session 5.

- [x] Establish neutral monochrome light/dark theme tokens and high-contrast neutral selected-filter treatment.
- [x] Add shared action button, form field, amount field, search field, searchable select, filter chip, status badge, inline alert, empty state, loading state, page shell, and page header primitives.
- [x] Replace the custom confirmation overlay with the accessible Radix sheet primitive; preserve async busy and failure behavior.
- [x] Prevent nested interactive elements in shared list rows.
- [x] Make the toast context fail clearly when its provider is missing; keep one mounted toast host.
- [x] Document component usage, accessibility, responsive, and no-mock rules in docs/DESIGN_SYSTEM.md.
- [x] Migrate History search, empty state, and page header to shared primitives.
- [x] Make legacy ScreenHeader delegate to canonical PageHeader while preserving its existing API and layout spacing.
- [x] Migrate expiry preset controls to high-contrast FilterChip and remove nested interactive controls from the date picker.
- [x] Migrate request-link loading, transaction receipt status, and unavailable Vault layout to shared primitives.
- [x] Migrate the request-link page heading to `PageHeader`.
- [x] Migrate History type, status, and date filters to the shared high-contrast `FilterChip`; active filters remain visually selected even when their menus are closed.
- [x] Migrate the custom service-payment amount field to `AmountField`.
- [x] Migrate the profile form-field component to shared `FormField`, `Input`, and `Textarea` primitives.
- [x] Migrate About, Help Center, Rates, Notifications, Receive, Deposit, Withdraw, On-ramp, Off-ramp, Swap, Request Money, Rewards, Giveaway, and Token Detail page headings to `PageHeader` (including the Notifications selection-action slot).
- [x] Migrate payout bank selection to the shared searchable select, using only banks returned by the supported-country API; standardize the account-number field and save action with shared form/button primitives.
- [x] Migrate Notifications, Request Money, and Rewards segmented filters to the shared high-contrast `FilterChip`.
- [x] Migrate Settings groups to `ListSection`, rows to `ListRow`, and the Settings panel heading to `PageHeader`; trailing toggles now sit outside navigation buttons, removing nested interactive controls.
- [x] Migrate slippage preset filters and custom percentage input to shared FilterChip/Input primitives.
- [x] Migrate receive-request amount entry to the shared AmountField.
- [x] Migrate Help Center search to the shared SearchField.
- [x] Migrate Help Center search and primary support CTA to shared SearchField and AppButton.
- [x] Migrate session revocation to ConfirmSheet; failed revocation keeps the confirmation open.
- [x] Migrate password update actions and labeled password fields to AppButton, FormField and the shared Input.
- [x] Migrate Notifications empty state to EmptyState.
- [x] Remove the hardcoded three-day rewards streak; backend explicitly retires daily-login rewards with HTTP 410.
- [x] Remove silent empty-list/zero-points fallbacks on Rewards API failures and show a retryable error instead.
- [x] Migrate reward task claims and overview actions to the shared AppButton.
- [x] Remove the unused local-only saved-card context and provider; payout bank accounts continue to use backend API data.
- [x] Use shared loading states for reward tasks and achievements; do not show an empty-state message while the initial request is pending.
- [x] Migrate Settings list rows to the shared ListRow contract and remove an obsolete prop.
- [x] Migrate the remaining identified common page headers and search controls in support, legal, account setup, token pickers, currency selection, and service-plan selection to `PageHeader` and `SearchField`.
- [x] Migrate service-plan price bands to the high-contrast shared `FilterChip`.
- [x] Keep feature-specific network, asset, and payout selectors on their own data-aware picker components while using shared input, button, and sheet primitives; do not force unlike contracts into one generic dropdown.
- [x] Retain `ScreenHeader` only as a compatibility wrapper around `PageHeader`; no second header implementation remains in that wrapper.
- [x] Review the remaining common search, header, filter, and selector patterns; migrate repeated patterns and retain feature-specific selectors only where their data or interaction contracts differ.
- [x] Complete Session 2 source-level acceptance checks and production build validation. The final application-code commit `d454275e2e1525d6ea059f81aec5f986f2ed53d3` passed GitHub Actions run `51807410038`.
- [x] Keep browser/device visual, keyboard, and screen-reader validation in Session 5; no such QA is claimed as completed here.

PIN and OTP entry consolidation is intentionally owned by Session 3 so the authentication/security flows can be unified as one coherent change.

Acceptance: common repeated patterns use one canonical implementation and identified existing call sites are migrated. Source review and production build are complete; visual, keyboard, and assistive-technology validation remains a Session 5 release gate.

### Session 3 — Account, profile, security, and onboarding
Status: implementation complete; corrected profile, avatar, and tiered KYC UI passed the latest production bundle build at commit `094129976192c14e2d343dce4882aad7ab2e49d9` (run `51816913940`). Full TypeScript, automated, and visual/device QA remain release gates.

- [x] Rework the profile identity hierarchy to show the account display name and handle clearly.
- [x] Preserve the Recently used shortcuts, including default navigation shortcuts when no local recent history exists. These are navigation links, not fabricated activity or transaction records.
- [x] Make profile loading failures visible and retryable instead of silently presenting an empty form.
- [x] Keep profile-photo upload unavailable until a backend upload route exists; show the Convia default avatar consistently for users without a saved photo.
- [x] Consolidate signup OTP into one accessible, paste-ready six-digit input.
- [x] Consolidate PIN entry into one accessible input with a segmented visual indicator, shared by PIN setup and money-action challenges.
- [x] Make PIN status checks fail closed. A status error must not be interpreted as an unset PIN; retry is required before setting/changing it.
- [x] Route Account Setup PIN actions through the Security Center PIN flow instead of a second set-only implementation.
- [x] Correct notification preference loading and persistence to match the live array response and `{ channel, enabled }` PUT contract. Mirror the backend default of enabled when no preference row exists.
- [x] Implement separate Nigerian and international KYC journeys: Nigeria Basic uses one of NIN/BVN plus legal name, date of birth and live selfie; Nigeria Top requires the opposite identity number. International verification uses government ID, proof of address and live selfie. Final submission remains disabled until the tier-aware backend contract is deployed.
- [x] Reconcile profile/security API coverage in `docs/PROFILE_API_GAPS.md` and define the required tier-aware KYC contract in `docs/BACKEND_KYC_TIERS_SPEC.md`.
- [x] Complete account/profile/security route audit, including phone-only profile initialization, email linking, MFA, whitelist enforcement status, notification delivery providers, account-level preference persistence, and missing tiered KYC routes/limits.
- [x] Validate restored Recently used shortcuts, Convia default avatars, the dedicated Nigerian three-step flow, international proof-of-address flow, both-tier limits requirement, and stable international Top-tier requirement keys with the latest CI production build (run `51816913940`, commit `094129976192c14e2d343dce4882aad7ab2e49d9`). Full TypeScript type-checking, automated tests, and browser/device visual QA remain release gates.

Acceptance: no security preference appears enabled unless its authoritative state is loaded and persisted. Unsupported features remain unavailable, and missing profile/security contracts are documented rather than simulated.

### Session 4 — Wallet, money movement, and services
Status: implementation complete; production bundle passed at commit `96410f8810a462a53dd2812982f1c855f598e887` (run `51816618304`). Full TypeScript, automated, and visual/device QA remain Session 5 release gates.

- [x] Deposit and receive require an exact asset/network address; remove generic chain-family fallback and blank QR generation.
- [x] Reject unsupported chain names instead of defaulting them to Ethereum; show only registry networks the strict resolver recognizes.
- [x] Show minimum deposits and confirmation counts only when the backend returns them.
- [x] Withdrawal and internal transfer use stable idempotency keys, no fabricated transaction IDs, and explicit unknown/reversed outcomes.
- [x] Swap execution uses a stable quote idempotency key, requires an authoritative completed response, removes optimistic portfolio mutation, and blocks repeat submission after an uncertain outcome.
- [x] On-ramp and off-ramp use backend fiat limits and quotes; remove hardcoded fallback limits, 1:1 FX, and fixed off-ramp fee calculations.
- [x] Ramp screens distinguish completed, processing, failed, manual-review, reversed, and unknown outcomes. Country/currency is taken from the account profile/policy, not a guessed NG/NGN default.
- [x] Bill payment providers are loaded from the backend for the selected country/service. Require a live provider and a wallet asset with an available balance before payment.
- [x] Bill payments, invoices, and internal money actions preserve idempotency across retries and block duplicate submission when status is uncertain.
- [x] Transaction history preserves processing, unknown, failed, reversed, and completed statuses; it no longer invents USD values or timestamps.
- [x] Local payment settlement stays unavailable while the backend returns HTTP 503; client-estimated payment amounts are hidden.
- [x] Record backend requirements and recovery gaps in `docs/SESSION4_BACKEND_CONTRACTS.md`.
- [x] Complete the source audit for the Session 4 money flows and validate the application bundle with CI (run `51816618304`).

Acceptance: every money journey is server-authoritative, idempotent where required, and has a recoverable pending/unknown state.

### Session 5 — Remaining product surfaces and release QA
Status: source-level implementation complete; source-contract checks and production build passed GitHub Actions run `51820261610` at commit `eca548896ec06ba3760cb897ff300569ec06b23b`. Manual browser/device, keyboard, screen-reader and end-to-end release gates remain open.

- [x] Make platform maintenance status fail closed; an unavailable or malformed public status response no longer means the platform is healthy.
- [x] Remove the guessed Nigeria fallback from regional feature policy. Use the country returned by the profile/account session and block protected flows when no verified country/policy is available.
- [x] Apply the regional feature gate to the legacy Services route so it cannot bypass the current utility-screen gate.
- [x] Derive the Home notification badge from the notifications API instead of passing a hardcoded zero.
- [x] Treat malformed notification list/preferences responses as errors, and stop swallowing partial failures when marking all notifications read.
- [x] Remove the unused direct-message/payment prototype and scripted local support-chat prototype, including sample conversations, hardcoded balances and a simulated confirmed payment. Keep the backend-backed AI support agent and human case workflows.
- [x] Make support transaction lookup failures visible; a missing transaction list is not shown as an empty successful result.
- [x] Require explicit backend `ok === true` before showing deposit reconciliation or confirmed support-tool actions as complete.
- [x] Remove fabricated giveaway claims/remaining amounts and swallowed list/detail/cancellation errors. Reuse the same idempotency key when a claim is retried with the same code.
- [x] Remove superseded generic KYC components and their misleading local success/review copy after the Nigeria/international KYC flow replaced them.
- [x] Update Help Center guidance for email/phone signup, Nigeria NIN/BVN verification, international proof of address, Basic/Top limits and the current Pay navigation.
- [x] Remove unqualified instant-settlement and instant-swap marketing claims from Explore, Pay and Home promotional copy; label sample giveaway-card values as preview-only.
- [x] Restore browser zoom support on mobile and keep decorative product accents consistent with the monochrome design direction.
- [x] Replace stale architecture documentation with the current feature/domain structure and support/KYC ownership.
- [x] Add dependency-free Node source-contract regression checks and run them in GitHub Actions before the production build.
- [x] Harden rewards task/badge/referral response validation, avoid invented zero referral counts, and require explicit successful reward-claim confirmation.
- [x] Respect operating-system reduced-motion settings and add a consistent visible keyboard-focus outline for custom controls.
- [x] Keep selected KYC identity documents as browser File objects rather than expanding them into unnecessary base64 strings while backend upload is unavailable.
- [ ] Complete responsive visual QA on small/large Android, iPhone safe areas, tablet and desktop, in both light and dark themes.
- [ ] Complete keyboard-only and screen-reader checks for navigation, forms, dialogs, status updates and error recovery.
- [ ] Add/run end-to-end journeys for signup/login, public invoice resume, PIN, deposit, withdrawal, swap, bill payment and payment-status reconciliation. Source-contract checks are not substitutes for E2E.
- [ ] Complete the full TypeScript type-check and browser runtime audit. The current production build workflow only bundles the application.
- [ ] Re-run the complete audit against the release candidate and resolve all remaining P0/P1 issues.

Acceptance: all visible actions are functional or explicitly unavailable; no demo state can be mistaken for real account or financial data. Session 5 source changes may be considered implemented, but the product is not release-approved until every manual and automated release gate above passes.

## Post-session refinement — KYC, support, cache and feedback

The following source refinements were added after the five-session pass; they do not close Session 1 acceptance or manual release QA:

- KYC camera now guides the user through looking forward, turning left, turning right, and smiling before capturing one final still image. This is a guided sequence only, not face tracking or proof of liveness. Provider-backed liveness and presentation-attack detection remain mandatory backend dependencies.
- Support Centre now opens on a dedicated help hub with a prominent support-assistant entry, issue categories, searchable support requests, clear request tracking, and a separate new-case flow. The existing AI assistant and human case APIs remain the only support channels exposed.
- Query cache retention is extended to reduce repeated full-screen loading when users revisit screens. Service catalogue prefetch now derives country from the authenticated profile and skips the warm-up when country is unavailable; it no longer guesses Nigeria.
- Toasts are positioned above the mobile navigation on phones and at the top-right on larger screens, with accessible error announcements.

These changes require a fresh CI run and visual/device QA before acceptance. The face movement prompts must not be described as verified liveness until the backend/provider returns an authoritative result.

## Backend dependency register

The following items are not ready for production use. Do not simulate them. Keep them disabled or absent until the backend owner confirms the route, request/response schema, authorization, and error semantics. Backend routes were checked against the connected `coviaBackend` main branch on 25 December 2026.

| Feature | Frontend evidence / current gap | Required backend contract before enabling |
|---|---|---|
| Phone-only profile initialization | Phone OTP verification creates a user and session but does not create a `UserProfile` row. `GET /profiles/me` and `PATCH /profiles/me` then return not-found, so the frontend cannot complete names/username. | Backend must create a profile during phone verification or expose an authenticated profile-bootstrap route with validated name/username fields. Keep profile editing unavailable until then. |
| Email linking for phone-only accounts | No complete account-linking flow exists. The current email verification send service returns HTTP 503 because delivery is not configured, and verification only marks the current user email as verified; it does not bind a new email. On-ramp provider orders require a real email. | Implement delivery and a secure authenticated add/verify/change-email contract before exposing the flow or allowing phone-only accounts to create provider orders. Never synthesize an email address. |
| Avatar upload | No authenticated avatar media-upload route exists. All profile surfaces use the Convia default avatar when no saved photo URL exists; upload remains unavailable. | Add an authenticated avatar upload contract with file validation, storage policy, moderation/abuse handling, and persisted URL. |
| Tiered KYC — Nigeria | Current KYC endpoint accepts generic document+selfie submissions only; it cannot validate NIN/BVN or determine which identity source was used at Basic tier. | Implement Nigeria Basic with one of NIN/BVN and Nigeria Top with the opposite identity source, plus identity-provider, DOB/name, face/liveness, consent, status, and audit handling. See `docs/BACKEND_KYC_TIERS_SPEC.md`. |
| Tiered KYC — international | Current KYC endpoint does not connect government ID, proof of address, selfie, country policy, and tier progression. | Implement international identity-document + proof-of-address + selfie submission and backend-defined Top upgrade requirements. See `docs/BACKEND_KYC_TIERS_SPEC.md`. |
| Basic/Top KYC limits | Current KYC response does not return both tiers' account limits. | Return both tiers' limits with currency, scope, amount, and period/unit metadata; enforce limits on every relevant backend money route. |\n| Two-factor enrollment | Backend routes exist (`/auth/mfa/enroll`, `/auth/mfa/confirm`, `/auth/mfa/verify`, `/auth/mfa/disable`), but the frontend enrollment/challenge flow is not wired. | Implement the complete TOTP enrollment and verification UX; keep the current menu item unavailable until that flow is complete. |
| Biometric unlock preference | Local toggle was removed; native device authentication and persisted device binding are not wired. | Device-bound biometric capability and server-side session policy; never store biometric secrets in the app. |
| Forgotten transaction PIN reset | Backend supports set/change but has no verified reset/recovery endpoint. | Require secure identity re-authentication and step-up verification before exposing a reset option. |
| Login/transaction event alert preferences | Backend supports channel-level notification preferences, but the UI does not have event-specific login/transaction preference contracts. | Confirm event-specific preference schema before exposing separate toggles. Channel-level preferences remain in Settings. |
| Email/SMS notification delivery | Backend email and SMS notification channels are unconfigured stubs even though channel preference endpoints exist. The UI keeps both controls unavailable. | Configure and verify the delivery providers, then enable these controls only after delivery tests pass. |
| Local-payment settlement | Backend `/local-payments/settle` currently returns HTTP 503 while the real provider integration is disabled. | Keep the payment sheet unavailable until the provider is connected and the backend route is enabled; never substitute a client-side settlement. |
| Dollar Vault | Frontend API helpers refer to `/vault/*`, but the current backend route tree has no Vault routes. The old screen showed hardcoded demo balances and activity. | Implement and deploy the Vault balance, quote, execution, and activity routes; until then show an unavailable state and no balances/actions. |
| Daily login streak rewards | Backend `/rewards/:userId/daily-login` explicitly returns HTTP 410 (`daily_login_removed`). The previous UI displayed a hardcoded three-day streak. | Removed the hardcoded streak and retired client API helper. Do not re-enable unless the backend owner deliberately restores a real streak contract. |

The wallet backend already exposes authenticated wallet address and deposit-info routes; use those server-returned addresses only. The address whitelist list/add/remove operations already call the security API module; retain those server-backed operations. The screen-level enable/enforcement state must be derived from the backend's actual policy contract, not a local toggle. Notification channel preferences also have live backend GET/PUT routes; keep those channel-level settings separate from event-specific security alerts.

## Mock and demo policy

- No mock settings, demo-mode switch, fake account, sample balance, sample transaction, deterministic wallet address, offline fake response, or mock-success path may be exposed in a production build.
- Do not silently fall back to mock data when the API is unavailable. Show a recoverable error or an unavailable state.
- Remove stale README instructions that tell developers to force mock mode or use demo credentials.
- If isolated fixtures are needed for automated tests, keep them under test-only paths and never import them into production application code.
- Any existing mock-only UI should be removed from the rendered application. If retained temporarily for developer reference, keep it unreachable and mark it clearly as non-production; do not leave a clickable setting.
- Do not delete backend-independent display metadata (for example, chain names or icons) merely because it is static. Static presentation metadata is not a mock financial value.

## Comment and documentation standard

- Remove obsolete, conversational, speculative, and implementation-history comments while touching code.
- Keep only comments that explain a non-obvious invariant, security constraint, provider/backend contract, or intentional temporary limitation.
- Use concise production/developer comments with a ticket or backend dependency reference where available.
- Do not leave comments that claim a feature is live when its route is missing.
- Document every temporarily unavailable feature in the backend dependency register above and in the relevant component/API boundary.

## Implementation tracking

- [x] Create an isolated improvement branch.
- [x] Remove client-side success fallback from local payments.
- [x] Require successful email OTP verification before signup.
- [x] Remove Google/Apple sign-in UI and its fake navigation handler; these providers remain intentionally excluded.
- [x] Wire phone signup to the existing backend phone OTP send/verify routes; successful verification establishes the session.
- [x] Remove local-only security toggles and show unsupported controls as unavailable.
- [x] Remove local-success fallbacks from password changes and session revocation.
- [x] Remove hardcoded Dollar Vault balances/activity and disable the Vault screen until backend routes exist.
- [x] Disable LocalPaymentSheet settlement by default while the backend route returns HTTP 503.
- [x] Remove synthetic email/name values from on-ramp provider requests; require a real account email.
- [x] Keep public invoice preview accessible to signed-out visitors.
- [x] Make OTP paste, confirmation dialogs, alerts, and PIN submission safer.
- [x] Fail closed on country/account feature gates: show a loading state while policy is fetched and block access with an unavailable message if no policy can be verified; never render the protected screen during the check.
- [x] Remove hardcoded withdrawal minimum fallbacks; require a verified backend minimum and a current network fee quote before allowing the on-chain withdrawal flow to continue.
- [ ] Complete the full source-level audit for any remaining mock/demo UI and executable mock fallbacks. The unused direct-message/payment and scripted local support-chat prototypes were removed; the remaining `src/shared/data/mockData.ts` is a legacy-named domain-types file. Continue reviewing all remaining feature-level fallback branches before marking this complete.
- [ ] Complete Session 1 acceptance checks.
- [x] Complete Session 2 source migrations and acceptance checks; production build passed on the final application-code commit. Cross-device visual, keyboard, and screen-reader QA remains in Session 5.
- [x] Complete Session 3 and Session 4 implementation in order.
- [x] Complete Session 5 source-level changes and add source-contract CI checks; manual release QA remains open.
- [ ] Run full TypeScript type-checking, end-to-end tests, and device/browser QA. The source-contract regression suite and production bundle are separate checks and do not replace these gates.

## Session 2 changes already applied

- Added the shared monochrome token direction and documented component standards.
- Continued Session 2 migrations in Help Center, Settings, session revocation, password update actions, and Notifications empty state.
- Removed mock-mode environment flags from all tracked env files, removed the empty mock deposit collection, and changed development/example API defaults to localhost so local development cannot accidentally target production.
- Migrated the swap slippage selector, receive-request amount input, and Help Center search to shared primitives.
- Added canonical AppButton, FormField, AmountField, SearchField, FilterChip, StatusBadge, InlineAlert, EmptyState, LoadingState, PageShell, and PageHeader components.
- Migrated ConfirmSheet to the Radix sheet primitive, shared action buttons, and persistent inline errors.
- Updated ListRow so its action button and trailing control are separate interactive elements.
- Migrated History search, empty state, and header; expiry preset controls; request-link loading; receipt status; and unavailable Vault layout.
- Made ScreenHeader a compatibility wrapper around PageHeader so existing screens share the same heading implementation.
- Kept ToastProvider as the single mounted toast host and removed its silent no-op fallback when the provider is missing.

## Session 1 changes already applied

- Local-payment settlement no longer falls back to a client-side quote as payment success. Pending provider results stay pending; uncertain settlement results block resubmission until the user checks history.
- Email signup now fails closed if sending or verifying OTP fails.
- Pending withdrawal, bill, and on-ramp states no longer use the completed/success icon.
- On-ramp payment reconciliation no longer guesses success by matching a similar amount in generic transaction history; it requires an exact order ID/reference and an authoritative credited status.
- Security switches that were only local React state are no longer interactive. PIN status lookup failure no longer routes the user into PIN setup.
- Critical alerts persist until dismissed; confirmation sheets remain open while async confirmation is running.

## Validation limits

A source edit or GitHub commit is not proof of a successful build or runtime behavior. Record the exact checks actually run for each session. Do not mark a session complete until its acceptance criteria pass.
