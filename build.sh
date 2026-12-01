#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
ng build --configuration production --base-href ./
npx electron-builder --linux AppImage
