# Convia frontend architecture

## Application structure

Convia is a React 18 + TypeScript application built with Vite. Source is organized by product domain, with shared API, state, security and UI infrastructure kept outside feature folders.

```text
src/
├── app/
│   ├── App.tsx                 # App shell, auth/maintenance gates and screen composition
│   ├── navigation.ts           # In-app stack synchronized with browser history
│   └── providers/              # Query, auth, theme and application providers
├── features/
│   ├── auth/                   # Email/password login and email OTP
│   ├── onboarding/
│   ├── home/
│   ├── explore/
│   ├── wallet/                 # Deposit, withdraw, swap, ramps and history
│   ├── profile/                # Profile, account setup, security and tiered KYC
│   ├── notifications/
│   ├── rewards/
│   ├── gifts/                  # Backend-backed crypto giveaways
│   ├── pay/                    # Pay hub and bill-service entry points
│   ├── services/               # Provider-backed airtime and utility payments
│   ├── requestLink/            # Public invoice preview and authenticated creation
│   ├── rates/
│   └── support/                # Help articles, AI support and human support cases
└── shared/
    ├── api/                    # Typed backend contracts and authenticated API client
    ├── cache/                  # User-scoped response cache
    ├── components/             # Reusable controls, layout and feedback
    ├── context/                # Auth, currency, language and toast providers
    ├── data/                   # Shared domain types (mockData.ts is a legacy filename only)
    ├── hooks/                  # Account, feature, profile and data hooks
    ├── native/                 # Capacitor integration
    ├── payments/               # Payment quote and checkout helpers
    ├── query/                  # React Query keys and prefetching
    ├── security/               # PIN enforcement helpers
    └── utils/
```

## Ownership rules

- A screen belongs in `features/<domain>/screens`.
- Components used only by one domain belong in that feature's `components` folder.
- Reusable components used across domains belong in `shared/components`.
- `shared` must not import from `features`.
- Backend response parsing belongs in `shared/api` or a feature's data adapter, not in presentation-only components.
- Feature-specific pickers remain specialized when their data or interaction contracts differ; do not force unrelated selectors into a generic abstraction.

## Navigation and access control

- `App.tsx` composes the screen tree and applies authentication, platform availability and regional feature gates.
- `navigation.ts` maintains the in-app stack and browser History API state.
- Public payment-invoice preview is the intentional unauthenticated product route. Account, wallet and other protected screens require an authenticated session.
- Money and region-restricted flows must use the relevant account and feature gates. Legacy routes must not bypass those gates.
- Platform status and regional policy failures are not interpreted as approval or availability.

## Backend truth and unavailable features

- Account balances, transactions, limits, verification states, provider catalogues and payment outcomes come from the backend.
- A missing, malformed or failed response must produce a visible error or unavailable state, not an empty successful state.
- No mock balances, fake transaction histories, client-generated deposit addresses, fabricated payment confirmations or local-only money settings are permitted.
- Features without backend routes remain disabled or explicitly unavailable. Their required contracts are recorded in the production-readiness plan and the relevant backend specification.
- The branded Convia avatar is the default when the account has no server-saved avatar. Profile-photo upload is not exposed until an authenticated upload contract exists.

## Authentication decisions

- Google and Apple sign-in are intentionally not offered.
- Email signup uses email OTP verification and password-based registration.
- Active account authentication is email-only: email/password login and email OTP signup. Phone OTP and phone-based account discovery are preserved under `src/features/dormant/phone/` and are not imported by production flows.
- Do not add social-auth placeholders or local authentication fallbacks.

## KYC ownership

The active KYC presentation is orchestrated by `features/profile/screens/KYCScreen.tsx`. The older generic multi-step KYC components were removed after the country-specific flow replaced them. `features/profile/components/kyc/types.ts` contains only country selector data.

- Nigeria Basic: one of NIN or BVN, legal name, date of birth and face verification.
- Nigeria Top: the other identity type not used for Basic.
- Other countries: government identity document, proof of address and face verification.
- Both Basic and Top limits, identity-verification state, upload references and face/liveness results must be authoritative backend data.
- KYC submission remains unavailable until the documented backend contracts are deployed.

## Support ownership

The active support journeys are:
- Help Center articles and the AI support agent.
- Backend-backed human support cases and case threads.

The unused local direct-message/payment prototype and scripted local support-chat prototype were removed. They contained sample conversations, hardcoded balances and a simulated confirmed payment; they are not supported product features.

## Validation

The GitHub Actions workflow installs locked dependencies, runs source-contract regression checks and builds the production bundle. These checks do not replace full TypeScript type-checking, browser/device visual testing, assistive-technology testing or end-to-end testing. Those remain explicit release gates in `docs/PRODUCTION_READINESS_PLAN.md`.
