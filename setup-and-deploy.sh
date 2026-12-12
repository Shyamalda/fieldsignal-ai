#!/usr/bin/env bash
set -euo pipefail

APP_NAME="fieldsignal-ai"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is required. Install Node.js 22 or 24, then rerun this script."
  exit 1
fi
NODE_MAJOR="$(node -p 'Number(process.versions.node.split(".")[0])')"
if [ "$NODE_MAJOR" -ne 22 ] && [ "$NODE_MAJOR" -ne 24 ]; then
  echo "Use Node.js 22 or 24 for this Forge project. Current: $(node --version)"
  exit 1
fi

if [ ! -f "manifest.yml" ]; then
  echo "Run this script from the FieldSignal project folder."
  exit 1
fi

echo "[1/8] Installing project dependencies..."
npm install

echo "[2/8] Installing UI dependencies and building the dashboard..."
npm --prefix static/field-ui install
npm run build:ui

echo "[3/8] Running FieldSignal unit tests..."
npm test

echo "[4/8] Installing/updating Forge CLI..."
npm install -g @forge/cli@latest

echo "[5/8] Signing in to Atlassian..."
forge login

if grep -q 'ari:cloud:ecosystem::app/' manifest.yml; then
  echo "[6/8] App ID already exists in manifest; registration skipped."
else
  echo "[6/8] Registering FieldSignal with Atlassian..."
  forge register "$APP_NAME"
fi

echo "[7/8] Linting and deploying to development..."
forge lint
forge deploy -e development

echo "[8/8] Installing to your Jira Cloud site..."
read -r -p "Enter Jira site hostname (example: your-site.atlassian.net): " SITE
SITE="${SITE#https://}"
SITE="${SITE#http://}"
SITE="${SITE%/}"
if [[ ! "$SITE" =~ ^[A-Za-z0-9.-]+\.atlassian\.net$ ]]; then
  echo "That does not look like an Atlassian Cloud hostname: $SITE"
  echo "Deployment succeeded. Install manually with: forge install -e development --product Jira --site YOUR-SITE.atlassian.net"
  exit 1
fi
forge install -e development --product Jira --site "$SITE"

echo "FieldSignal has been deployed and the install command completed. Open Jira → Apps → FieldSignal AI."
