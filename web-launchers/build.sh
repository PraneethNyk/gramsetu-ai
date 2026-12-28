#!/usr/bin/env bash
# Compile tiny Android website launchers. They require no phone permissions.
set -euo pipefail
cd "$(dirname "$0")"
out="${APK_DIR:-../three APKs}"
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
  appid="${role}live"
  cat android/icon.svg | sed "s/#075643/$color/g" > "$tmp/android/icon.svg"
  sed -e "s/ROLE/$appid/g;s/LABEL/$label/g" android/AndroidManifest.xml > "$tmp/android/AndroidManifest.xml"
  cat android/build-apk.sh | sed "s/ROLE/$appid/g;s/LABEL/$label/g" > "$tmp/android/build-apk.sh"
  echo "<a href=\"$url\">Open GramSetu $label</a>" > "$tmp/index.html"
  cat > "$tmp/android/FieldActivity.java" <<EOF
package in.gramsetu.$appid;
public final class FieldActivity extends android.app.Activity {
 @Override protected void onCreate(android.os.Bundle state){
  super.onCreate(state);
  try {
   android.content.Intent browser=new android.content.Intent(android.content.Intent.ACTION_VIEW,android.net.Uri.parse("$url"));
   browser.addCategory(android.content.Intent.CATEGORY_BROWSABLE);
   android.os.Bundle options=new android.os.Bundle();
   options.putBinder("android.support.customtabs.extra.SESSION",null);
   options.putInt("android.support.customtabs.extra.TOOLBAR_COLOR",android.graphics.Color.parseColor("$color"));
   options.putInt("android.support.customtabs.extra.TITLE_VISIBILITY",1);
   browser.putExtras(options);
   startActivity(browser);
  } catch (android.content.ActivityNotFoundException e) {
   android.widget.Toast.makeText(this,"Install a browser to open GramSetu",android.widget.Toast.LENGTH_LONG).show();
  }
  finish();
 }
}
EOF
  bash "$tmp/android/build-apk.sh" "$(realpath "$out")/GramSetu-$label.apk"
done
(cd "$out" && sha256sum GramSetu-{Admin,Provider,Customer}.apk > SHA256SUMS.txt)
