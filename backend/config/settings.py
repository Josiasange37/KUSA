import os
import sys
from pathlib import Path
from urllib.parse import unquote, urlparse

from corsheaders.defaults import default_headers
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

DEBUG = os.getenv("DJANGO_DEBUG", "0").lower() in {"1", "true", "yes"}
SECRET_KEY = os.getenv("DJANGO_SECRET_KEY")
if not SECRET_KEY:
    if not DEBUG:
        raise RuntimeError("DJANGO_SECRET_KEY must be set when DJANGO_DEBUG is disabled.")
    SECRET_KEY = "local-only-insecure-kusa-development-key"

ALLOWED_HOSTS = [host.strip() for host in os.getenv("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1").split(",") if host.strip()]
CSRF_TRUSTED_ORIGINS = [origin.strip() for origin in os.getenv("DJANGO_CSRF_TRUSTED_ORIGINS", "").split(",") if origin.strip()]

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
    "django_prometheus",
    "ninja",
    "apps.accounts",
    "apps.applications",
    "apps.payments",
    "apps.support",
]

MIDDLEWARE = [
    "django_prometheus.middleware.PrometheusBeforeMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "django_prometheus.middleware.PrometheusAfterMiddleware",
]

ROOT_URLCONF = "config.urls"
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    }
]
WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

database_url = os.getenv("DATABASE_URL")
if database_url:
    parsed_database_url = urlparse(database_url)
    if parsed_database_url.scheme not in {"postgres", "postgresql"}:
        raise RuntimeError("DATABASE_URL must use the postgresql:// scheme.")
    DATABASES = {
        "default": {
            "ENGINE": "django_prometheus.db.backends.postgresql",
            "NAME": unquote(parsed_database_url.path.lstrip("/")),
            "USER": unquote(parsed_database_url.username or ""),
            "PASSWORD": unquote(parsed_database_url.password or ""),
            "HOST": parsed_database_url.hostname or "localhost",
            "PORT": parsed_database_url.port or 5432,
            "CONN_MAX_AGE": int(os.getenv("DB_CONN_MAX_AGE", "60")),
            "OPTIONS": {"sslmode": os.getenv("DB_SSLMODE", "prefer")},
        }
    }
else:
    DATABASES = {"default": {"ENGINE": "django_prometheus.db.backends.sqlite3", "NAME": BASE_DIR / "db.sqlite3"}}

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "fr-fr"
TIME_ZONE = "Africa/Douala"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

CORS_ALLOWED_ORIGINS = [origin.strip() for origin in os.getenv("DJANGO_CORS_ALLOWED_ORIGINS", "").split(",") if origin.strip()]
CORS_ALLOW_HEADERS = [*default_headers, "idempotency-key"]
CORS_ALLOW_CREDENTIALS = True

# The Next.js site proxies /api/v1 to this service, so these cookies live on the
# site's own domain and are shared by the browser and the Next.js server.
SESSION_COOKIE_NAME = "kusa_session"
CSRF_COOKIE_NAME = "kusa_csrftoken"
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"
CSRF_COOKIE_SAMESITE = "Lax"
SESSION_COOKIE_SECURE = not DEBUG
CSRF_COOKIE_SECURE = not DEBUG
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = "DENY"
DATA_UPLOAD_MAX_MEMORY_SIZE = 1_048_576

# Public site used in links sent by email (password reset).
FRONTEND_URL = os.getenv("DJANGO_FRONTEND_URL", "http://localhost:3000").rstrip("/")
PASSWORD_RESET_TIMEOUT = 60 * 60 * 2

