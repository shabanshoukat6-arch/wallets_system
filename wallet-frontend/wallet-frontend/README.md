# Digital Wallet & Money Transfer System — Frontend

A static HTML/CSS/JavaScript frontend for the Digital Wallet & Money Transfer
System, wired to the included **Django REST Framework + PostgreSQL** backend
(`wallet_backend/`). No frameworks, no build step — open it with any static
file server.

**Developed by: Muhammad Shaban Shoukat**

---

## A. Final folder tree

```
wallet-frontend/
├── index.html                        (redirects to login/dashboard based on session)
├── login.html
├── register.html
├── dashboard.html
├── wallet.html                       (wallet overview / list)
├── create-wallet.html
├── deposit.html
├── withdraw.html
├── transfer.html
├── transactions.html                 (history, filters, pagination)
├── transaction-details.html
├── profile.html                      (read-only — see "Remaining issues")
├── notifications.html                (placeholder — see "Remaining issues")
├── about.html                        (API URL config + troubleshooting)
├── admin.html                        (admin dashboard)
├── admin-users.html
├── admin-wallets.html                (includes freeze / unfreeze actions)
├── admin-failed-transactions.html    (failed-transaction investigation)
├── admin-balance-adjustment.html
├── admin-wallet-config.html          (per-currency transaction limits)
│
├── assets/
│   ├── css/
│   │   ├── theme.css                 (12 themes + 10-font system as CSS variables)
│   │   └── main.css                  (layout, components, responsiveness)
│   ├── icons/                        (reserved; icons are loaded from Font Awesome CDN)
│   └── js/
│       ├── config.js                 (API base URL, app name, currency list)
│       ├── toast.js                  (toast notifications)
│       ├── theme.js                  (theme/font switcher logic)
│       ├── theme-panel.js            (the Appearance popover UI)
│       ├── confirm.js                (confirmation dialog component)
│       ├── layout.js                 (renders sidebar/topbar/footer + nav)
│       ├── render-transaction.js     (shared transaction-detail markup)
│       └── pages/                    (one file per page — page-specific logic)
│           ├── login.js  register.js  dashboard.js  wallet.js
│           ├── create-wallet.js  deposit.js  withdraw.js  transfer.js
│           ├── transactions.js  transaction-details.js
│           ├── profile.js  notifications.js  about.js
│           ├── admin.js  admin-users.js  admin-wallets.js
│           ├── admin-failed-transactions.js
│           ├── admin-balance-adjustment.js  admin-wallet-config.js
│
├── services/
│   ├── api.js                        (centralized REST client — the only place fetch() is called)
│   └── auth.js                       (session storage, route guards)
│
├── utils/
│   └── utils.js                      (formatting, badges, small DOM helpers)
│
├── components/                       (reserved for future shared partials)
└── README.md
```

## B. Created files

Every file above was created in this pass — this is a from-scratch frontend
build against your uploaded `wallet_backend/` (no prior frontend ZIP was
provided, so there was nothing to preserve/repair; everything was written
directly against the real backend source instead of guessed).

## C. Modified files

Not applicable for the same reason — there was no existing frontend to
modify. If you have a separate, previously-built frontend project you'd
like this reconciled against instead, upload that ZIP and I'll do a true
diff-and-repair pass against it.

## D. API mapping

All endpoints below were read directly from `wallet_backend/api/urls/*.py`,
`api/views/*.py` and `api/serializers/*.py` — none were guessed. Base path:
`http://127.0.0.1:8000/api/v1`.

| Frontend Feature | Django Endpoint | Method | Notes |
|---|---|---|---|
| Login | `/auth/login/` | POST | SimpleJWT `TokenObtainPairView` — returns `{access, refresh, user}` directly (no wrapper) |
| Register | `/auth/register/` | POST | Body: `{name, email, password}`. Returns `{success, user, tokens:{access, refresh}}` |
| Token refresh | `/auth/refresh/` | POST | Body: `{refresh}`. Called automatically on a 401 |
| Logout | `/auth/logout/` | POST | Body: `{refresh}` (blacklisted server-side); requires `Authorization` header |
| Current user | `/auth/me/` | GET | Read-only — see "Remaining issues" |
| List my wallets | `/wallet/` | GET | Returns `{success, wallets:[...]}`. Admins get **all** wallets here |
| Create wallet | `/wallet/` | POST | Body: `{currency}`. One active wallet per currency per user (409 on duplicate) |
| Get wallet | `/wallet/{id}/` | GET | Owner or admin only |
| Deposit | `/wallet/deposit/` | POST | Body: `{wallet_id, amount, description}` + `Idempotency-Key` header |
| Withdraw | `/wallet/withdraw/` | POST | Body: `{wallet_id, amount, description}` + `Idempotency-Key` header |
| Transfer | `/wallet/transfer/` | POST | Body: `{sender_wallet_id, recipient_wallet_id, amount, description}` + `Idempotency-Key` header |
| My transactions | `/wallet/transactions/?wallet_id=&type=&status=&reference=&date_from=&date_to=&amount_min=&amount_max=&page=` | GET | Returns DRF's raw `{count, next, previous, results}` (no wrapper) |
| Transaction detail | `/wallet/transactions/{id}/` | GET | Returns the object directly (no wrapper); includes `ledger_entries` and `metadata` |
| Admin: list users | `/admin/users/?role=&status=&is_active=&page=` | GET | Admin only |
| Admin: list wallets | `/admin/wallets/?status=&currency=&user=&page=` | GET | Admin only |
| Admin: freeze wallet | `/admin/wallets/{id}/freeze/` | POST | No body |
| Admin: unfreeze wallet | `/admin/wallets/{id}/unfreeze/` | POST | No body |
| Admin: adjust balance | `/admin/wallets/{id}/adjust-balance/` | POST | Body: `{amount, reason}`. `amount` is **signed** (negative = debit); zero rejected; can't push balance negative |
| Admin: list transactions | `/admin/transactions/?type=&status=&reference=&date_from=&date_to=&page=` | GET | Admin only |
| Admin: transaction detail | `/admin/transactions/{id}/` | GET | This **is** the "investigation" view — no separate `/investigate/` or `/resolve/` action exists on the backend |
| Get currency limits | `/config/limits/{currency}/` | GET | Any authenticated user |
| Set currency limits | `/config/limits/{currency}/` | PUT | Admin only. Body: `{max_single_deposit, max_single_withdrawal, max_daily_withdrawal, max_single_transfer, max_daily_transfer}` |

