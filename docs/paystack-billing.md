# Paystack billing and seven-day free trial

## Trial experience

- Each Veltro Owner account receives one seven-day free trial. It covers every business owned by that account.
- The trial does not require a credit card, card verification, a refundable charge, or payment details.
- The trial uses the Premium feature entitlement so customers can evaluate the complete Veltro workspace.
- Existing accounts without any trial or subscription can start the same trial from Subscription & Billing. Creating another business never starts a second trial.
- Trial expiry is enforced in the application and at the Supabase database boundary. Once `trial_ends_at` is reached, business reads and writes are blocked by the existing subscription RLS policies and write guards.
- Only the Owner of the business can manage billing; the subscription itself belongs to that Owner's Veltro account. After expiry, the Owner can choose a paid plan; other members remain locked until Paystack confirms payment.

The database migration creates the account's first trial in the same transaction as its first business creation. The same subscription entitlement is mirrored to every business owned by that account, and new businesses inherit it. Account subscription status is kept synchronized across those businesses. The migration also removes the former card-verification requirement from the subscription access helpers. The browser never decides whether a payment succeeded.

## Paid subscription checkout

- The Owner chooses a monthly or annual plan and pays the full plan amount through Paystack Checkout.
- Checkout is initialized by the JWT-protected `paystack-billing` Edge Function.
- The `paystack-webhook` Edge Function verifies the signed webhook and then verifies the transaction directly with Paystack, including amount, currency, business and plan metadata.
- Access is restored across every business owned by the paying account only after the signed webhook confirms a successful payment and the shared subscription records are activated.
- When Paystack returns a reusable authorization and the corresponding Paystack plan is synced, Veltro schedules recurring renewal for the end of the paid period. If recurring setup is unavailable after a successful charge, the paid period remains active and the Owner can renew manually.

## Safety defaults

Live billing remains disabled unless `PAYSTACK_ENABLE_LIVE_BILLING=true` is deliberately configured after test-mode checkout and webhook verification.

## Supabase Edge Function secrets

Set these in Supabase Dashboard → Edge Functions → Secrets. Never place secret keys in Vite/browser variables, GitHub source, or chat messages.

| Secret | Purpose |
|---|---|
| `PAYSTACK_SECRET_KEY` | Paystack API calls; use `sk_test_...` during testing |
| `PAYSTACK_WEBHOOK_SECRET` | Modern Paystack webhook signature secret (`whsec_...`) |
| `APP_BASE_URL` | HTTPS Veltro app URL used for checkout return |
| `PAYSTACK_ENABLE_LIVE_BILLING` | Must remain unset/false until production billing is explicitly approved |

The Supabase server-side secret/service-role key is read only by Edge Functions for trusted billing records. It is never returned to the browser.

## Paystack Dashboard

Register this URL in Paystack Dashboard → Developers → API configuration:

`https://xxeqgrrlainmwdcnpqvs.supabase.co/functions/v1/paystack-webhook`

Use the test-mode webhook signing secret first. The handler verifies Paystack's modern timestamped `Paystack-Signature` header and retains compatibility with the legacy signature header.

## Required test sequence before live mode

1. Configure Paystack test credentials and the webhook signing secret.
2. Apply the no-card seven-day trial migration to a non-production test database.
3. Create the first test business and confirm one Premium account trial is created with an end time exactly seven days later. Create a second business under the same Owner account and confirm it inherits the same trial end time without creating another trial.
4. Confirm that no card-verification checkout or charge is initiated during signup or trial activation.
5. Test access from both businesses before expiry and confirm business RLS reads and writes are allowed.
6. Test at and after expiry and confirm every business under the account is locked while the Owner can still reach Subscription & Billing.
7. Sync Paystack plans, complete a paid monthly checkout, and confirm every business under the account is restored only after the signed webhook and server-side transaction verification.
8. Test annual checkout, duplicate webhook delivery, invalid signatures, failed payments, subscription renewal and cancellation.
9. Only after all tests pass should the Owner explicitly enable live billing.

## Important

A successful browser callback is not proof of payment. Veltro uses signed Paystack webhooks and server-side transaction verification as the source of truth. No card details or authorization codes are stored in Veltro's database.


## Shared account quotas

Monthly and annual plans use the same account-wide quotas:

| Plan | Businesses | Shared users | Locations |
|---|---:|---:|---:|
| Starter | 1 | 2 | 1 |
| Standard | 3 | 5 | 3 |
| Premium | 10 | 15 | 10 |
| Enterprise | Custom | Custom | Custom |

The Owner account is the quota boundary. A user who belongs to multiple businesses owned by the same account consumes one shared user seat, not one seat per membership. Active locations are counted across all active businesses. Pending invitations reserve one seat per unique email across the account until they expire, are revoked, or are converted into a membership. A verified membership insertion remains guarded by the database trigger.

The Subscription & Billing screen displays active business usage, allocated shared users (including pending invitations), and active locations. The database enforces the same quotas for direct membership/location writes and reactivation, so client-side checks are only informational.
