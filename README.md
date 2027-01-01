# Chonvia UI 

Frontend for Convia — Africa's financial universe (crypto wallet, swap, fiat on/off-ramp, bills, rewards).

## Architecture

Feature/domain layout. See [ARCHITECTURE.md](./ARCHITECTURE.md).

## Live API integration

Backend: [coviaBackend](https://github.com/ayastech-hub/coviaBackend)

| Doc | Purpose |
|---|---|
| [docs/API.md](./docs/API.md) | Endpoint reference mapped to UI features |
| [docs/INTEGRATION.md](./docs/INTEGRATION.md) | Senior plan: phases, client design, error UX |

### Quick start (with local API)

```bash
# Backend (separate terminal)
cd coviaBackend && cp .env.example .env  # fill DB, JWT, Supabase, KMS
npm i && npx prisma db push && npm run dev   # :4000

# UI
cp .env.example .env.local
# VITE_API_BASE_URL=http://localhost:4000
npm i && npm run dev
```

### What is already live-wired

- **Auth** — `POST /auth/login`, `POST /auth/register`, refresh, logout via `AuthProvider`
- **API client** — `src/shared/api/client.ts` (Bearer, idempotency keys, 401 refresh)
- **Onboarding** — shown only on first browser visit (`localStorage.convia.onboardingSeen`)

The UI is being prepared for production. Features without a confirmed backend contract must remain unavailable; the app must never substitute demo balances, transactions, addresses, or success states.

## Scripts

```bash
npm i
npm run dev
npm run build
```


## Production data policy

The application uses the configured Convia API. When the API or a required provider is unavailable, the UI must show an error or an unavailable state. Do not enable mock mode, use demo credentials, or treat local preview data as account or financial data.

See [docs/PRODUCTION_READINESS_PLAN.md](./docs/PRODUCTION_READINESS_PLAN.md) for the five-session implementation plan and backend dependency register.
