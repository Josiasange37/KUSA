#!/usr/bin/env bash
# Local KUSA stack without Docker: private PostgreSQL (5433), Redis with AOF
# (6380), Django (8000), Celery workers per queue + beat, Flower (5555),
# celery-exporter (9808), Prometheus (9090), Grafana (3001).
#   infra/dev.sh up | down | status
# Processes are tracked by pidfile only, so nothing else on the machine is touched.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
I="$ROOT/.infra"; RUN="$I/run"; LOGS="$I/logs"; BACK="$ROOT/backend"; PY="$BACK/.venv/bin"
mkdir -p "$RUN" "$LOGS"
PGPW="$(cat "$I/secrets/pg_password")"; RPW="$(cat "$I/secrets/redis_password")"
BROKER="redis://:$RPW@127.0.0.1:6380/1"

alive() { [[ -f "$RUN/$1.pid" ]] && kill -0 "$(cat "$RUN/$1.pid")" 2>/dev/null; }

# start NAME COMMAND... — runs in its own session so the whole group can be stopped.
start() {
  local name="$1"; shift
  if alive "$name"; then echo "  $name already running"; return; fi
  # exec: the recorded pid is the service itself (and its session leader), and the
  # wrapper subshell does not keep the caller's stdout open.
  ( cd "$BACK" && exec setsid "$@" >>"$LOGS/$name.log" 2>&1 </dev/null ) &
  echo $! >"$RUN/$name.pid"
  echo "  $name started (pid $(cat "$RUN/$name.pid"))"
}

stop() {
  local name="$1"
  if alive "$name"; then kill -TERM -- "-$(cat "$RUN/$name.pid")" 2>/dev/null || kill -TERM "$(cat "$RUN/$name.pid")"; echo "  $name stopped"; fi
  rm -f "$RUN/$name.pid"
}

PROM_DIR="$(ls -d "$I"/prometheus-*/ 2>/dev/null | head -1)"
GRAF_DIR="$(ls -d "$I"/grafana-*/ 2>/dev/null | head -1)"

up() {
  echo "PostgreSQL"; pg_ctl -D "$I/pgdata" status >/dev/null 2>&1 || pg_ctl -D "$I/pgdata" -l "$LOGS/postgres.log" -o "-p 5433 -c listen_addresses=127.0.0.1 -k $RUN" start >/dev/null
  echo "Redis";      REDISCLI_AUTH="$RPW" redis-cli -p 6380 ping >/dev/null 2>&1 || redis-server "$I/redis.conf"
  echo "Django + Celery"
  # Standard WSGI Django on Granian, reloading on code changes. Granian serves
  # /static itself (runserver used to), so collect it first.
  (cd "$BACK" && "$PY/python" manage.py collectstatic --noinput -v0)
  start django         "$PY/granian" --interface wsgi config.wsgi:application --host 127.0.0.1 --port 8000 \
      --workers 1 --blocking-threads 8 --static-path-route /static --static-path-mount "$BACK/staticfiles" \
      --reload --reload-paths "$BACK/apps" --reload-paths "$BACK/config"
  start worker-high    "$PY/celery" -A config worker -Q kusa.high_priority -n "high@%h" -c 4 -l info
  start worker-default "$PY/celery" -A config worker -Q kusa.default,kusa.low_priority -n "default@%h" -c 2 -l info
  start beat           "$PY/celery" -A config beat -l info -s "$RUN/celerybeat-schedule"
  start flower         "$PY/celery" -A config flower --address=127.0.0.1 --port=5555 --basic-auth="ops:$(cat "$I/secrets/flower_password")"
  echo "Monitoring"
  start celery-exporter "$I/bin/celery-exporter" --broker-url="$BROKER" --port=9808
  [[ -n "$PROM_DIR" ]] && start prometheus "$PROM_DIR/prometheus" --config.file="$ROOT/infra/prometheus/prometheus.local.yml" \
      --storage.tsdb.path="$I/prometheus-data" --web.listen-address=127.0.0.1:9090
  [[ -n "$GRAF_DIR" ]] && PROMETHEUS_URL=http://127.0.0.1:9090 GRAFANA_DASHBOARDS_DIR="$ROOT/infra/grafana/dashboards" \
      GF_SERVER_HTTP_ADDR=127.0.0.1 GF_SERVER_HTTP_PORT=3001 GF_PATHS_DATA="$I/grafana-data" GF_PATHS_LOGS="$LOGS" \
      GF_PATHS_PROVISIONING="$ROOT/infra/grafana/provisioning" GF_SECURITY_ADMIN_PASSWORD="$(cat "$I/secrets/grafana_password")" \
      GF_USERS_ALLOW_SIGN_UP=false GF_ANALYTICS_REPORTING_ENABLED=false GF_ANALYTICS_CHECK_FOR_UPDATES=false \
      start grafana "$GRAF_DIR/bin/grafana" server --homepath "$GRAF_DIR"
  status
}

down() {
  for n in grafana prometheus celery-exporter flower beat worker-default worker-high django; do stop "$n"; done
  if REDISCLI_AUTH="$RPW" redis-cli -p 6380 ping >/dev/null 2>&1; then REDISCLI_AUTH="$RPW" redis-cli -p 6380 shutdown >/dev/null 2>&1 || true; echo "  redis stopped (AOF flushed)"; fi
  pg_ctl -D "$I/pgdata" status >/dev/null 2>&1 && pg_ctl -D "$I/pgdata" stop -m fast >/dev/null && echo "  postgres stopped"
  return 0
}

status() {
  printf '%-16s %s\n' postgres "$(pg_ctl -D "$I/pgdata" status >/dev/null 2>&1 && echo up || echo down)"
  printf '%-16s %s\n' redis "$(REDISCLI_AUTH="$RPW" redis-cli -p 6380 ping 2>/dev/null | grep -q PONG && echo up || echo down)"
  for n in django worker-high worker-default beat flower celery-exporter prometheus grafana; do
    printf '%-16s %s\n' "$n" "$(alive "$n" && echo "up (pid $(cat "$RUN/$n.pid"))" || echo down)"
  done
}

case "${1:-status}" in up) up ;; down) down ;; status) status ;; *) echo "usage: $0 up|down|status"; exit 1 ;; esac
