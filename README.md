# KUSA

KUSA is a payment integration product for businesses in Cameroon and CEMAC. The repository contains a Next.js frontend at the root and a Django Ninja backend in [`backend/`](backend/).

## Backend

The Django service owns merchant accounts, app-scoped test API keys, payment links, payment intents, transaction events, idempotency records and contact requests. Redis backs its cache, sessions and rate limits and is the Celery broker; Celery sends emails and runs periodic cleanup; django-prometheus serves `/metrics`; Sentry reports errors. Its API schema is at `/api/v1/docs` while the server is running.

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
granian --interface wsgi config.wsgi:application --host 127.0.0.1 --port 8000 --reload
# second terminal
celery -A config worker -B -Q kusa -l info
```

Local development uses SQLite. Set `DATABASE_URL` to a PostgreSQL URL for shared environments. Set `DJANGO_SECRET_KEY`, `DJANGO_ALLOWED_HOSTS`, `DJANGO_CORS_ALLOWED_ORIGINS`, and `DJANGO_CSRF_TRUSTED_ORIGINS` for deployment.

See [`backend/README.md`](backend/README.md) for endpoints, authentication, and API examples.

## Frontend

The Next.js site is at the repository root and uses the Django backend for sign-up, sign-in, password reset, the merchant dashboard, payment links, the public payment page and the contact form. It proxies `/api/v1` to Django, so Django's session cookie is first-party for the browser and its Server Components.

```bash
npm install
echo "DJANGO_API_URL=http://127.0.0.1:8000" > .env.local
npm run dev
```

Without `DJANGO_API_URL`, the site runs in a local demo mode with sample data and no persistence.

## Payment status

Test API calls can create persisted pending payment intents. They do not call Orange Money, MTN MoMo, card, or PayPal, and they do not debit a customer. Provider adapters, signed callbacks, webhook workers, settlement reconciliation, and payout operations are future backend phases.
