#!/usr/bin/env bash
# Builds the standalone Apps site into $1 (the folder wrangler uploads) from this repo's files.
# The apps keep their /apps/... addresses, and / goes to /apps/. Grade boundaries (which live on the subject sites)
# are copied in at build time from the public hub so the site doesn't call the hub while it runs.
set -euo pipefail
out="${1:?output folder}"
rm -rf "$out"; mkdir -p "$out"
cp -r apps "$out/apps"
cp -r vendor fonts "$out/"
cp plain.css hub.css fonts.css look.js keys.js plain.js "$out/"
cp apps-site/icons/* "$out/"
# nothing visible names the revision site
sed -i 's/JB Revision/Apps/g' "$out/plain.js" "$out/plain.css"
# the subject list the grade calculator needs, with nothing else from the hub's file
jq '{sites: [.sites[] | {path, name, subject}]}' hub.json > "$out/hub.json"
cp apps-site/_headers apps-site/_redirects apps-site/robots.txt "$out/"
# grade boundaries
for p in $(jq -r '.sites[].path' hub.json); do
  mkdir -p "$out/$p/data"
  if curl -fsS --max-time 30 "https://jbrevision.co.uk/$p/data/boundaries.js" -o "$out/$p/data/boundaries.js"; then :; else echo "::warning::No boundaries for $p"; rm -rf "$out/$p"; fi
done
