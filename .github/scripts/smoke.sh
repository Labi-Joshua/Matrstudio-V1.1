#!/usr/bin/env bash
# Post-deploy smoke test against production. Usage: smoke.sh web|api|admin
# Retries for about a minute, because a new Worker version takes a moment to be served everywhere.
set -euo pipefail

target="${1:?usage: smoke.sh web|api|admin}"
web="https://matrstudio.com"
api="https://api.matrstudio.com"
admin="https://admin.matrstudio.com"

status() {
  curl -sS -o /dev/null -w '%{http_code}' --max-time 15 "$1" || echo 000
}

# expect NAME URL STATUS: retries until the URL answers with STATUS.
expect() {
  local name="$1" url="$2" want="$3" got=""
  for attempt in 1 2 3 4 5 6; do
    got="$(status "$url")"
    if [ "$got" = "$want" ]; then
      echo "ok    $name ($url -> $got)"
      return 0
    fi
    echo "wait  $name: got $got, want $want (attempt $attempt)"
    sleep 10
  done
  echo "FAIL  $name: $url answered $got, expected $want" >&2
  return 1
}

# header NAME URL HEADER: the response must carry the header.
header() {
  local name="$1" url="$2" wanted="$3"
  if curl -sSI --max-time 15 "$url" | grep -qi "^$wanted:"; then
    echo "ok    $name ($wanted present)"
  else
    echo "FAIL  $name: $url has no $wanted header" >&2
    return 1
  fi
}

# access_gate NAME URL: with Cloudflare Access in front, a signed-out request must be redirected to the
# Access login (a *.cloudflareaccess.com Location), never served. A 200 here means the gate is OFF.
access_gate() {
  local name="$1" url="$2" got="" loc=""
  for attempt in 1 2 3 4 5 6; do
    got="$(status "$url")"
    loc="$(curl -sSI --max-time 15 "$url" | tr -d '\r' | sed -n 's/^[Ll]ocation: //p' | head -n 1)"
    if [ "$got" = 302 ] && case "$loc" in https://*.cloudflareaccess.com/*) true ;; *) false ;; esac; then
      echo "ok    $name ($url -> 302 to Access)"
      return 0
    fi
    echo "wait  $name: got $got, want a 302 to Access (attempt $attempt)"
    sleep 10
  done
  echo "FAIL  $name: $url is not behind Cloudflare Access (status $got)" >&2
  return 1
}

case "$target" in
  api)
    expect "API health" "$api/health" 200
    expect "API refuses signed-out requests" "$api/api/me" 401
    ;;
  web)
    expect "Home page" "$web/" 200
    expect "Sign-in page" "$web/sign-in" 200
    expect "Unknown page is a 404" "$web/this-page-does-not-exist" 404
    expect "www redirects to the apex" "https://www.matrstudio.com/" 301
    # /api/* on the site goes through the service binding to the API Worker.
    expect "Site reaches the API" "$web/api/me" 401
    header "Security headers" "$web/" content-security-policy
    ;;
  admin)
    # Nothing on the admin host may be reachable without an Access login, the app or its API.
    access_gate "Admin app is behind Access" "$admin/"
    access_gate "Admin API is behind Access" "$admin/api/admin/me"
    # The API itself must refuse a call that skips Access (it verifies the JWT on its own).
    expect "API admin route refuses a call without Access" "$api/api/admin/me" 403
    ;;
  *)
    echo "usage: smoke.sh web|api|admin" >&2
    exit 1
    ;;
esac
