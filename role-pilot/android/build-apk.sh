#!/usr/bin/env bash
# Builds a locally signed test APK. No credential or backend is packaged.
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_HOME:?Set ANDROID_HOME to your Android SDK root}"
BT="${BUILD_TOOLS:-$ANDROID_HOME/build-tools/35.0.0}"
API="${ANDROID_JAR:-$ANDROID_HOME/platforms/android-35/android.jar}"
DEST="${1:-$PWD/../GramSetu-LABEL.apk}"
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
mkdir -p "$out"/{res/drawable-nodpi,classes,assets,dex}
if command -v rsvg-convert >/dev/null; then
  rsvg-convert -w 192 -h 192 -o "$out/res/drawable-nodpi/icon.png" icon.svg
else
  inkscape icon.svg -o "$out/res/drawable-nodpi/icon.png" --export-width=192 >/dev/null
fi
cp ../index.html "$out/assets/index.html"
"$BT/aapt2" compile --dir "$out/res" -o "$out/res.zip"
"$BT/aapt2" link -I "$API" --manifest AndroidManifest.xml -A "$out/assets" -o "$out/base.apk" "$out/res.zip"
if [ -n "${ECJ_JAR:-}" ]; then
    java -jar "$ECJ_JAR" -proc:none -source 1.8 -target 1.8 -encoding UTF-8 -bootclasspath "$API" -d "$out/classes" FieldActivity.java
else
    javac -source 8 -target 8 -encoding UTF-8 -bootclasspath "$API" -d "$out/classes" FieldActivity.java
fi
"$BT/d8" --min-api 26 --lib "$API" --output "$out/dex" "$out"/classes/in/gramsetu/ROLE/*.class
(cd "$out/dex" && zip -q "$out/base.apk" classes.dex)
"$BT/zipalign" -f 4 "$out/base.apk" "$out/aligned.apk"
export LOCAL_SIGN_PASS
LOCAL_SIGN_PASS=$(openssl rand -hex 24)
keytool -genkeypair -keystore "$out/test.p12" -alias field -storepass:env LOCAL_SIGN_PASS -keypass:env LOCAL_SIGN_PASS -keyalg RSA -keysize 3072 -validity 3650 -dname "CN=GramSetu LABEL Pilot" >/dev/null
"$BT/apksigner" sign --ks "$out/test.p12" --ks-pass env:LOCAL_SIGN_PASS --key-pass env:LOCAL_SIGN_PASS --v4-signing-enabled false --out "$DEST" "$out/aligned.apk"
"$BT/apksigner" verify --verbose --print-certs "$DEST"
"$BT/zipalign" -c 4 "$DEST"
"$BT/aapt" dump badging "$DEST" | grep -E '^package:|^sdkVersion:|^targetSdkVersion:|^launchable-activity:'
cmp ../index.html <(unzip -p "$DEST" assets/index.html)
