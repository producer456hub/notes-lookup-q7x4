#!/bin/bash
# Builds StationLookup.ipa on a Mac with Xcode. Run from the repo root: bash ios/build.sh
# Unsigned by default; set SIGN_ID and TEAM_ID to sign with your own certificate.
set -euo pipefail
cd "$(dirname "$0")"
rm -rf www build Payload StationLookup.ipa
mkdir -p www
cp -R ../index.html ../binder.html ../packet.html ../search.js ../search.css ../styles.css ../labs.js ../stations.js ../questions.js ../CREDITS.md ../img ../figs ../icons www/
sips -z 1024 1024 ../icons/icon-512.png --out Assets.xcassets/AppIcon.appiconset/icon-1024.png >/dev/null
command -v xcodegen >/dev/null || brew install xcodegen
xcodegen generate --quiet
xcodebuild -project StationLookup.xcodeproj -scheme StationLookup -configuration Release \
  -sdk iphoneos -destination 'generic/platform=iOS' -derivedDataPath build \
  CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY="" -quiet build
mkdir -p Payload
cp -R build/Build/Products/Release-iphoneos/StationLookup.app Payload/
zip -qry StationLookup.ipa Payload
echo "Built $(pwd)/StationLookup.ipa ($(du -h StationLookup.ipa | cut -f1))"
