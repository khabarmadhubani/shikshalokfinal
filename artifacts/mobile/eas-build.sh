#!/bin/bash
# ============================================================
# EAS Standalone Build Script
# Copies mobile to /tmp (no monorepo parent) so EAS uploads
# only ~6MB instead of 300MB, and pnpm install succeeds.
# ============================================================
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STANDALONE_DIR="/tmp/shikshalok-mobile-build"

echo "==> Cleaning previous standalone build directory..."
rm -rf "$STANDALONE_DIR"
mkdir -p "$STANDALONE_DIR"

echo "==> Copying mobile project to $STANDALONE_DIR ..."
rsync -a \
  --exclude='node_modules' \
  --exclude='web-dist' \
  --exclude='.expo' \
  --exclude='*.tar.gz' \
  --exclude='*.zip' \
  "$SCRIPT_DIR/" "$STANDALONE_DIR/"

echo "==> Size of standalone directory: $(du -sh "$STANDALONE_DIR" | cut -f1)"
echo ""

cd "$STANDALONE_DIR"
echo "==> Running: eas build $@"
echo ""
eas build "$@"
