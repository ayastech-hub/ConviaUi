# Dormant phone-number features

Phone-number registration, phone OTP authentication, contact matching, and phone-number-based Convia user discovery are intentionally excluded from the active product.

The implementation is preserved here for possible future product re-evaluation. Nothing in this directory may be imported by active production screens, API orchestration, routing, or account creation.

Before any reactivation:
- Obtain explicit product approval.
- Review account identity, privacy, contact permission, enumeration, abuse, rate-limit, and account-recovery risks.
- Confirm backend contracts and migration behavior.
- Add security tests and staging acceptance coverage.
- Re-review payment recipient resolution and user discovery.

This dormant package does not disable phone numbers that are required as third-party beneficiary details for airtime/data purchases or supported mobile-money payout rails. Those are provider-required payment destinations, not Convia account identifiers.
