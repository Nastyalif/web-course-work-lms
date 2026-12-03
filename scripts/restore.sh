#!/usr/bin/env bash
set -euo pipefail

target_database_url="$1"
dump_file="$2"
pg_restore --clean --if-exists --dbname="$target_database_url" "$dump_file"