EMAIL_BACKEND = os.getenv(
    "DJANGO_EMAIL_BACKEND",
    "django.core.mail.backends.console.EmailBackend" if DEBUG else "django.core.mail.backends.smtp.EmailBackend",
)
EMAIL_HOST = os.getenv("DJANGO_EMAIL_HOST", "localhost")
EMAIL_PORT = int(os.getenv("DJANGO_EMAIL_PORT", "587"))
EMAIL_HOST_USER = os.getenv("DJANGO_EMAIL_HOST_USER", "")
EMAIL_HOST_PASSWORD = os.getenv("DJANGO_EMAIL_HOST_PASSWORD", "")
EMAIL_USE_TLS = os.getenv("DJANGO_EMAIL_USE_TLS", "1") == "1"
EMAIL_TIMEOUT = 10
DEFAULT_FROM_EMAIL = os.getenv("DJANGO_DEFAULT_FROM_EMAIL", "KUSA <no-reply@kusa.cm>")
# Inbox that receives the site's contact requests.
CONTACT_NOTIFY_EMAIL = os.getenv("KUSA_CONTACT_NOTIFY_EMAIL", "contact@kusa.cm")

if not DEBUG:
    SECURE_SSL_REDIRECT = os.getenv("DJANGO_SECURE_SSL_REDIRECT", "1") == "1"
    # HSTS. Browsers reach Django only through the Next.js site's /api/v1
    # rewrite, so a Strict-Transport-Security header sent from here would be
    # applied by browsers to the public site's domain (and, with
    # includeSubDomains/preload, to every subdomain). The front host (e.g.
    # Vercel) already sends HSTS for that domain, so Django sends none by
    # default. DJANGO_HSTS_HANDLED_BY_PROXY=1 records that decision and silences
    # the deploy check security.W004; without it the check keeps warning.
    SECURE_HSTS_SECONDS = int(os.getenv("DJANGO_HSTS_SECONDS", "0"))
    SECURE_HSTS_INCLUDE_SUBDOMAINS = SECURE_HSTS_SECONDS > 0
    SECURE_HSTS_PRELOAD = SECURE_HSTS_SECONDS > 0
    HSTS_HANDLED_BY_PROXY = os.getenv("DJANGO_HSTS_HANDLED_BY_PROXY", "0").lower() in {"1", "true", "yes"}
    if HSTS_HANDLED_BY_PROXY and SECURE_HSTS_SECONDS == 0:
        SILENCED_SYSTEM_CHECKS = ["security.W004"]

# ── Redis: cache, sessions, rate limits ──────────────────────────────────────
REDIS_URL = os.getenv("REDIS_URL", "")
if REDIS_URL:
    CACHES = {
        "default": {
            "BACKEND": "django_prometheus.cache.backends.redis.RedisCache",
            "LOCATION": REDIS_URL,
            "KEY_PREFIX": "kusa",
            "TIMEOUT": 300,
        }
    }
    # Sessions are read from Redis and written through to the database.
    SESSION_ENGINE = "django.contrib.sessions.backends.cached_db"
else:
    CACHES = {"default": {"BACKEND": "django_prometheus.cache.backends.locmem.LocMemCache"}}

# Requests reach Django through the Next.js site, which forwards the visitor's
# address in X-Forwarded-For. Rate limits key on that address.
NINJA_NUM_PROXIES = int(os.getenv("DJANGO_NUM_PROXIES", "1"))

# ── Celery ───────────────────────────────────────────────────────────────────
CELERY_BROKER_URL = os.getenv("CELERY_BROKER_URL", REDIS_URL)
# Queues are prefixed "kusa." so a worker never takes another project's tasks.
#   kusa.high_priority  payment initiation, provider callbacks, status polling
#   kusa.default        emails and other user-facing side effects
#   kusa.low_priority   reconciliation sweeps, settlement reports, housekeeping
# Workers: `-Q kusa.high_priority` and `-Q kusa.default,kusa.low_priority`.
from kombu import Queue  # noqa: E402

