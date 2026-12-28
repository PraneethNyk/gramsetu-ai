#!/usr/bin/env bash
# Compile tiny Android website launchers. They require no phone permissions.
set -euo pipefail
cd "$(dirname "$0")"
kit="${KIT_PATH:-../three APKs/GramSetu-Role-Kit.zip}"
out="${APK_DIR:-../three APKs/Web}"
mkdir -p "$out"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/android"
for role in admin provider customer; do
  label="${role^}"
  url="https://gramsetu-ai-customer-pilot.onrender.com/$role.html"
  color="#354276"
  if [ "$role" = provider ]; then color="#93431c"; fi
  if [ "$role" = customer ]; then url="https://gramsetu-ai-customer-pilot.onrender.com/"; color="#075643"; fi
  appid="${role}web"
  unzip -p "$kit" android/icon.svg | sed "s/#075643/$color/g" > "$tmp/android/icon.svg"
  unzip -p "$kit" android/AndroidManifest.xml | sed -e '/uses-permission/d' -e '/<queries>/d' -e "s/ROLE/$appid/g;s/LABEL/$label Web/g;s/4\.0/4.1/g;s/\"40\"/\"41\"/g" > "$tmp/android/AndroidManifest.xml"
  unzip -p "$kit" android/build-apk.sh | sed "s/ROLE/$appid/g;s/LABEL/$label/g" > "$tmp/android/build-apk.sh"
  echo "<a href=\"$url\">Open GramSetu $label</a>" > "$tmp/index.html"
  cat > "$tmp/android/FieldActivity.java" <<EOF
package in.gramsetu.$appid;
public final class FieldActivity extends android.app.Activity {
 @Override protected void onCreate(android.os.Bundle state){
  super.onCreate(state);
  try {
   startActivity(new android.content.Intent(android.content.Intent.ACTION_VIEW,android.net.Uri.parse("$url")).addCategory(android.content.Intent.CATEGORY_BROWSABLE));
  } catch (android.content.ActivityNotFoundException e) {
   android.widget.Toast.makeText(this,"Install a browser to open GramSetu",android.widget.Toast.LENGTH_LONG).show();
  }
  finish();
 }
}
EOF
  bash "$tmp/android/build-apk.sh" "$(realpath "$out")/GramSetu-$label-Web.apk"
done
(cd "$out" && sha256sum GramSetu-*-Web.apk > SHA256SUMS.txt)
