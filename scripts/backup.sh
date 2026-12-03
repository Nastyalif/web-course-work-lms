#!/usr/bin/env bash
set -euo pipefail

mkdir -p backups
timestamp=$(date +%Y%m%d%H%M%S)
pg_dump --format=custom --file="backups/lms-${timestamp}.dump" "$DATABASE_URL"
