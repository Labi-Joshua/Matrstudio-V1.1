#!/usr/bin/env bash
# Switches the admin Worker deploy ON (and back OFF with `off`). Run it only after the Cloudflare Access
# application exists and CF_ACCESS_TEAM_DOMAIN / CF_ACCESS_AUD are set on the API Worker
# (docs/ADMIN-SECURITY-CHECKLIST.md, section "TODO FOR THE USER").
#
#   gh auth login
#   bash scripts/github-admin-enable.sh        # deploys the admin Worker from the next run on main
#   bash scripts/github-admin-enable.sh off    # stops deploying it
set -euo pipefail

repo="${REPO:-$(gh repo view --json nameWithOwner --jq .nameWithOwner)}"
case "${1:-on}" in
  on) gh variable set ADMIN_DEPLOY_ENABLED --body true --repo "$repo" && echo "Admin deploy ON for $repo" ;;
  off) gh variable set ADMIN_DEPLOY_ENABLED --body false --repo "$repo" && echo "Admin deploy OFF for $repo" ;;
  *) echo "usage: $0 [on|off]" >&2; exit 1 ;;
esac