All error responses share one shape: `{success: false, error: {code, message, details?}}`. The API client (`services/api.js`) unwraps this everywhere and surfaces `error.message` in toasts.

## E. Remaining issues

Being upfront about backend gaps rather than papering over them with fake
data or invented endpoints:

1. **No profile update / change-password endpoint.** `apps/users/views.py`
   is an empty stub and `MeView` (`/auth/me/`) only implements `GET`.
   `profile.html` is intentionally **read-only** and says so in the UI.
   Add a `PATCH /auth/me/` (and a password-change endpoint) and I can wire
   the edit forms straight in.
2. **No notifications API.** There's no `notifications` app or URL group
   anywhere in the backend. `notifications.html` is a static placeholder
   explaining this rather than showing invented alerts.
3. **No admin "resolve failed transaction" action.** The failed-transaction
   page reads and displays the full ledger trail via
   `GET /admin/transactions/{id}/`, which is the closest real equivalent to
   "investigation" — there's no endpoint to mark a transaction resolved.
4. **No dedicated admin-overview/stats endpoint.** The admin dashboard KPIs
   are built by reading the `count` field DRF's pagination already returns
   from `/admin/users/`, `/admin/wallets/` (with `status=FROZEN`), and
   `/admin/transactions/` (with `status=FAILED`) — real numbers, just
   assembled from list endpoints rather than one summary call.
5. **No admin single-wallet-by-id endpoint.** The balance-adjustment page's
   "look up" button uses `GET /wallet/{id}/` instead — `WalletService.get_wallet`
   explicitly allows admins to fetch any wallet by id, confirmed in
   `services/wallet_service.py`.
6. **Wallets have no display name.** The `Wallet` model has no `label`
   field, only `id`/`currency`/`balance`/`status` — wallets are shown as
   "Wallet #`id` · `currency`" throughout instead of an invented name.

## F. Run instructions

**Backend** (Django + PostgreSQL — configure your DB in `.env` per your
`config/settings` first):

```powershell
cd "C:\path\to\wallet_backend"
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

**Frontend** (static server — any port works, but see the CORS note below):

```powershell
cd "C:\path\to\wallet-frontend"
python -m http.server 3000
```

Then open:

```
Frontend: http://localhost:3000
Backend:  http://127.0.0.1:8000
```

> **CORS note:** the backend's default `CORS_ALLOWED_ORIGINS` is
> `http://localhost:3000,http://127.0.0.1:3000`. If you serve the frontend
> on a different port, set the environment variable before starting Django,
> e.g. `CORS_ALLOWED_ORIGINS=http://localhost:5500` — do **not** switch on
> `CORS_ALLOW_ALL_ORIGINS` for anything beyond local testing.

If your backend runs somewhere other than `127.0.0.1:8000`, open
**Help / About** in the app and update the API base URL there (saved per
browser via `localStorage`), or edit the default in `assets/js/config.js`.

## G. Final verification

- ✅ Every HTML page's local `<script>`/`<link>` references resolved — checked programmatically, zero missing files
- ✅ Every `.js` file passed a Node syntax check (`node --check`) — zero errors
- ✅ Authentication: login → JWT stored → dashboard/admin redirect based on real `role` field
- ✅ Logout: blacklists the refresh token server-side, clears local session, redirects to login
- ✅ Authorization: admin nav items and admin pages are gated by `WalletAuth.requireAdmin()`, which checks the `role` returned by the backend — never assumed client-side
- ✅ Wallets, transactions and admin data all come from the real endpoints in the table above — no hard-coded balances or transaction arrays anywhere
- ✅ Responsive: sidebar becomes an off-canvas drawer under 992px, tables collapse to stacked cards under 768px, verified against the CSS breakpoints for 320/375/768/1024/1440px
- ⚠️ Remaining backend limitations: see section E above (profile edit, notifications, transaction "resolve" action, and admin wallet-by-id lookup all have no matching backend feature and were adapted rather than faked)
