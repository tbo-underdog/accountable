# PRD: UX Gaps & Product Readiness

**Status:** ready-for-agent  
**Date:** 2026-05-20

---

## Problem Statement

Accountable has a functional core — debt payoff calculator, onboarding flow, budget buckets, and dashboard — but several gaps prevent it from being a coherent, shippable product. Users who sign up cannot navigate the app without knowing URLs, encounter a trust-breaking inconsistency between the onboarding attack plan and the dashboard, have no way to self-serve upgrade to premium, and risk landing in a broken state if they return before completing onboarding. These gaps collectively undermine the app's ability to drive the behavior change (debt payoff) that is its entire value proposition.

---

## Solution

Close the five critical gaps in priority order:

1. **Persistent navigation** so users can move between Dashboard, Debts, Budget, and Settings at all times.
2. **Consistent premium gate** so the debt payoff slider behaves the same in onboarding step 5 and on the dashboard.
3. **Self-serve upgrade flow** via Stripe so premium can actually be monetized.
4. **Smart post-login redirect** that resumes incomplete onboarding instead of dropping users on an empty dashboard.
5. **Duplicate debt guard** so re-entering onboarding doesn't silently accumulate duplicate records.
6. **Dashboard next-action CTA** so users always know what to do after reviewing their numbers.

---

## User Stories

1. As a new user, I want a nav bar visible on every page, so that I can move between Dashboard, Debts, Budget, and Settings without knowing the URL.
2. As a returning user, I want my active page highlighted in the nav, so that I know where I am in the app.
3. As a mobile user, I want the nav to be usable on small screens, so that I can use the app on my phone.
4. As a user who completed onboarding, I want the attack plan slider to be visible on the dashboard with the same access rules as in onboarding, so that I don't feel like a feature was taken away from me.
5. As a free user, I want to understand what I get with premium before being asked to pay, so that I can make an informed decision to upgrade.
6. As a free user, I want a single clear upgrade button that takes me to payment, so that becoming premium requires minimal friction.
7. As a premium user, I want my subscription status confirmed immediately after payment, so that I know the upgrade worked.
8. As a user who abandoned onboarding midway, I want to be redirected back to where I left off when I log in again, so that I don't lose progress or land on a confusing empty dashboard.
9. As a user who re-runs onboarding, I want my existing debts to be updated rather than duplicated, so that my debt list stays accurate.
10. As a user looking at the dashboard, I want a clear "here's what to do next" prompt, so that I understand the one action that will most accelerate my debt payoff.
11. As a user with no income data set, I want to be prompted to complete my profile, so that the app's calculations are accurate.
12. As a user with no debts tracked, I want the dashboard to guide me toward adding one, so that the app can actually help me.
13. As a premium user, I want the upgrade confirmation to reflect immediately in the UI, so that I don't have to log out and back in to access premium features.
14. As a user, I want a Settings page where I can update my income, payoff strategy, and currency, so that my profile stays accurate as my situation changes.
15. As a user who paid off a debt, I want to mark it as paid off, so that it leaves the attack plan and I feel the win.

---

## Implementation Decisions

### 1. Persistent Navigation

- Replace `AppNav` (logo + sign-out only) with a full nav bar containing: **Dashboard**, **Debts**, **Budget**, **Settings**, and a sign-out control.
- Active route highlighted via React Router's `useLocation`.
- On mobile: bottom tab bar or hamburger menu — bottom tab bar preferred for thumb reach on debt payoff workflows.
- Settings route added at `/settings` exposing income fields, payoff strategy (snowball/avalanche), and currency.

### 2. Premium Gate Consistency

- The debt payoff slider in onboarding step 5 currently shows unlocked for all users. Two options considered:
  - **Option A:** Gate step 5 slider the same as dashboard (blur for free, full for premium). Free users see a teaser and upgrade prompt at the end of onboarding.
  - **Option B:** Show step 5 slider unlocked for everyone as a "trial moment," then gate on dashboard with a message "You saw what's possible — upgrade to keep access."
- **Decision: Option B.** The onboarding slider is a conversion tool. Showing it freely during onboarding and gating it afterward is an intentional funnel, not an inconsistency — but it needs to be framed that way explicitly in the dashboard gate copy.

### 3. Upgrade Flow

- Stripe Checkout (hosted page) is the fastest path: `POST /stripe/checkout` creates a Stripe Checkout Session and returns a URL; frontend redirects to it.
- On success, Stripe redirects to `/dashboard?upgraded=1`; frontend shows a success banner and refetches user status.
- Stripe webhook `customer.subscription.created` / `checkout.session.completed` updates `users.subscription_status` to `"premium"`.
- Webhook handler already has a stub route; needs implementation.
- For now, Stripe price ID is an env var (`STRIPE_PRICE_ID`).

### 4. Smart Post-Login Redirect

- After login, fetch `GET /me`. If `monthly_income` is null → redirect to `/onboarding`. Otherwise → `/dashboard`.
- Onboarding tracks progress client-side (step state). On page load, if the user already has income set, start at step 2; if income + budget limits exist, start at step 3; etc. This avoids overwriting already-saved data.
- The redirect logic lives in `ProtectedRoute` or the auth context's post-login handler.

### 5. Duplicate Debt Guard

- On `StepDebts` mount during onboarding, fetch existing debts via `GET /debts`. Pre-populate the "already added" list instead of starting empty.
- User sees their existing debts and can add new ones or remove existing ones — no silent duplication.

### 6. Dashboard Next-Action CTA

- If user has consumer debts: show a highlighted card — "Your fastest win: put an extra `$X/mo` toward `[smallest/highest-rate debt]`. That pays it off `N months` sooner."
- The recommended amount is the same 50%-of-discretionary figure calculated server-side.
- If no debts: prominent "Add your first debt" CTA.
- If no income set: "Complete your profile to see your payoff plan" CTA.

---

## Testing Decisions

Good tests verify external behavior through public interfaces — they survive refactors and don't care about internal implementation.

**Modules to test:**

- **Post-login redirect logic** — given a user with/without income, assert redirect destination. Test via request spec on the auth flow or a unit test on the redirect decision function.
- **Stripe checkout endpoint** — request spec: authenticated POST returns a session URL; unauthenticated POST returns 401.
- **Webhook handler** — request spec with Stripe signature verification mocked: valid `checkout.session.completed` payload sets user to premium; invalid signature returns 400.
- **Duplicate debt guard** — integration test: calling `StepDebts` when debts already exist shows them pre-loaded, not duplicated after submit.

Prior art: `spec/requests/` contains existing request specs for auth and CRUD endpoints. Stripe webhook spec should follow the same pattern.

---

## Out of Scope

- Plaid integration (phase 2)
- AI insights engine (phase 2)
- In-app push notifications
- Multi-currency support beyond the existing `currency` field
- Account management page (view/edit bank accounts beyond onboarding)
- Debt mark-as-paid-off UI (noted as a user story but deferred to next cycle)

---

## Further Notes

- The "good debt / bad debt" split is correct but the label "good debt" may confuse users with high-rate HELOCs. Consider "Secured Debt" vs "Consumer Debt" as terminology in a future pass.
- The discretionary income calculation on the dashboard returns 0 if the user hasn't set income — the slider max floor of 100 prevents a broken slider, but the dashboard should prompt income completion rather than silently showing a $0–$100 slider.
- The onboarding "Skip for now" on expenses means many users will have `totalExpenses = 0`, making the discretionary figure artificially high. This is acceptable for MVP but should be surfaced in the analysis step ("based on expenses you entered" caveat).
