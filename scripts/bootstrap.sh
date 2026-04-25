#!/usr/bin/env bash
set -euo pipefail

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from template. Fill secrets before production."
fi

npm install --workspace backend
echo "Dependencies installed"
