#!/bin/sh
# Usage: sh tools/set-db-id.sh <database_id>
# Puts your D1 database id into all five Wrangler config files.
[ -z "$1" ] && { echo "Usage: sh tools/set-db-id.sh <database_id>"; exit 1; }
for f in wrangler.toml wrangler.admin.toml wrangler.students.toml wrangler.parents.toml wrangler.teachers.toml; do
  sed -i "s/REPLACE_WITH_YOUR_D1_DATABASE_ID/$1/" "$f" && echo "updated $f"
done
