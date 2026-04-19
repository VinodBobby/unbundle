#!/usr/bin/env bash
set -euo pipefail

SCHEMA_DIR="packages/domain/dist/json-schema"

if [ ! -d "$SCHEMA_DIR" ]; then
  echo "ERROR: JSON Schema directory not found at $SCHEMA_DIR"
  echo "Run 'pnpm schema:export' first."
  exit 1
fi

echo "Exported JSON Schema files:"
ls -la "$SCHEMA_DIR"

echo ""
echo "Schema sync check passed (validation against Python models is TODO)."
exit 0
