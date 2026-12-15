#!/usr/bin/env bash
set -euo pipefail
adb install "$RUNNER_TEMP/IMAI-test.apk"
adb logcat -c
adb shell am start -W -n online.youxuansi.aigzt/.MainActivity
for step in $(seq 1 25); do
  if adb logcat -d -s IMAIStartup:I | grep -F 'official_shell_ready'; then exit 0; fi
  sleep 3
done
exit 1
