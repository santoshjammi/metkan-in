#!/usr/bin/env bash
# Local development environment for the MITT website.
#
#   source scripts/dev-env.sh
#   npm run dev
#
# Why a script and not .env.local: the registry secret is a credential, and a
# credential belongs in the macOS Keychain, not in a plaintext file that gets
# copied into backups and screenshots. This exports it into the shell for one
# run; nothing is written to disk.
#
# What it sets:
#   MITT_REGISTRY_INGEST_URL     where the internal app is listening locally
#   MITT_REGISTRY_INGEST_SECRET  read from Keychain (service hermes-secret)
#   MITT_NOTIFY_WEBHOOK          the local sink, if you started one
#
# Create the secret once (already done on this machine):
#   security add-generic-password -U -s hermes-secret -a MITT_REGISTRY_INGEST_SECRET -w "$(openssl rand -hex 32)"
#
# To use a real mailbox instead of the sink, run ./scripts/setup-mail.sh once and
# leave MITT_NOTIFY_WEBHOOK unset.

set -u

if [ -z "${MITT_REGISTRY_INGEST_URL:-}" ]; then
  if curl -sf -o /dev/null -m 2 http://localhost:3300/; then
    export MITT_REGISTRY_INGEST_URL="http://localhost:3300"
  fi
fi

if [ -z "${MITT_REGISTRY_INGEST_SECRET:-}" ]; then
  MITT_REGISTRY_INGEST_SECRET="$(security find-generic-password -s hermes-secret -a MITT_REGISTRY_INGEST_SECRET -w 2>/dev/null || true)"
  if [ -n "$MITT_REGISTRY_INGEST_SECRET" ]; then
    export MITT_REGISTRY_INGEST_SECRET
  fi
fi

# The sink is opt-in: it is only used when it is actually listening, so a stale
# variable cannot silently swallow notifications meant for a real inbox.
if [ -z "${MITT_NOTIFY_WEBHOOK:-}" ] && [ "$(curl -s -o /dev/null -w "%{http_code}" -m 1 http://127.0.0.1:8787/ 2>/dev/null)" = "200" ]; then
  export MITT_NOTIFY_WEBHOOK="http://127.0.0.1:8787/notify"
fi

printf 'registry: %s\n' "${MITT_REGISTRY_INGEST_URL:-not running}"
printf 'secret:   %s\n' "$([ -n "${MITT_REGISTRY_INGEST_SECRET:-}" ] && echo 'from Keychain' || echo 'MISSING')"
printf 'notify:   %s\n' "${MITT_NOTIFY_WEBHOOK:-SMTP / not configured}"
