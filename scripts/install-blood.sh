#!/usr/bin/env bash
# A temporary toolchain for Linux x64 GitHub runners.
set -euo pipefail
version=${1:-$(node -p 'require("./data/release.json").version')}
digest=${2:-$(node -p 'require("./data/release.json").linuxSha256')}
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ && "$digest" =~ ^[0-9a-f]{64}$ ]]
dir=$(mktemp -d)
archive="$dir/blood.tar.gz"
curl --fail --silent --show-error --location --retry 3 --max-time 300 \
  "https://github.com/anomalyco/blood/releases/download/v$version/blood-$version-linux-x86_64.tar.gz" -o "$archive"
echo "$digest  $archive" | sha256sum --check
tar -xzf "$archive" -C "$dir" --no-same-owner
compiler=$(find "$dir" -type f -name blood -print -quit)
test -x "$compiler"
test -f "$(dirname "$compiler")/share/skill/std.sig"
"$compiler" --version
dirname "$compiler" >> "$GITHUB_PATH"
