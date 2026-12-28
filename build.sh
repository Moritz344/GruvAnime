#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
ng build --configuration production --base-href ./
node scripts/prepare-electron.mjs
npx electron-builder --linux AppImage
