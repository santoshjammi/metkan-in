#!/usr/bin/env bash
# Deploy the MITT site to kgts. Run ON kgts:
#
#   ~/apps/metkan-deploy.sh            # deploy origin/main
#   ~/apps/metkan-deploy.sh <sha>      # deploy a specific commit
#
# Why this exists as a script on the host: `git reset --hard` RESTORES
# public/enquiry.php and public/enquiry-config.php, which must be absent in a Node
# deployment (a Node server serves everything in public/, and /enquiry-config.php
# was observed answering 200). Deleting them by hand after every pull is a step
# that will eventually be forgotten, so it lives here instead.
#
# Fail-closed: any step failing exits non-zero and the old process keeps running.

set -euo pipefail
export PATH="$HOME/.local/node/current/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"

APP="$HOME/apps/metkan"
TARGET="${1:-origin/main}"
PLIST="com.saiameya.metkan.web"
LOG="$HOME/ci/logs"

cd "$APP"

echo "== fetch"
git fetch --quiet origin
echo "== checkout $TARGET"
git reset --hard --quiet "$TARGET"
SHA="$(git rev-parse --short HEAD)"
echo "   HEAD: $SHA"
if [ "$(git status --porcelain | wc -l | tr -d ' ')" != "0" ]; then
  echo "   WARNING: working tree not clean after reset" >&2
fi

echo "== remove Apache-only PHP files"
rm -f public/enquiry.php public/enquiry-config.php
if [ -e public/enquiry.php ] || [ -e public/enquiry-config.php ]; then
  echo "   ERROR: PHP files still present" >&2; exit 1
fi

echo "== dependencies"
if [ ! -d node_modules ] || [ package-lock.json -nt node_modules ]; then
  npm ci --cache "$HOME/.npm-cache-mitt" --no-audit --no-fund
else
  echo "   up to date"
fi

echo "== build"
# The public origin is baked into canonical tags, sitemap, robots and og:url.
# Default is the real domain; override for an interim host (e.g. while metkan.in
# redirects here) so the canonical matches the URL actually being served instead
# of pointing at a URL that redirects back to this page.
SITE_URL="${MITT_SITE_URL:-https://metkan.in}"
echo "   public origin: $SITE_URL"
NEXT_PUBLIC_SITE_URL="$SITE_URL" npm run build >/tmp/metkan-build.log 2>&1 || {
  tail -12 /tmp/metkan-build.log; exit 1; }
[ -f .next/BUILD_ID ] || { echo "   ERROR: no BUILD_ID - not a server artifact" >&2; exit 1; }

echo "== restart service"
mkdir -p "$LOG" "$APP/var/enquiries"
chmod 700 "$APP/var/enquiries"
launchctl kickstart -k "gui/$(id -u)/$PLIST"
sleep 8

echo "== verify"
# Verify by HTTP, not lsof: a restricted PATH may not carry lsof, and a
# listening socket is not the same thing as a working server anyway.
ready=0; for i in $(seq 1 20); do
  if curl -sf -o /dev/null --max-time 4 http://127.0.0.1:3220/api/health; then ready=1; break; fi
  sleep 1
done
[ "$ready" = "1" ] || { echo "   ERROR: health never answered" >&2; exit 1; }
code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 http://127.0.0.1:3220/api/health)
echo "   /api/health: $code"
echo "   health: $(curl -s --max-time 10 http://127.0.0.1:3220/api/health)"
for p in /enquiry-config.php /enquiry.php /mitt-leads/x; do
  c=$(curl -s -o /dev/null -w '%{http_code}' --max-time 8 "http://127.0.0.1:3220$p")
  echo "   $p: $c (expect 404)"
done

echo "== deployed $SHA"
