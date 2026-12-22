#!/bin/sh
# measure.sh <iPhone udid> <square|circle> <output.trace>
set -e
cd "$(dirname "$0")/.."
APP=ReproducerApp/ios/build/Build/Products/Release-iphoneos/ReproducerApp.app
xcrun devicectl device install app --device "$1" "$APP" > /dev/null
xcrun devicectl device process launch --device "$1" --terminate-existing \
  "$(plutil -extract CFBundleIdentifier raw "$APP/Info.plist")" -- -scene "$2" > /dev/null
sleep 3
mkdir -p "$(dirname "$3")"
xcrun xctrace record --instrument GPU --instrument 'Core Animation Server' \
  --device "$1" --all-processes --time-limit 5s --output "$3" > /dev/null
python3 scripts/measure.py "$3"
