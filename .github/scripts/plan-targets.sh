#!/usr/bin/env bash
# Decides which Workers a deploy run ships: whatever changed since the last release tag.
#
# Outputs (to $GITHUB_OUTPUT, or stdout when run by hand): web, backend, admin, base.
#
# The admin Worker is opt-in: it is only ever planned when ADMIN_DEPLOY_ENABLED=true (the repository
# variable of the same name, set once the Cloudflare Access values exist, see
# docs/ADMIN-SECURITY-CHECKLIST.md). Until then a missing admin config cannot affect web or API deploys.
# Needs full history and tags. DISPATCH_TARGET (auto|web|backend|admin|both|all) comes from the manual run.
#
# The base is the last release tag, not the previous commit: a tag is only written after a fully
# successful deploy, so a run that failed halfway is retried by the next one.
set -euo pipefail

out="${GITHUB_OUTPUT:-/dev/stdout}"
target="${DISPATCH_TARGET:-auto}"
base="$(git tag --list 'release-*' --merged HEAD --sort=-creatordate | head -n 1 || true)"

web=false
backend=false
admin=false
admin_enabled="${ADMIN_DEPLOY_ENABLED:-false}"

affected() {
  pnpm --silent turbo query affected --packages "$1" --base "$base" --head HEAD 2>/dev/null |
    node -e 'let s="";process.stdin.on("data",(d)=>{s+=d}).on("end",()=>{console.log(JSON.parse(s).data.affectedPackages.length)})'
}

case "$target" in
  web) web=true ;;
  backend) backend=true ;;
  admin) admin=true ;;
  both)
    web=true
    backend=true
    ;;
  all)
    web=true
    backend=true
    admin=true
    ;;
  auto)
    if [ -z "$base" ]; then
      echo "No release tag yet: deploying everything."
      web=true
      backend=true
      admin=true
    elif ! git diff --quiet "$base" HEAD -- .github/workflows .github/scripts; then
      echo "The pipeline itself changed: deploying everything."
      web=true
      backend=true
      admin=true
    else
      if [ "$(affected @matr/web)" -gt 0 ]; then web=true; fi
      if [ "$(affected @matr/backend)" -gt 0 ]; then backend=true; fi
      if [ "$(affected @matr/admin)" -gt 0 ]; then admin=true; fi
    fi
    ;;
  *)
    echo "Unknown target: $target" >&2
    exit 1
    ;;
esac

# Opt-in gate: never plan the admin Worker until the owner has switched it on.
if [ "$admin" = true ] && [ "$admin_enabled" != true ]; then
  echo "Admin Worker skipped: ADMIN_DEPLOY_ENABLED is not 'true'."
  admin=false
fi

echo "Since ${base:-the beginning}: web=$web backend=$backend admin=$admin"
{
  echo "web=$web"
  echo "backend=$backend"
  echo "admin=$admin"
  echo "base=$base"
} >>"$out"