CELERY_TASK_QUEUES = (
    Queue("kusa.high_priority", routing_key="kusa.high_priority"),
    Queue("kusa.default", routing_key="kusa.default"),
    Queue("kusa.low_priority", routing_key="kusa.low_priority"),
)
CELERY_TASK_DEFAULT_QUEUE = "kusa.default"
CELERY_TASK_DEFAULT_ROUTING_KEY = "kusa.default"
CELERY_TASK_ROUTES = [
    {
        "apps.payments.tasks.initiate_*": {"queue": "kusa.high_priority"},
        "apps.payments.tasks.poll_*": {"queue": "kusa.high_priority"},
        "apps.payments.tasks.process_*_callback": {"queue": "kusa.high_priority"},
        "apps.payments.tasks.reconcile_*": {"queue": "kusa.low_priority"},
        "apps.payments.tasks.*report*": {"queue": "kusa.low_priority"},
        "apps.payments.tasks.purge_*": {"queue": "kusa.low_priority"},
        "apps.accounts.tasks.clear_expired_sessions": {"queue": "kusa.low_priority"},
    }
]
# Events feed Flower and celery-exporter.
CELERY_WORKER_SEND_TASK_EVENTS = True
CELERY_TASK_SEND_SENT_EVENT = True
# A task whose worker dies is redelivered instead of lost.
CELERY_TASK_REJECT_ON_WORKER_LOST = True
CELERY_BROKER_TRANSPORT_OPTIONS = {"visibility_timeout": 60 * 60}
CELERY_TASK_ALWAYS_EAGER = not CELERY_BROKER_URL
CELERY_TASK_EAGER_PROPAGATES = DEBUG
CELERY_TASK_IGNORE_RESULT = True
CELERY_TASK_ACKS_LATE = True
CELERY_WORKER_PREFETCH_MULTIPLIER = 1
CELERY_TASK_TIME_LIMIT = 60
CELERY_TASK_SOFT_TIME_LIMIT = 45
CELERY_BROKER_CONNECTION_RETRY_ON_STARTUP = True
CELERY_TIMEZONE = TIME_ZONE
CELERY_BEAT_SCHEDULE = {
    "purge-expired-idempotency-keys": {
        "task": "apps.payments.tasks.purge_expired_idempotency_keys",
        "schedule": 60 * 60,
    },
    "clear-expired-sessions": {
        "task": "apps.accounts.tasks.clear_expired_sessions",
        "schedule": 60 * 60 * 24,
    },
}

# ── Tests ────────────────────────────────────────────────────────────────────
# `manage.py test` never touches Redis, a broker, SMTP or Sentry.
TESTING = len(sys.argv) > 1 and sys.argv[1] == "test"
if TESTING:
    CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}
    SESSION_ENGINE = "django.contrib.sessions.backends.db"
    CELERY_BROKER_URL = "memory://"
    CELERY_TASK_ALWAYS_EAGER = True
    CELERY_TASK_EAGER_PROPAGATES = True
    EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]

# ── Prometheus ───────────────────────────────────────────────────────────────
# /metrics requires "Authorization: Bearer <token>" when this is set. Without a
# token the endpoint is open in DEBUG and disabled otherwise.
PROMETHEUS_METRICS_TOKEN = os.getenv("PROMETHEUS_METRICS_TOKEN", "")
PROMETHEUS_EXPORT_MIGRATIONS = False

# ── Sentry ───────────────────────────────────────────────────────────────────
SENTRY_DSN = "" if TESTING else os.getenv("SENTRY_DSN", "")
if SENTRY_DSN:
    import sentry_sdk
    from sentry_sdk.integrations.celery import CeleryIntegration
    from sentry_sdk.integrations.django import DjangoIntegration
    from sentry_sdk.integrations.redis import RedisIntegration

    sentry_sdk.init(
        dsn=SENTRY_DSN,
        integrations=[DjangoIntegration(), CeleryIntegration(monitor_beat_tasks=True), RedisIntegration()],
        environment=os.getenv("SENTRY_ENVIRONMENT", "development" if DEBUG else "production"),
        release=os.getenv("SENTRY_RELEASE") or None,
        traces_sample_rate=float(os.getenv("SENTRY_TRACES_SAMPLE_RATE", "0.1")),
        # Never attach cookies, auth headers, emails or IPs to events.
        send_default_pii=False,
    )

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "root": {"handlers": ["console"], "level": os.getenv("DJANGO_LOG_LEVEL", "INFO")},
}
