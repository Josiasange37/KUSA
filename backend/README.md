# KUSA Django backend

Django + Django Ninja service for merchant accounts, applications, payment links and payment intents. Redis backs the cache, sessions and rate limits and is the Celery broker; Celery sends emails and runs periodic cleanup; django-prometheus exposes metrics; Sentry reports errors.

## Local setup

```bash
python3 -m venv .venv            # or: uv venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
granian --interface wsgi config.wsgi:application --host 127.0.0.1 --port 8000 --reload
# or run the whole stack (Postgres, Redis, workers, monitoring): ../infra/dev.sh up
```

In a second terminal, the worker and the scheduler:

```bash
celery -A config worker -B -Q kusa -l info
```

`-B` embeds Celery beat for local work; in production run `celery -A config beat` as its own single process. KUSA's tasks use their own `kusa` queue: never point a worker at a Redis database another project uses without `-Q kusa`.

Without `REDIS_URL`, Django uses an in-process cache and Celery tasks run inline in the request, so the API still works with no Redis and no worker.

- API docs: `http://127.0.0.1:8000/api/v1/docs`
- Health: `http://127.0.0.1:8000/health/`
- Metrics: `http://127.0.0.1:8000/metrics` (open in DEBUG; otherwise requires `Authorization: Bearer $PROMETHEUS_METRICS_TOKEN`)

The Next.js site proxies `/api/v1` to this service (`DJANGO_API_URL` in the site's env), so the session (`kusa_session`) and CSRF (`kusa_csrftoken`) cookies live on the site's own domain.

## Endpoints

### Merchant session (cookie + CSRF on writes)

- `GET /auth/csrf`, `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- `POST /auth/password-reset` — always answers 202; queues a reset email when the address has an account
- `POST /auth/password-reset/confirm` — `{uid, token, password}` from the emailed link
- `POST /auth/email/verify` — `{token}` from the sign-up email (3 days; `invalid_verification_link` when bad or expired; repeating it is harmless)
- `POST /auth/email/resend` — session; sends a fresh link in the sign-up language, no-op once verified (3/min, 10/h per user)
- `GET /applications`, `POST /applications` (returns the test key once)
- `POST /applications/{id}/api-keys/rotate`, `DELETE /applications/{id}/api-keys/{key_id}`
- `GET /applications/{id}/payments?days=30&limit=500` — payments with their events, for the dashboard
- `GET|POST /applications/{id}/payment-links`, `PATCH /applications/{id}/payment-links/{link_id}`
- `GET /applications/{id}/payouts?days=90&limit=100` — payouts for any active member (read-only; created in the admin for now)

### Application API key (`Authorization: Bearer <test-key>`)

- `POST /payments` (requires `Idempotency-Key`), `GET /payments`, `GET /payments/{id}`
- `POST|GET /payment-links`, `GET|PATCH /payment-links/{id}`

### Public

- `GET /public/payment-links/{public_id}` — what the customer-facing payment page shows
- `POST /contact` — stores the site's contact request and emails the team

Errors use `{ "error": { "code", "message", "details?" } }`. Sign-in, sign-up, password reset and contact are rate-limited per client address (`rate_limited`, HTTP 429), counted in Redis.

## Tests

```bash
python manage.py test
```

Tests use an in-process cache, run Celery tasks inline and keep emails in memory: they never touch Redis, a broker, SMTP or Sentry. Shared helpers live in `config/testing.py`.

## Celery tasks

| Task | When |
| --- | --- |
| `apps.accounts.tasks.send_password_reset_email` | after a reset request (retries on SMTP errors) |
| `apps.accounts.tasks.send_verification_email` | after sign-up and on resend (retries on SMTP errors) |
| `apps.support.tasks.notify_contact_request` | after a contact request (retries on SMTP errors) |
| `apps.payments.tasks.purge_expired_idempotency_keys` | hourly (beat) |
| `apps.accounts.tasks.clear_expired_sessions` | daily (beat) |

## Configuration

See `.env.example`. Production needs at least `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0`, `DATABASE_URL` (PostgreSQL), `REDIS_URL`, SMTP settings, `DJANGO_FRONTEND_URL`, the site origin in `DJANGO_CSRF_TRUSTED_ORIGINS` and `DJANGO_CORS_ALLOWED_ORIGINS`, `PROMETHEUS_METRICS_TOKEN`, and `SENTRY_DSN`. Sentry runs with `send_default_pii=False`.

### HSTS

Browsers reach Django only through the site's `/api/v1` rewrite, so any `Strict-Transport-Security` header Django sent would be applied by browsers to the public site's domain (and, with `includeSubDomains`/`preload`, to all of its subdomains). The front host (Vercel) already sends HSTS for the site, so Django sends none by default (`DJANGO_HSTS_SECONDS=0`).

`manage.py check --deploy` therefore warns `security.W004`. Set `DJANGO_HSTS_HANDLED_BY_PROXY=1` once you have confirmed the front host sends HSTS: the warning is then silenced on purpose. Leave the flag unset and the check keeps warning. If Django is ever exposed to browsers directly, set `DJANGO_HSTS_SECONDS` instead (it also enables `includeSubDomains` and `preload`).

## Current limits

Payment creation records a pending intent, its first event and an outbox row. No payment provider is called and nothing is debited. The outbox has no delivery worker yet (there are no webhook endpoints to deliver to). Payouts are modelled read-only: operations create and update them in the Django admin, and nothing moves money. Email verification is soft: `email_verified` is reported in `/auth/me`, sign-in works without it, and accounts created before it existed start unverified.
