FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
WORKDIR /app

RUN useradd --create-home --uid 10001 kusa
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY --chown=kusa:kusa . .
RUN DJANGO_DEBUG=1 python manage.py collectstatic --noinput && chmod +x start.sh

USER kusa
EXPOSE 8000
# start.sh applies migrations (MIGRATE_ON_START=0 to skip), then serves
# standard (WSGI) Django on Granian, on $PORT (default 8000).
CMD ["./start.sh"]
