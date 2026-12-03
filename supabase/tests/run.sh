#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C

cd "$(dirname "$0")/../.."
container=$(docker run --detach --rm --name "csitan-test-db-$$-$RANDOM" \
  -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17-alpine)
trap 'docker rm -f "$container" >/dev/null 2>&1 || true' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

# Wait for the final server. The init server only listens on a Unix socket.
for ((attempt = 0; attempt < 60; attempt++)); do
  if docker exec "$container" pg_isready -h 127.0.0.1 -U postgres -q; then
    break
  fi
  sleep 1
done
if ((attempt == 60)); then
  docker logs "$container" >&2
  exit 1
fi

for file in supabase/tests/stubs.sql supabase/migrations/*.sql; do
  docker exec -i "$container" psql -U postgres -v ON_ERROR_STOP=1 < "$file"
done
cat supabase/tests/scan.test.sql supabase/tests/live.test.sql |
  docker exec -i "$container" psql -U postgres -v ON_ERROR_STOP=1
echo 'ALL OK'
