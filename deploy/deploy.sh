#!/usr/bin/env bash
set -euo pipefail

# Zero-clobber VPS update script:
# Updates app code & production bundle while keeping existing `vois/`, `voicebank/`,
# `phrases/`, and cached assets intact on disk.

APP_DIR="${APP_DIR:-/opt/d3animation}"
SERVICE_NAME="${SERVICE_NAME:-d3animation}"

cd "$APP_DIR"

echo "[1/4] Pulling latest updates..."
git pull --ff-only

echo "[2/4] Installing JS dependencies..."
npm ci --omit=dev

echo "[3/4] Building production bundle..."
npm run build

echo "[4/4] Restarting service & checking health..."
sudo systemctl restart "$SERVICE_NAME"
sleep 2
curl -fsS "http://127.0.0.1:5173/api/health"
echo ""
echo "DEPLOY_OK"
