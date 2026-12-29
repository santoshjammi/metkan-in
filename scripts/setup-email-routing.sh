#!/usr/bin/env bash
# Configure Cloudflare Email Routing for metkan.in: catch-all forwarding to Gmail.
#
#   ./scripts/setup-email-routing.sh                 # apply
#   ./scripts/setup-email-routing.sh --check         # report state only, change nothing
#
# What this sets up, and why this shape:
#   * Every address at metkan.in forwards to ONE real inbox. A catch-all rule means
#     contact@, careers@, accounts@ and any future address work immediately with no
#     per-address setup - which is the whole point of a redirection domain.
#   * Nothing is paid. Cloudflare Email Routing is free, needs no mailbox, and the
#     destination inbox stays a normal Gmail account.
#   * This RECEIVES ONLY. Sending (the website's enquiry notification) still needs
#     an SMTP credential; Email Routing has no outbound path.
#
# Prerequisite, and it is not optional: metkan.in's nameservers must be Cloudflare's.
# Email Routing works by Cloudflare owning the MX records for the zone. While the
# domain is delegated to Hostinger (dns-parking.com), Cloudflare cannot receive a
# single message for it and every call below will fail with "zone not found".
#
# Token: Keychain service `hermes-secret`, account CLOUDFLARE_API_TOKEN, or the env
# var of the same name. Required permissions: Zone:Read, Zone:Email Routing Rules:Edit,
# Account:Email Routing Addresses:Edit. Never pass it as an argument.
#
#   security add-generic-password -U -s hermes-secret -a CLOUDFLARE_API_TOKEN -w

set -euo pipefail

DOMAIN="${MITT_DOMAIN:-metkan.in}"
DESTINATION="${MITT_MAIL_DESTINATION:-metkanengg@gmail.com}"
CHECK_ONLY=0
[ "${1:-}" = "--check" ] && CHECK_ONLY=1

die() { echo "mail: $*" >&2; exit 1; }
say() { printf '%-8s %s\n' "$1" "$2"; }

API="https://api.cloudflare.com/client/v4"

# ---- token ---------------------------------------------------------------
TOKEN="${CLOUDFLARE_API_TOKEN:-}"
if [ -z "$TOKEN" ]; then
  TOKEN="$(security find-generic-password -a CLOUDFLARE_API_TOKEN -s hermes-secret -w 2>/dev/null || true)"
fi
if [ -z "$TOKEN" ]; then
  die "no Cloudflare token. Store one with:
       security add-generic-password -U -s hermes-secret -a CLOUDFLARE_API_TOKEN -w
       Permissions: Zone:Read, Zone:Email Routing Rules:Edit, Account:Email Routing Addresses:Edit"
fi

cf() {  # cf <METHOD> <path> [json-body]
  local method="$1" path="$2" body="${3:-}"
  if [ -n "$body" ]; then
    curl -sS -X "$method" "$API$path" \
      -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
      --data "$body" --max-time 30
  else
    curl -sS -X "$method" "$API$path" -H "Authorization: Bearer $TOKEN" --max-time 30
  fi
}

# ---- zone ----------------------------------------------------------------
ZONE_JSON="$(cf GET "/zones?name=$DOMAIN")"
ZONE_ID="$(printf '%s' "$ZONE_JSON" | python3 -c 'import json,sys; d=json.load(sys.stdin); r=d.get("result") or []; print(r[0]["id"] if r else "")')"
ZONE_STATUS="$(printf '%s' "$ZONE_JSON" | python3 -c 'import json,sys; d=json.load(sys.stdin); r=d.get("result") or []; print(r[0]["status"] if r else "none")')"

if [ -z "$ZONE_ID" ]; then
  cat >&2 <<EOF
mail: $DOMAIN is NOT in this Cloudflare account (or the token cannot see it).

  Email Routing requires Cloudflare to own the zone's DNS. Two steps, both in
  dashboards this script cannot reach:

    1. dash.cloudflare.com -> Add a site -> $DOMAIN (Free plan).
       Accept the imported A records so the live site keeps working.
    2. At the registrar (Hostinger -> Domains -> $DOMAIN -> Nameservers -> Custom)
       replace aster/helios.dns-parking.com with the two Cloudflare assigns.

  Then re-run this script. Nothing else here can work before that.
EOF
  exit 2
fi
say PASS "zone found: $DOMAIN (status: $ZONE_STATUS)"
if [ "$ZONE_STATUS" != "active" ]; then
  die "zone status is '$ZONE_STATUS' - nameservers have not propagated yet. Wait for Active, then re-run."
fi

