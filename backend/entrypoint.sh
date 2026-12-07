#!/bin/sh
set -e

echo "Waiting for database to be reachable..."
MAX_RETRIES=10
RETRY=0
until npx prisma migrate deploy 2>/dev/null; do
  RETRY=$((RETRY + 1))
  if [ "$RETRY" -ge "$MAX_RETRIES" ]; then
    echo "Database not reachable after $MAX_RETRIES attempts. Aborting."
    exit 1
  fi
  echo "Migration attempt $RETRY failed, retrying in 5s..."
  sleep 5
done

echo "Migrations applied. Starting server..."
exec node dist/server.js
