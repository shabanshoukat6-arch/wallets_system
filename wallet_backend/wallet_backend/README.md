# Digital Wallet & Money Transfer System — Backend

A production-style backend for a digital wallet and money-transfer platform,
built with Django + Django REST Framework and PostgreSQL, following Clean
Architecture: API layer → Service (business) layer → Repository (data
access) layer → PostgreSQL.

**DEVELOPED BY: MUHAMMAD SHABAN SHOUKAT**

---

## Architecture

```
Client
  ↓
API / Controller Layer      (api/views, api/serializers) — HTTP only, no business rules
  ↓
Business / Service Layer    (services/)                  — owns every financial decision
  ↓
Repository / Data Access    (repositories/)               — the only layer that talks ORM
  ↓
PostgreSQL
```

Domain rules, exceptions, and state machines live in `domain/` and are
shared by every service, so a business rule is defined exactly once.

```
wallet_backend/
  manage.py
  config/
    settings/
      base.py            # shared settings
      development.py     # DEBUG=True, local dev
      production.py      # DEBUG=False
      testing.py         # used by pytest / manage.py test
    urls.py               # versioned URL wiring + Swagger/Redoc
    wsgi.py / asgi.py
  apps/
    users/                # custom User model (CUSTOMER / ADMIN roles)
    wallets/               # Wallet, WalletConfiguration models
    transactions/          # Transaction, WalletTransaction (audit ledger) models
    administration/        # (admin-only endpoints live under api/, this app is a placeholder for future admin-only models)
    configuration/         # (placeholder for future configuration-only models)
  api/
    serializers/           # auth.py, wallets.py, transactions.py, admin.py
    views/                 # auth.py, wallets.py, transactions.py, admin.py, config.py
    urls/                  # per-domain URL modules, included from config/urls.py
    permissions.py         # IsAdmin, IsCustomer
    exception_handler.py   # translates domain exceptions -> clean JSON responses
  services/
    wallet_service.py
    deposit_service.py
    withdrawal_service.py
    transfer_service.py
    transaction_service.py
    admin_wallet_service.py
    configuration_service.py
    idempotency_mixin.py   # shared idempotency-key + duplicate-transaction logic
  repositories/
    user_repository.py
    wallet_repository.py
    transaction_repository.py
    configuration_repository.py
  domain/
    exceptions.py          # WalletNotFoundError, InsufficientBalanceError, ...
    states.py               # TransactionStatus/Type enums + allowed transition matrix
    rules.py                 # small stateless validation helpers
  tests/
    unit/                   # service-layer tests (no HTTP)
    integration/            # API-level tests (auth, permissions, endpoints)
  .env.example
  requirements.txt
  pytest.ini
```

---

## Tech stack

- Python 3.12, Django 5.2 (LTS), Django REST Framework
- PostgreSQL
- JWT auth via `djangorestframework-simplejwt` (access/refresh + blacklist-on-logout)
- `django-filter` for transaction history filtering
- `drf-yasg` for Swagger / ReDoc / OpenAPI docs
- `pytest` + `pytest-django` for tests
- `python-dotenv` for local `.env` loading

---

## Local setup (PostgreSQL)

### 1. Install PostgreSQL and create the database

```bash
# Ubuntu/Debian example
sudo apt install postgresql postgresql-contrib
sudo -u postgres psql
```

```sql
CREATE DATABASE wallet_db;
CREATE USER wallet_user WITH PASSWORD 'wallet_pass';
ALTER ROLE wallet_user SET client_encoding TO 'utf8';
GRANT ALL PRIVILEGES ON DATABASE wallet_db TO wallet_user;
\q
```

### 2. Create a virtual environment and install dependencies

```bash
python3 -m venv venv
source venv/bin/activate        # venv\Scripts\activate on Windows
pip install -r requirements.txt
```

### 3. Configure environment variables

```bash
cp .env.example .env
# edit .env with your local DB credentials / secret key
```

Required variables (see `.env.example` for the full list):

| Variable      | Description                    |
|---------------|---------------------------------|
| `DB_NAME`     | PostgreSQL database name        |
| `DB_USER`     | PostgreSQL user                 |
| `DB_PASSWORD` | PostgreSQL password              |
| `DB_HOST`     | usually `localhost`             |
| `DB_PORT`     | usually `5432`                  |

