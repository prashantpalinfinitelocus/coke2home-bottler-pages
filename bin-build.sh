#!/usr/bin/env bash
# Build the deployable folders:  site/<page>/ + site/shared/  ->  dist/<page>/  (mfgaddress, experiences)
#   - stamps __VERSION__ in HTML (cache-busting ?v=) and writes <page>/VERSION = <git sha>@<UTC time>
#   - refuses uncommitted changes under site/ unless --dev (then the version ends in -dirty)
set -euo pipefail
cd "$(dirname "$0")"

DEV=0
[[ "${1:-}" == "--dev" ]] && DEV=1
PAGES=(mfgaddress experiences)

if [[ -n "$(git status --porcelain -- site)" ]]; then
  if [[ $DEV -eq 0 ]]; then
    echo "error: uncommitted changes under site/ — commit first (or use --dev for a local preview)" >&2
    git status --short -- site >&2
    exit 1
  fi
  SHA="$(git rev-parse --short HEAD)-dirty$(date -u +%H%M%S)"   # unique per dev build: assets are browser-cached
else
  SHA="$(git rev-parse --short HEAD)"
fi
STAMP="$(date -u +%Y%m%d%H%M%S)"

mkdir -p dist
for page in "${PAGES[@]}"; do
  out="dist/$page"
  # Sync in place (not rm -rf): the local preview bind-mounts these folders.
  rsync -a --delete --exclude '.DS_Store' --exclude '/shared/' --exclude '/VERSION' "site/$page/" "$out/"
  rsync -a --delete --exclude '.DS_Store' site/shared/ "$out/shared/"
  find "$out" -name '*.html' -print0 | xargs -0 perl -pi -e "s/__VERSION__/$SHA/g"
  printf '%s@%s\n' "$SHA" "$STAMP" > "$out/VERSION"
  if grep -rq '__VERSION__' "$out"; then echo "error: unstamped __VERSION__ in $out" >&2; exit 1; fi
  if find "$out" \( -name '.DS_Store' -o -name '._*' -o -name '*~' -o -iname '*backup*' \) | grep -q .; then
    echo "error: junk files in $out" >&2; exit 1
  fi
  echo "built $out  ($(du -sh "$out" | cut -f1), VERSION $SHA@$STAMP)"
done