ACCOUNT_ID="$(cf GET "/zones/$ZONE_ID" | python3 -c 'import json,sys; print(json.load(sys.stdin)["result"]["account"]["id"])')"
say PASS "account id resolved"

# ---- current routing state ----------------------------------------------
STATE="$(cf GET "/zones/$ZONE_ID/email/routing")"
ENABLED="$(printf '%s' "$STATE" | python3 -c 'import json,sys; d=json.load(sys.stdin); print("yes" if d.get("result",{}).get("enabled") else "no")' 2>/dev/null || echo unknown)"
say INFO "email routing enabled: $ENABLED"

if [ "$CHECK_ONLY" = "1" ]; then
  echo
  echo "Rules currently configured:"
  cf GET "/zones/$ZONE_ID/email/routing/rules" | python3 -c '
import json,sys
d=json.load(sys.stdin)
for r in d.get("result",[]):
    m=r.get("matchers",[{}])[0]; a=r.get("actions",[{}])[0]
    print("  -", r.get("name","(unnamed)"), "| match:", m.get("type"), "| ->", a.get("value"), "| enabled:", r.get("enabled"))
' || true
  echo
  echo "Destination addresses:"
  cf GET "/accounts/$ACCOUNT_ID/email/routing/addresses" | python3 -c '
import json,sys
d=json.load(sys.stdin)
for a in d.get("result",[]):
    print("  -", a.get("email"), "| verified:", a.get("verified"))
' || true
  exit 0
fi

# ---- enable --------------------------------------------------------------
if [ "$ENABLED" != "yes" ]; then
  cf POST "/zones/$ZONE_ID/email/routing/enable" >/dev/null || die "could not enable Email Routing"
  say PASS "email routing enabled (Cloudflare wrote its MX + SPF records)"
else
  say INFO "already enabled"
fi

# ---- destination ---------------------------------------------------------
DEST_VERIFIED="$(cf GET "/accounts/$ACCOUNT_ID/email/routing/addresses" | python3 -c "
import json,sys
d=json.load(sys.stdin)
for a in d.get('result',[]):
    if a.get('email','').lower()=='$DESTINATION'.lower():
        print('yes' if a.get('verified') else 'pending'); break
else:
    print('absent')
")"

case "$DEST_VERIFIED" in
  yes)
    say PASS "destination verified: $DESTINATION" ;;
  pending)
    say WARN "destination exists but is NOT verified - open the Cloudflare email in $DESTINATION and click the link" ;;
  *)
    cf POST "/accounts/$ACCOUNT_ID/email/routing/addresses" \
      "{\"email\":\"$DESTINATION\"}" >/dev/null || die "could not add destination $DESTINATION"
    say WARN "destination added: $DESTINATION - check that inbox for a Cloudflare verification link and click it"
    ;;
esac

# ---- catch-all rule ------------------------------------------------------
HAS_CATCHALL="$(cf GET "/zones/$ZONE_ID/email/routing/rules" | python3 -c "
import json,sys
d=json.load(sys.stdin)
for r in d.get('result',[]):
    for m in r.get('matchers',[]):
        if m.get('type')=='all' and r.get('enabled',True):
            print('yes'); break
    else:
        continue
    break
else:
    print('no')
")"

if [ "$HAS_CATCHALL" = "yes" ]; then
  say INFO "catch-all rule already present"
else
  cf POST "/zones/$ZONE_ID/email/routing/rules" "{
    \"name\": \"metkan.in catch-all -> $DESTINATION\",
    \"enabled\": true,
    \"matchers\": [{\"type\": \"all\"}],
    \"actions\": [{\"type\": \"forward\", \"value\": [\"$DESTINATION\"]}]
  }" >/dev/null || die "could not create the catch-all rule"
  say PASS "catch-all rule created: every address @$DOMAIN -> $DESTINATION"
fi

# ---- verify DNS ----------------------------------------------------------
echo
echo "DNS as the world sees it:"
printf '  MX   : %s\n' "$(dig +short MX "$DOMAIN" @1.1.1.1 | tr '\n' ' ')"
printf '  SPF  : %s\n' "$(dig +short TXT "$DOMAIN" @1.1.1.1 | grep -i spf | tr '\n' ' ')"
cat <<EOF

Next: prove it end to end.
  1. from an outside address, send a message to contact@$DOMAIN
  2. it must appear in $DESTINATION
  3. the forwarded copy keeps the original From, so replies go to the sender

Note: this is RECEIVE-only. The website's own enquiry notification still needs an
SMTP credential and is configured separately (MITT_SMTP_* in the launchd plist).
EOF
