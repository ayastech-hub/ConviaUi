# Backend upgrade specification: tiered KYC

**Status: proposed contract — not implemented or live.** This document records the frontend/product requirements for the backend upgrade. The current frontend must not submit NIN/BVN numbers to the legacy document-only KYC endpoint or present client-side captures as verified identity.

## Product model

Convia has two account verification tiers:

- **Basic** — first verification tier.
- **Top** — upgraded verification tier with higher backend-defined limits.

The backend is authoritative for tier status, review state, required next steps, and all account limits. The frontend must never calculate, guess, or hardcode a tier limit.

### Nigeria

Nigeria uses a dedicated identity-number journey, separate from the international document-upload journey.

**Basic**
1. Select one identity source: NIN or BVN.
2. Enter the selected 11-digit identity number.
3. Enter full legal name and date of birth.
4. Complete a live selfie capture.
5. Backend verifies the identity record and performs face match/liveness checks.
6. On approval, account reaches Basic tier and the backend records which identity source was verified.

**Top upgrade**
1. Backend returns the identity source already verified at Basic.
2. User must submit the other source: BVN when Basic used NIN, or NIN when Basic used BVN.
3. Collect the second 11-digit number, required personal details, and any backend-required step-up/face check.
4. Backend validates that the second source belongs to the same person before approving Top.

The UI must not let the user submit the same identity source twice. If the backend does not return the Basic identity source, the upgrade action remains unavailable with an explanatory message.

### Countries outside Nigeria

Use the international document journey; do not show NIN/BVN fields.

