# KUSA backend architecture

## Product and current status

KUSA aggregates payment methods for businesses in Cameroon and the CEMAC region. The backend is a Django monolith with Django Ninja for versioned APIs and PostgreSQL as the shared deployment database. SQLite is only the local default. Redis holds the cache, sessions and rate-limit counters and is the Celery broker. Celery runs emails and periodic jobs. django-prometheus exports metrics and Sentry collects errors and traces. The Next.js site is connected to Django through a same-origin `/api/v1` proxy.

The first backend slice includes account registration and sessions, merchant membership, app creation, per-app test API keys, app-scoped payment links and payment intents, transaction events, an event outbox, and idempotency keys. Payment intents remain pending; no money movement is simulated or represented as successful.

## Tenant and application model

```mermaid
erDiagram
    USER ||--o{ MERCHANT_MEMBER : joins
    MERCHANT ||--o{ MERCHANT_MEMBER : has
    MERCHANT ||--o{ APPLICATION : owns
    APPLICATION ||--o{ API_KEY : authenticates
    APPLICATION ||--o{ PAYMENT_LINK : creates
    APPLICATION ||--o{ PAYMENT : receives
    PAYMENT ||--o{ PAYMENT_EVENT : records
    PAYMENT_EVENT ||--o| EVENT_OUTBOX : queues
    APPLICATION ||--o{ IDEMPOTENCY_KEY : scopes
    APPLICATION ||--o{ PAYOUT : settles
    APPLICATION ||--o{ WEBHOOK_ENDPOINT : configures
    WEBHOOK_ENDPOINT ||--o{ WEBHOOK_DELIVERY : receives
    PAYMENT ||--o{ LEDGER_TRANSACTION : posts
    LEDGER_TRANSACTION ||--|{ LEDGER_ENTRY : balances
```

The merchant owns applications. Each API key belongs to exactly one application. Payment links, payments, events, idempotency keys, payouts, webhooks, and ledger transactions all carry or derive their application scope. User-session endpoints derive merchant access from active membership. Integration endpoints derive application scope from the API key and never trust an application ID supplied by the caller.

New applications receive one test key. Only its SHA-256 digest and lookup prefix are stored. The full key is returned once. Rotation revokes the previous active test key and issues its replacement in one database transaction. Live keys remain disabled until provider operations and merchant verification exist.

## Runtime boundaries

```mermaid
flowchart LR
    Browser[Browser] -->|/api/v1 same-origin, session + CSRF| Site[Next.js site]
    Site -->|rewrite /api/v1 and server-side calls with forwarded cookies| API[Django Ninja]
    Client[Merchant server or app] -->|test API key| API
    API --> DB[(PostgreSQL)]
    API --> Redis[(Redis: cache, sessions, rate limits)]
    API -->|tasks| Broker[(Redis broker, kusa queue)]
    Broker --> Celery[Celery worker + beat]
    Celery --> DB
    API -.-> Prom[Prometheus /metrics]
    API -.-> Sentry[Sentry]
    API --> Outbox[Transactional event outbox]
    Outbox --> Worker[Webhook and reconciliation workers]
    Worker --> DB
    API --> Providers[Orange Money / MTN MoMo / card partners]
    Providers --> Callbacks[Verified provider callbacks]
    Callbacks --> API
```

Django owns authentication and data access. Use database transactions for application/key creation and payment/idempotency/event creation. Provider requests and webhook retries will run in background workers, not inside an HTTP request. The initial service records intent and outbox state but does not connect to providers.

## API surface

### User session routes

- `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, and `POST /api/v1/auth/logout` manage Django sessions.
- `GET /api/v1/auth/csrf` returns a CSRF token for browser writes.
- `GET /api/v1/auth/me` returns the signed-in user and their active merchant memberships.
- `GET /api/v1/applications` lists apps and safe key metadata for the current user.
- `POST /api/v1/applications` creates an app and its test key atomically.
- `POST /api/v1/applications/{id}/api-keys/rotate` and `DELETE /api/v1/applications/{id}/api-keys/{key_id}` manage test keys.

### Application-key routes

The integration API uses `Authorization: Bearer <api-key>`. Authentication resolves one `APIKey` record; all queries filter by its application and all writes derive the application from that key.

- `POST /api/v1/payments` creates a pending payment intent and requires `Idempotency-Key`.
- `GET /api/v1/payments` and `GET /api/v1/payments/{id}` provide app-scoped transaction history.
- `POST /api/v1/payment-links`, `GET /api/v1/payment-links`, `GET /api/v1/payment-links/{id}`, and `PATCH /api/v1/payment-links/{id}` manage links for that app.

Lists use bounded offset pagination. Responses use a stable `data` envelope and errors use `{ "error": { "code", "message", "details?" } }`.

## Data and payment lifecycle

- Amounts are integer XAF values. New intents enforce a minimum amount and fixed-link amount match.
- Payment creation, the initial event, outbox record, and idempotency record are written atomically.
- Reusing an idempotency key with the same request returns its original payment. Reusing it with a different request returns a conflict.
- The current payment status stays `pending`; provider charging and success/failure transitions are not implemented.
- Follow-up domain work adds payouts, a double-entry ledger, webhook endpoint configuration/delivery, provider callback deduplication, and settlement reconciliation.

## Security and operations

- Session-protected writes use Django Ninja's Django session auth and CSRF checks.
- API keys are random high-entropy secrets, stored as SHA-256 digests, compared in constant time, and never logged or returned after issuance.
- RLS is not part of this design; tenant isolation is enforced by Django membership authorization and querysets scoped to the authenticated merchant or resolved application key.
- CORS origins and CSRF trusted origins are explicit environment settings; credentials are not allowed from arbitrary origins.
- Password reset (Celery email), per-address rate limits (Redis), metrics (Prometheus) and error reporting (Sentry) are in place. Configure PostgreSQL, secret rotation, email verification, request IDs, redacted structured logs, provider credential storage, backups, and production alerts before launch.

## Delivery sequence

1. **Django foundation** — settings, sessions, merchant membership, API schemas, local migrations. (Started.)
2. **Application control plane** — create/list apps, one-time test keys, rotation and revocation. (Implemented in the first slice.)
3. **Payment API** — links, pending intents, app-scoped reads, idempotency, payment events, and outbox. (Implemented without provider processing.)
4. **Dashboard integration** — the site's auth, dashboard, payment links, public payment page and contact form use Django. (Done; Supabase removed.)
5. **Provider sandbox** — implement one partner adapter, signed callbacks, state transitions, and reconciliation.
6. **Money operations** — balanced ledger posting, payout records, webhook delivery workers, retries, and operational tooling.

## Database rollout

Use Django-generated migrations as the source of truth. Run `python manage.py makemigrations` after model changes, commit those migration files, apply to a development PostgreSQL database first, and then promote the same migration history through staging and production. Never create or rotate production keys through a database console; use the authenticated application API.
