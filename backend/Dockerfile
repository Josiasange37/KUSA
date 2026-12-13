FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
WORKDIR /app

RUN useradd --create-home --uid 10001 kusa
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY --chown=kusa:kusa . .
RUN DJANGO_DEBUG=1 python manage.py collectstatic --noinput

USER kusa
EXPOSE 8000
# Standard (WSGI) Django served by Granian. One worker keeps django-prometheus
# metrics in a single registry; scale with blocking threads or more containers.
CMD ["granian", "--interface", "wsgi", "config.wsgi:application", \
     "--host", "0.0.0.0", "--port", "8000", "--workers", "1", "--blocking-threads", "8", \
     "--backpressure", "64", "--respawn-failed-workers", \
     "--static-path-route", "/static", "--static-path-mount", "/app/staticfiles"]
