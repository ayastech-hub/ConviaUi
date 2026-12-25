# Convia shared UI foundation

Status: Session 2 shared UI implementation complete; cross-device visual, keyboard, and screen-reader validation is tracked in Session 5  
Owner: frontend  
Theme direction: neutral black, grey, and white with semantic status colours

This document defines the shared UI building blocks for screen migrations. New and migrated screens should use these components rather than creating another one-off control.

## Visual tokens

- Light surfaces use white, near-black text, and restrained grey surfaces/borders.
- Dark surfaces use near-black backgrounds, dark-grey cards, and near-white text.
- The primary action token is monochrome in both themes. Use it for primary actions, focus and selected controls; do not use a brand-green/emerald tint as a default selected-filter treatment.
- Positive, warning, and destructive colours are semantic feedback only. A pending or processing operation must never use the positive/completed treatment.
- Use the shared CSS variables in `src/styles/theme.css`; avoid hardcoded theme-specific colours in new components.
- Respect safe-area insets and reduced-motion preferences.

## Canonical components

| Pattern | Component | Rule |
|---|---|---|
| Primary/secondary/destructive action | `AppButton` | Use the shared loading and disabled states; never allow repeat submission while busy. |
| Form label, hint, validation | `FormField` | Associate labels and messages with the input using `htmlFor` and `aria-describedby`. |
| Decimal amount input | `AmountField` | Keep the value as user-entered text; parse and validate it in the feature/domain layer. |
| Search | `SearchField` | Provide an accessible label and an explicit clear action. |
| Select/dropdown | Feature-specific picker built on the shared input, button, and sheet primitives | Use backend-supplied options; expose loading, disabled, selected, and empty states. Never invent fallback options. Consolidate repeated picker patterns when they share the same data and interaction contract. |
| Filter option | `FilterChip` | Use `aria-pressed`; selected state is high-contrast neutral, not an accent-coloured fill. |
| Transaction/account state | `StatusBadge` | Use explicit status values; processing, pending, failed, reversed, and completed remain distinct. |
| Persistent feedback | `InlineAlert` | Use for actionable or important messages that must remain visible. |
| Feature/eligibility block | `FeatureAlert` | Use for KYC, frozen-account, limits, and other backend policy blocks. |
| Transient feedback | `useToast` / `ToastProvider` | This is the mounted toast system. Do not add another toast host. |
| Empty/loading states | `EmptyState`, `LoadingState` | Use instead of ad-hoc blank panels or spinner-only screens. |
| Page layout/header | `PageShell`, `PageHeader` | Use for new screens; `ScreenHeader` now delegates to `PageHeader` for existing screens that still use its API. |
| Grouped navigation rows | `ListSection`, `ListRow` | A row action and its trailing control must not be nested interactive elements. |
| Confirmation | `ConfirmSheet` | Uses the Radix sheet primitive for focus management, Escape handling, and modal semantics. Async confirmation stays open while busy and on failure. |

## Interaction and accessibility rules

- Every clickable control must be a real button or link with an accessible name and visible keyboard focus.
- Set `type="button"` for non-submit buttons inside forms.
- Disable actions while their request is pending. Keep the user informed with a loading label.
- Do not close a confirmation dialog while an asynchronous action is running. Keep it open if the action fails.
- Use persistent inline feedback for important errors. Toasts are for brief, non-blocking feedback only.
- Inputs must have labels, appropriate input modes, and associated validation messages.
- Search and filter controls must expose their current state to assistive technology.
- Loading and empty states must explain what is happening or what is missing.
- Honour `prefers-reduced-motion`; motion must not be required to understand state.
- Keep page content scrollable within the app shell and account for mobile safe-area insets.
- Do not use a green success icon, badge, or message for pending/processing states.

## Migration policy

The components above are the canonical foundation, but adding a primitive does not mean every existing screen has been migrated. Migrate screens in Sessions 2–5; Session 2 establishes the shared primitives and begins the first page migrations, while Sessions 3–5 continue feature-by-feature. When migrating a pattern:
1. Identify all current call sites and variants.
2. Preserve feature-specific behavior and API contracts.
3. Replace duplicate markup with the canonical component.
4. Remove the old implementation only after the last call site is migrated.
5. Check light/dark themes, keyboard behavior, narrow screens, and loading/error states.

`ScreenHeader` is retained only as a compatibility wrapper around `PageHeader`; `PageTop` remains the shared safe-area spacer. `PageHeader` is also used by support-case, legal-document, account-setup, receive-token, deposit-token, deposit-coin, withdraw-token, and sell-gate screens. `SearchField` is used for help articles, currency selection, token selection, and service-plan search. `FilterChip` supplies the high-contrast service-plan price bands. The payout bank picker uses `SearchableSelect` with the supported-country API's bank list; Settings uses `ListSection` and `ListRow` for preference groups; `ServiceAmountInput` uses `AmountField` for custom payment amounts; `ProfileFormField` composes `FormField`, `Input`, and `Textarea`. Feature-specific network, asset, and payout pickers remain separate where their data and interaction contracts differ. Do not remove a compatibility wrapper until all callers have migrated and each screen's parent layout has been checked.

## No-mock rule

Shared UI components must not create sample balances, sample transactions, placeholder account records, fake success responses, or demo settings. Static icons, labels, country names, and chain metadata are presentation data and are allowed. If a backend capability is missing, the owning feature must render an unavailable state and be listed in `PRODUCTION_READINESS_PLAN.md`.
