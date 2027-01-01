# Session 4 — money movement backend contracts

**Purpose:** backend upgrade checklist for the wallet, money movement, and services UI. This file records the contracts the frontend now relies on and the remaining backend work. It does not claim that proposed endpoints are live.

## Frontend behavior now enforced

- Deposit and receive addresses are loaded only for the exact asset and resolved chain key. A generic chain-family address is never substituted.
- An unknown chain name is rejected; it is never silently treated as Ethereum.
- Deposit route-disabled responses and missing addresses produce an unavailable state. No QR code is generated from an empty placeholder.
- Minimum deposits, required confirmations, fiat limits, sell rates, fees, and payout amounts are displayed only when returned by the backend.
- Withdrawal, internal transfer, swap, bill payment, and invoice payment use stable idempotency keys for a single user intent.
- An ambiguous timeout, HTTP conflict, or provider reconciliation response is not displayed as success or failure. The UI tells the user not to repeat the action until status is known.
- Swap balances are refreshed from the backend; no optimistic portfolio mutation is applied.
- Transaction status mapping is explicit. Unknown values never default to completed.
- Transaction history no longer invents timestamps or USD values when the backend omits them.
- Local payment settlement remains unavailable while the backend settle route returns HTTP 503. The UI no longer displays a client-estimated crypto quote in that disabled state.

## Existing backend contracts the frontend consumes

| Area | Contract / expectation |
|---|---|
| Deposit / receive | `GET /wallets/:userId/deposit-info?asset=...&chainKey=...` must return an address for that exact asset and chain or an explicit unavailable error. |
| Fiat limits | `GET /fiat/local/limits`; if no limit row is returned for a currency, the frontend blocks the ramp instead of substituting a hardcoded minimum. |
| On-ramp quote | `GET /fiat/local/onramp-quote`; quote includes quote ID, fiat amount/currency, destination asset, rate/fee details, and expiry. |
| On-ramp order | `POST /fiat/local/onramp`; return the created order ID, provider payment details, explicit status, and expiry. |
| Off-ramp quote | `GET /fiat/local/offramp-quote`; return quote ID, gross/net amount, fee, effective rate, local payout amount, and expiry. |
| Off-ramp execution | `POST /fiat/local/offramp`; return withdrawal ID and explicit `manual_review`, `processing`, `completed`, `failed`, or `reversed` outcome with provider reference/reason where available. |
| Crypto withdrawal | `POST /crypto/withdraw` with `Idempotency-Key`; `GET /crypto/withdraw/:id` returns authoritative status, transaction hash, and timestamps. |
| Swap | Quote then execute using the quote ID and a stable `Idempotency-Key`. The execution response must include transaction ID, explicit status, actual input/output amounts, rate, fee, and creation time. |
| Internal transfer | `POST /payments/send` with a stable `Idempotency-Key`; return ledger transaction ID, explicit status, recipient identity, actual amount, and timestamp. |
| Bill payment | `GET /bills/billers` and variation/customer validation are country-specific. `POST /bills/pay` accepts a stable `Idempotency-Key` and returns Convia payment ID, provider reference, local amount/currency, crypto debit, and explicit provider status. |
| Payment invoice | Create and pay endpoints accept stable `Idempotency-Key` values. `GET /request-links/code/:code` is the authoritative public status lookup. |
| Transaction history | Return stable transaction ID, asset, amount, type, explicit status, chain/network, created/updated timestamps, and USD valuation only when actually computed. |

## Backend work required before release

### 1. Status recovery after an ambiguous response

Stable idempotency prevents a second debit only while the client can reuse the same key. If the app closes or the response is lost, the frontend may no longer have the generated key or returned request ID.

Provide one of:
- an authenticated lookup by idempotency key for each money operation; or
- an operation resource ID returned before asynchronous provider work begins, plus a status endpoint that can be queried after app restart.

The lookup must return the original operation and its current status. It must not create a new operation.

### 2. Explicit status vocabulary

Use a documented, consistent status enum across wallet, ramp, swap, bill, and invoice operations. At minimum distinguish:
- `created` / `pending`
- `processing`
- `manual_review` / `needs_ops`
- `completed` / `settled`
- `failed` / `rejected` / `cancelled`
- `reversed`
- `broadcast_unknown` / `unknown`

Never omit status for an accepted asynchronous operation. A timeout or provider reconciliation state must not be represented as success or a definitive failure.

### 3. Deposit network precision

- Validate the asset and chain key as a pair.
- Return the exact chain key and network label alongside the address.
- Return `depositRouteDisabled` or a documented unavailable error when the route is disabled.
- Return required confirmations and minimum deposit only when the backend has authoritative values.
- Never return an address from a different chain family as a fallback.

### 4. Ramp quote and payout integrity

- Bind off-ramp execution to the unexpired quote ID; reject stale/altered quote parameters.
- Include fee asset/units, gross amount, net amount, effective rate, and local payout amount in quote responses.
- Return payout state separately from order creation state where necessary.
- For manual review, return a stable withdrawal ID and a user-safe message. Do not mark it completed.
- On provider failure, report the reversal state and ledger reversal reference.

### 5. Biller/provider integrity

- Biller list response must include the country, currency, provider code/name, accepted service category, minimum amount, and supported variations.
- Payment execution must reject a biller code that is not in the current country/service catalogue.
- Return the Convia bill-payment ID even when provider reconciliation is pending.
- Provide a status lookup by bill-payment ID or idempotency key.
- A provider reconciliation error must include a stable operation ID and must not invite a new payment attempt.

### 6. Local payments

The current settlement endpoint returns HTTP 503 while the provider integration is disabled. Keep the feature unavailable until provider authorization, quote expiry, idempotent settlement, ledger debit/reversal, provider confirmation, and transaction status lookup are all deployed and tested.

## Release rule

A money action is not production-ready merely because the frontend can call an endpoint. It must have a server-authoritative quote/limit where applicable, stable idempotency, an operation ID, explicit status semantics, recovery after ambiguous responses, and a verified ledger/provider outcome.
