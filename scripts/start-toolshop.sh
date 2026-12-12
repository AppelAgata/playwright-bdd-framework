#!/usr/bin/env bash
# Starts a private copy of the Toolshop for the test run and seeds a fresh database.
set -euo pipefail

compose="docker compose -f ci/toolshop.compose.yml"

$compose up -d --quiet-pull

echo "Migrating and seeding the database..."
seeded=false
for _ in $(seq 1 40); do
  if $compose exec -T laravel-api php artisan migrate:fresh --seed --force; then
    seeded=true
    break
  fi
  sleep 3
done
if [ "$seeded" != true ]; then
  echo "Database did not become ready" >&2
  $compose logs --tail 50
  exit 1
fi

wait_for() {
  local url=$1
  echo "Waiting for $url ..."
  for _ in $(seq 1 120); do
    if curl -fsS -o /dev/null "$url"; then
      echo "$url is up"
      return 0
    fi
    sleep 3
  done
  echo "$url did not respond" >&2
  $compose logs --tail 50
  exit 1
}

wait_for "http://localhost:8091/products"
wait_for "http://localhost:4200"
