#!/bin/sh
# Container entrypoint: apply pending migrations, then serve Django on Granian.
# Hosts without a separate migrate step (Render's free plan) need the first.
# Set MIGRATE_ON_START=0 where migrations run elsewhere.
set -e

if [ "${MIGRATE_ON_START:-1}" = "1" ]; then
  python manage.py migrate --noinput
fi

# One worker keeps django-prometheus metrics in a single registry;
# scale with blocking threads or more containers.
exec granian --interface wsgi config.wsgi:application \
  --host 0.0.0.0 --port "${PORT:-8000}" \
  --workers 1 --blocking-threads 8 --backpressure 64 --respawn-failed-workers \
  --static-path-route /static --static-path-mount "$PWD/staticfiles"
