#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export BUILD_TOOLS=$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)
export ANDROID_JAR=$(find "$ANDROID_HOME/platforms" -name android.jar | sort -V | tail -1)
npm install --ignore-scripts --no-audit --no-fund
node build.js --refresh
npm test
if ! command -v rsvg-convert >/dev/null && ! command -v inkscape >/dev/null; then
 sudo apt-get -q update >/dev/null
 sudo apt-get install -y -q librsvg2-bin >/dev/null
fi
dest="$PWD/../three APKs"
mkdir -p "$dest"
python3 android/build.py "$dest"
zip -q -r "$dest/GramSetu-Role-Kit.zip" android audio tests vendor src dist origins.json package.json package-lock.json build.js server.js release.sh README.md
cd "$dest"
sha256sum GramSetu-{Customer,Provider,Admin}.apk GramSetu-Role-Kit.zip > SHA256SUMS.txt
sha256sum -c SHA256SUMS.txt