### 4. Run migrations

```bash
python manage.py migrate
```

### 5. Create an admin (superuser) account

```bash
python manage.py createsuperuser
```
When prompted, or afterwards via the Django admin at `/admin/`, set the
user's `role` field to `ADMIN` so it can access `/api/v1/admin/...` endpoints
(the CLI `createsuperuser` command only sets `is_staff`/`is_superuser`; the
app's own `role` field is a separate, explicit business flag).

### 6. (Optional) Seed wallet configuration / limits

Limits are read from the `WalletConfiguration` table per currency, falling
back to `DEFAULT_WALLET_LIMITS` in settings if no row exists. To create one
explicitly, either use the Django admin at `/admin/` or:

```bash
python manage.py shell -c "
from apps.wallets.models import WalletConfiguration
WalletConfiguration.objects.create(
    currency='USD', max_single_deposit=200000, max_single_withdrawal=50000,
    max_daily_withdrawal=100000, max_single_transfer=100000, max_daily_transfer=500000,
)
"
```

Or via the API once you have an admin JWT:
`PUT /api/v1/config/limits/USD/`

### 7. Run the server

```bash
python manage.py runserver
```

The API is now available at `http://127.0.0.1:8000/`.

---

## Running tests

Tests run against `config.settings.testing`, which still targets PostgreSQL
(create a `test_wallet_db` — Django's test runner does this automatically
using `DB_USER`'s CREATEDB privilege).

```bash
python manage.py test
# or, using pytest:
pytest
```

Test coverage includes: wallet creation & one-active-wallet-per-currency,
deposit success/failure, withdrawal success/failure & insufficient balance,
frozen-wallet rejection, transfer success, self-transfer rejection, receiver
not found, insufficient balance on transfer, daily transfer/withdrawal
limits, atomic rollback on failure, idempotency/duplicate-request
prevention, transaction state-transition rules, admin freeze/unfreeze,
admin balance adjustment, and role-based authorization (customer vs admin,
own-wallet vs others').

---

## API overview

Base URL: `http://127.0.0.1:8000/api/v1/`

Interactive docs: `http://127.0.0.1:8000/swagger/` and `/redoc/`.

### Auth — `/api/v1/auth/`
| Method | Path            | Description                          |
|--------|-----------------|---------------------------------------|
| POST   | `register/`     | Create a customer account, returns JWT pair |
| POST   | `login/`        | Obtain access + refresh tokens        |
| POST   | `refresh/`      | Refresh an access token               |
| POST   | `logout/`       | Blacklist a refresh token             |
| GET    | `me/`           | Current authenticated user profile    |

### Wallet (customer) — `/api/v1/wallet/`
| Method | Path                          | Description                            |
|--------|-------------------------------|------------------------------------------|
| GET    | `/`                           | List my wallets (admins see all)         |
| POST   | `/`                           | Create a wallet: `{ "currency": "USD" }` |
| GET    | `/{wallet_id}/`               | View a wallet                            |
| POST   | `deposit/`                    | `{ "wallet_id", "amount", "description"? }` |
| POST   | `withdraw/`                   | `{ "wallet_id", "amount", "description"? }` |
| POST   | `transfer/`                   | `{ "sender_wallet_id", "recipient_wallet_id", "amount", "description"? }` |
| GET    | `transactions/`               | History; filters: `wallet_id, type, status, date_from, date_to, amount_min, amount_max, reference` (paginated) |
| GET    | `transactions/{id}/`          | Transaction detail incl. ledger entries  |

> **Idempotency:** send an `Idempotency-Key` header on `deposit/`,
> `withdraw/`, and `transfer/` requests. A repeated request with the same
> key and the same operation returns the original result instead of
> reprocessing; the same key reused with a *different* payload is rejected
> with `409 IDEMPOTENCY_CONFLICT`.

> **Note on the transfer endpoint:** the project specification's example
> payload omits a sender wallet id (only `recipient_wallet_id` is shown).
> Since a customer may hold several wallets (one per currency), this
> implementation requires an explicit `sender_wallet_id` so the source of
> funds is never ambiguous.

### Admin — `/api/v1/admin/`  (requires `role=ADMIN`)
| Method | Path                                       | Description                          |
|--------|---------------------------------------------|----------------------------------------|
| GET    | `users/`                                    | List users                             |
| GET    | `wallets/`                                  | List all wallets                       |
| POST   | `wallets/{id}/freeze/`                      | Freeze a wallet                        |
| POST   | `wallets/{id}/unfreeze/`                    | Unfreeze a wallet                      |
| POST   | `wallets/{id}/adjust-balance/`              | `{ "amount", "reason" }` — controlled, audited balance correction |
| GET    | `transactions/`                             | All transactions (filter `status=FAILED` to investigate failures) |
| GET    | `transactions/{id}/`                        | Transaction detail                     |

### Configuration — `/api/v1/config/`
| Method | Path                    | Description                                       |
|--------|--------------------------|----------------------------------------------------|
| GET    | `limits/{currency}/`    | View effective limits (any authenticated user)     |
| PUT    | `limits/{currency}/`    | Set limits for a currency (admin only)             |

---

## Business rules implemented

- **One active wallet per currency per user** — enforced by a partial
  unique DB constraint (`ACTIVE`/`FROZEN` statuses) plus a service-layer
  check.
- **Frozen wallets** — deposits, withdrawals, and transfers are rejected;
  balance and history remain viewable.
- **Deposit** — validates ownership, active status, positive amount,
  max single-deposit limit, and duplicate-transaction protection.
- **Withdrawal** — validates ownership, active status, positive amount,
  max single-withdrawal limit, max daily-withdrawal limit, and sufficient
  balance. Balance can never go negative (enforced by a DB `CHECK`
  constraint in addition to the service-layer check).
- **Transfer** — the most important business feature. Validates both
  wallets exist and are distinct and `ACTIVE`, matching currencies,
  positive amount, sufficient sender balance, max single/daily transfer
  limits, idempotency, and duplicate-transaction protection. Debit,
  credit, and transaction creation happen inside a single
  `django.db.transaction.atomic()` block; any failure rolls back the
  entire operation with no partial transfer. Row-level locking
  (`select_for_update`) with a deterministic lock order (lowest wallet id
  first) protects balances under concurrent requests and avoids deadlocks.
- **Idempotency** — an `Idempotency-Key` header is honored across deposit,
  withdrawal, and transfer; the key is stored uniquely on the
  `Transaction` row at the database level.
- **Transaction references** — generated as `TXN-YYYYMMDD-######`,
  guaranteed unique via a DB unique constraint plus a retry loop.
- **Transaction state machine** — `PENDING → COMPLETED|FAILED|CANCELLED`
  only; backward or lateral transitions (e.g. `COMPLETED → PENDING`) are
  rejected by `domain/states.py`.
- **Admin balance adjustment** — never a raw `PUT`/`PATCH` on the wallet;
  only through `POST /adjust-balance/`, which requires admin auth, a
  non-empty `reason`, cannot drive the balance negative, and always
  creates an auditable `Transaction` (`type=ADJUSTMENT`) + ledger entry.
- **Auditability** — every balance-affecting operation writes one or more
  immutable `WalletTransaction` ledger rows (debit/credit + resulting
  balance), independent of the mutable `Wallet.balance`, so history can be
  reconciled.

---

## Security notes

- Passwords are hashed by Django's password hasher; the raw hash is never
  serialized or returned by any endpoint.
- All secrets/config come from environment variables (`.env`, never
  committed — see `.env.example`).
- CORS is restricted to `CORS_ALLOWED_ORIGINS` (defaults to the local
  frontend dev origins only).
- Every domain/business exception is mapped to a clean JSON error body via
  `api/exception_handler.py`; unexpected exceptions are logged server-side
  and returned to the client as a generic `500 INTERNAL_ERROR` with no
  stack trace or internal detail.
- Clients never set `status` or `balance` directly — these are only ever
  mutated by the service layer as a result of a validated business
  operation.

---

## Frontend integration

- API base URL (local): `http://127.0.0.1:8000/api/v1/`
- CORS: set `CORS_ALLOWED_ORIGINS` in `.env` to your frontend's local
  origin (defaults to `http://localhost:3000` and `http://127.0.0.1:3000`).
- Auth: send `Authorization: Bearer <access_token>` on every request after
  login/register; refresh via `POST /api/v1/auth/refresh/` when the access
  token expires.
