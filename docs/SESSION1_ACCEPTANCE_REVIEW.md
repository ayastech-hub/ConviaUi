# Session 1 — Security and transaction correctness acceptance review

**Review status: email-only identity scope accepted; technical verification pending.**  
**Branch:** `chore/uiux-production-readiness`  
**PR:** #1 (draft; do not merge during this review)

This checklist is the proposed acceptance gate for Session 1. Mark each item only after the described behavior is observed against a test/staging backend. A passing frontend bundle alone is not acceptance evidence.

## Authentication and session safety

- [ ] **Email signup — OTP send failure:** force the OTP delivery endpoint to fail or return unavailable. Signup must stop, show a recoverable error, and must not create an account/session.
- [ ] **Email signup — invalid/expired OTP:** submit an incorrect or expired OTP. Signup must not advance and must not establish a session.
- [ ] **Email signup — valid OTP:** complete the real backend OTP verification and account creation. Only the authoritative success response may establish the session.
- [x] **Phone-number authentication excluded:** email is the only active account identifier. Phone OTP UI/API and contact-discovery code are isolated under `src/features/dormant/phone/` and are not imported by active production flows. Backend route unregistration is proposed in [coviaBackend PR #2](https://github.com/ayastech-hub/coviaBackend/pull/2), which must be reviewed and merged before this exclusion is effective at the deployed API layer. This is an accepted product-scope decision, not a pending backend test.
- [x] **Phone-based P2P discovery excluded:** users are discovered and addressed by Convia username, QR, or payment link; no phone-number search, contact matching, or pay-by-phone recipient flow is exposed.
- [x] **Social sign-in excluded:** Google and Apple sign-in controls and handlers are absent by product/security decision. Do not reintroduce them as placeholders.
- [ ] **Session expiry/revocation:** expire or revoke a test session. The app must leave authenticated screens, clear protected access, and must not show success for an unconfirmed revocation.

Provider-specific beneficiary numbers used for airtime/data purchases or supported mobile-money payouts are not Convia account identifiers. They remain only where the external provider requires a destination number.

## Payment links and money movement

- [ ] **Public payment link:** open a valid public invoice while signed out. Its preview must load without requiring an authenticated session.
- [ ] **Payment link auth resume:** start Pay, sign in when requested, and confirm the same invoice/code is resumed rather than lost or replaced with a different invoice.
- [ ] **Local payment settlement unavailable:** confirm the backend settlement endpoint returns its unavailable response. The UI must keep settlement disabled/unavailable and must never convert a client quote or preview into payment success.
- [ ] **On-ramp reconciliation:** reconcile only with the exact provider order reference and authoritative backend credited status. Similar amount, asset, or timestamp matches must not be accepted.
- [ ] **Withdrawal / swap / bill pending states:** force pending, timeout, and unknown responses. The UI must show processing/unknown, prevent unsafe duplicate submission, and never show a completed state without backend confirmation.
- [ ] **Retry idempotency:** retry an uncertain money action using the same idempotency key where the operation contract requires it. The retry must not create a duplicate transaction.
- [ ] **Provider customer identity:** provider order creation must require a real account email where required. No generated/synthetic email or identity is allowed.

## Security controls and truthful settings

- [ ] **Transaction PIN status failure:** make PIN status lookup fail. The app must not treat the PIN as unset or route the user into setup.
- [ ] **PIN challenge failure/lock:** invalid, locked, and unavailable responses must remain explicit; no money action may continue after a failed PIN challenge.
- [ ] **Local-only security controls:** verify unsupported security preferences are disabled/unavailable rather than toggles that only change React state.
- [ ] **Whitelist enforcement:** saved addresses must not be described as enforced unless the backend returns the actual enforcement policy/state.
- [ ] **No mock success:** disconnect or fail the API for each affected journey. The app must show a recoverable error/unavailable state, not sample balances, fabricated transactions, or success fallbacks.
- [ ] **Critical alerts:** security/money alerts remain visible until dismissed where required; an async confirmation cannot close before its backend result is known.

## Evidence required to accept Session 1

For each item, record:
1. Test environment and backend build/version.
2. Test account/user identifier (use a non-production test account; do not paste secrets or identity numbers into this document).
3. Steps performed and observed result.
4. Screenshot/video or sanitized network trace where useful.
5. Pass/fail and any backend dependency.

**Acceptance rule:** The phone-auth and phone-discovery exclusions above are accepted product-scope decisions. The frontend and backend implementation PRs must both be reviewed before deployment. Session 1 as a whole remains pending until every other applicable test passes, all P0/P1 issues are resolved, and the evidence is reviewed. Keep PR #1 draft and unmerged until then.
