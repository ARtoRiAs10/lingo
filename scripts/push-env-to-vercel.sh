#!/usr/bin/env bash
# Sync local .env values into Vercel Environment Variables (production, preview, development).
# Never prints values. Safe to re-run: existing vars are removed first (fixes
# "already exists for the target ..." errors), then re-added from .env via stdin.
#
# Usage (once):
#   npm install -g vercel   (or use npx vercel)
#   vercel login
#   vercel link             # pick/create the Lingo project, creates .vercel/
#   bash scripts/push-env-to-vercel.sh
#   # then: Vercel Dashboard -> Deployments -> Redeploy (env changes need a redeploy)
#
# Dry run (lists keys/targets only, no changes, no vercel CLI needed):
#   DRY_RUN=1 bash scripts/push-env-to-vercel.sh
set -euo pipefail

ENV_FILE="${ENV_FILE:-.env}"
TARGETS=(production preview development)

if [ "${DRY_RUN:-0}" != "1" ]; then
  command -v vercel >/dev/null 2>&1 || { echo "ERROR: vercel CLI not found. Run: npm install -g vercel && vercel login && vercel link"; exit 1; }
  [ -f .vercel/project.json ] || { echo "ERROR: not linked. Run: vercel link"; exit 1; }
fi
[ -f "$ENV_FILE" ] || { echo "ERROR: $ENV_FILE not found"; exit 1; }

while IFS='=' read -r KEY VALUE; do
  # trim key whitespace/quotes on value
  KEY="$(printf '%s' "$KEY" | tr -d ' \r')"
  [ -z "$KEY" ] && continue
  case "$KEY" in \#*) continue;; esac
  VALUE="$(printf '%s' "$VALUE" | sed -e 's/^\r$//' -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//")"
  [ -z "$VALUE" ] && continue
  for TARGET in "${TARGETS[@]}"; do
    if [ "${DRY_RUN:-0}" = "1" ]; then
      echo "[dry-run] would set $KEY for $TARGET"
    else
      vercel env rm "$KEY" "$TARGET" --yes >/dev/null 2>&1 || true
      printf '%s' "$VALUE" | vercel env add "$KEY" "$TARGET" >/dev/null && echo "OK  $KEY -> $TARGET" || echo "FAIL $KEY -> $TARGET"
    fi
  done
done < "$ENV_FILE"

if [ "${DRY_RUN:-0}" != "1" ]; then
  echo "Done. Now redeploy: Vercel Dashboard -> Deployments -> ... -> Redeploy (NEXT_PUBLIC_* vars are baked in at build time)."
fi