1. Select country of residence.
2. Enter full legal name and date of birth.
3. Select a supported government identity document (passport, national ID, or driver's licence where supported) and upload it.
4. Upload proof of current residential address, such as a recent bank statement, utility bill, or another backend-approved official address document.
5. Capture a live selfie for face match/liveness verification.
6. Backend applies the country-specific provider and compliance policy.

Proof-of-address document types, recency window, accepted file formats, and supported countries must come from backend policy. The frontend must not claim a document is acceptable solely because it can be uploaded.

The backend must return the requirements for an international Top-tier upgrade. Do not assume every country has identical upgrade requirements or reuse Basic approval as Top approval.

## Proposed API contract

Route names below are proposals for backend implementation, not existing routes.

### 1. Read KYC state and both tier limits

\`GET /compliance/:userId/kyc\`

Return a stable response containing:
- \`status\`: \`none | pending | approved | rejected | action_required\`
- \`countryCode\`
- \`currentTier\`: \`0 | 1 | 2\`
- \`basic\`: tier status and approval metadata
- \`top\`: tier status and approval metadata
- \`identity\`: \`verifiedType\` (\`nin | bvn | passport | national_id | drivers_license\`) and masked identifier only
- \`nextStep\`: backend-defined next required action
- \`requirements\`: country- and tier-specific required inputs/documents
- \`limitsByTier\`: complete Basic and Top limits, with currency and period/unit metadata
- \`review\`: rejection/action-required reason safe to display to the user

Example response shape (illustrative only; no amounts are specified):

\`\`\`json
{
  "status": "approved",
  "countryCode": "NG",
  "currentTier": 1,
  "basic": { "status": "approved", "approvedAt": "..." },
  "top": { "status": "not_started" },
  "identity": { "verifiedType": "nin", "maskedNumber": "*******1234" },
  "nextStep": { "action": "submit_other_nigerian_id", "requiredIdentityType": "bvn" },
  "requirements": {},
  "limitsByTier": {
    "basic": { "currency": "NGN", "items": [] },
    "top": { "currency": "NGN", "items": [] }
  }
}
\`\`\`

Each limit item should include a stable key, display label, numeric value, currency (where monetary), period/unit, and any applicable asset/rail scope. Return limits for both tiers in the same response so the frontend can compare them without inventing values.

### 2. Submit Nigeria Basic verification

\`POST /compliance/:userId/kyc/nigeria/basic\`

Request fields:
- \`identityType\`: \`nin | bvn\`
- \`identityNumber\`: 11-digit value; transmit only over authenticated TLS
- \`fullName\`
- \`dateOfBirth\`
- \`selfieMediaId\` or secure uploaded media reference
- explicit consent/version for the identity-provider and face-verification checks

The backend must validate the number with the appropriate provider, run face match/liveness checks, record the provider result and audit event, and return the authoritative review status. Never return the full identity number.

### 3. Upgrade Nigeria Basic to Top

\`POST /compliance/:userId/kyc/nigeria/top\`

Request fields:
- \`identityType\`: must be the other identity source than the approved Basic record
- \`identityNumber\`
- required re-authentication/step-up proof if policy requires it
- backend-requested selfie/face verification reference if required

The backend must enforce the opposite identity type itself; client-side checks are only a usability aid. It must reject reuse of the same NIN/BVN source and mismatched identity ownership.

### 4. Submit international Basic verification

\`POST /compliance/:userId/kyc/international/basic\`

Request fields:
- \`countryCode\`
- \`fullName\`
- \`dateOfBirth\`
- \`identityDocumentType\`
- \`identityDocumentMediaId\`
- \`proofOfAddressMediaId\`
- \`selfieMediaId\`
- consent/version and any country-specific declarations

Backend policy determines accepted documents, address-proof recency, provider checks, and review status.

### 5. Upgrade international Basic to Top

\`POST /compliance/:userId/kyc/international/top\`

The backend response to the KYC read route must define required upgrade inputs and media. Do not assume one universal Top-tier checklist for every country.

### 6. Secure media upload

Extend the existing private KYC media upload contract to support explicit media purposes:
- \`identity_document\`
- \`proof_of_address\`
- \`selfie\`

For international Top-tier requirements, return stable keys that the frontend can map to verified inputs. Current supported keys are `identity_document`, `proof_of_address`, `selfie`, `legal_name`, and `date_of_birth`. Each requirement must include `key`, `label`, and `required`. If a required key is not supported by the UI, the Top-tier review action remains disabled until the UI and backend are upgraded together.

Return opaque media IDs for submission, not public permanent URLs. Enforce MIME/file-size limits, malware scanning where available, private storage, short-lived access, ownership checks, retention/deletion policy, and encryption at rest. The backend must not trust a client-provided media purpose or MIME type without inspecting the actual file.

## Security, privacy, and abuse controls

- Never log raw NIN, BVN, date of birth, document contents, selfie bytes, provider credentials, or full provider responses.
- Encrypt identity numbers at rest and restrict access to the smallest compliance/provider boundary.
- Return only masked identity numbers after submission; do not return stored raw values to the frontend.
- Require authentication, ownership checks, rate limits, idempotency for submissions, and replay protection.
- Require explicit user consent before calling identity or face-verification providers; version and audit consent.
- Record provider reference, result, reason code, timestamps, and actor in an immutable audit trail without storing raw secrets in audit payloads.
- Distinguish \`pending\`, \`approved\`, \`rejected\`, \`action_required\`, provider timeout, and unknown outcomes. A timeout must not be treated as rejection or approval.
- Enforce tier limits server-side on every affected money route. Returning limits to the UI is informational; it is not enforcement.
- Apply downgrade, suspension, and review holds consistently across account state and money routes.

## Face capture and liveness challenge

The frontend camera presents a guided sequence before taking one final selfie:
1. Look straight ahead and center the face in the oval.
2. Turn the head left and return to center.
3. Turn the head right and return to center.
4. Smile naturally and relax.

The current browser implementation records only the final still image. The movement prompts and user confirmations are **guidance only**; they do not detect facial landmarks, prove that a real person moved, detect a replay/deepfake, or establish liveness. Do not label this client-side sequence as a passed liveness check.

Before production KYC submission, the backend must issue or validate a short-lived, single-use challenge through an approved identity/face-verification provider. The provider must verify the challenge response and image/video evidence, perform presentation-attack detection, match the face to the identity record, and return a signed/authoritative result. Prefer a provider-hosted or SDK capture flow when it supplies stronger liveness evidence. The backend must reject stale, replayed, reused, or mismatched challenge references. The UI must keep KYC submission unavailable until this contract is deployed.

## Frontend rules until backend delivery

- Keep the Nigeria and international journeys visually separate.
- The Nigeria UI collects NIN or BVN for Basic and the opposite identity source for Top.
- The international UI collects government ID, proof of address, and selfie.
- The frontend may validate format and show local previews, but it must not claim provider verification or submit identity numbers to the legacy \`/kyc/submit\` contract.
- Keep the final submit action disabled and explain that the tier-aware backend integration is pending.
- Show Basic and Top limits only when returned by the authenticated KYC response. If unavailable, show “Limits unavailable” rather than estimated values.
- Keep Top upgrade unavailable if the backend has not returned the verified Basic identity type or country-specific requirements.


## Manual-review country confirmation (implemented backend contract)

Automated KYC is enabled only for Nigeria (`NG`). All other countries, and unknown/wildcard country routing, must use manual review regardless of provider configuration. The manual-review adapter must return no verified country; an applicant-declared or profile country is only a routing hint.

The admin review queue returns:
- `country`: verified document country, or `null` until a reviewer confirms it.
- `profileCountry`: the existing profile country, shown only as context and never treated as verified.
- `countryRequiresAdminConfirmation`: true when a manual-review record has no verified country.

For manual approval, the admin endpoint `POST /admin/kyc/:userId/decide` requires:

```json
{ "decision": "approved", "verifiedCountry": "NG" }
```

`verifiedCountry` must be the two-letter country code read and confirmed by the reviewer from the submitted evidence. Approval without it is rejected. The backend stores the confirmed country on the KYC record, locks the profile country only if it is not already locked, rejects a conflicting already-locked country, and writes the selected country and manual-review source into the audit metadata. Rejections do not require a country.

**Frontend repository note:** this repository currently contains the customer KYC experience but no admin KYC queue/review screen. The API contract is documented here; the country selector must be implemented in the actual admin-console frontend when that source repository is available. Do not substitute the applicant's profile-country selector for the admin's evidence-confirmation control.