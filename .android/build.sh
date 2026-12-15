#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sdk="${ANDROID_SDK_ROOT:-${ANDROID_HOME:?Android SDK not configured}}"
tools="$sdk/build-tools/35.0.0"
android="$sdk/platforms/android-35/android.jar"
dest="$(mktemp -d)"
trap 'rm -rf "$dest"' EXIT
mkdir -p "$dest"/{res/drawable,classes,dex} out
cp ../standalone/assets/aigzt-premium-512.png "$dest/res/drawable/ic_app.png"
"$tools/aapt2" compile --dir "$dest/res" -o "$dest/res.zip"
"$tools/aapt2" link --manifest AndroidManifest.xml --version-code 1 --version-name 1.0.0 -I "$android" --auto-add-overlay -R "$dest/res.zip" -o "$dest/resources.apk"
javac -encoding UTF-8 -source 8 -target 8 -cp "$android" -d "$dest/classes" MainActivity.java
jar cf "$dest/classes.jar" -C "$dest/classes" .
"$tools/d8" --min-api 26 --lib "$android" --output "$dest/dex" "$dest/classes.jar"
(cd "$dest/dex" && zip -q -j "$dest/resources.apk" classes.dex)
"$tools/zipalign" -f -p 4 "$dest/resources.apk" out/IMAI-unsigned.apk
