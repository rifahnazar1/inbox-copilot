#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo "╔══════════════════════════════════════════════╗"
echo "║       Inbox Copilot — Setup Script          ║"
echo "╚══════════════════════════════════════════════╝"
echo ""

# ── Step 1: Environment file ──
if [ ! -f "$PROJECT_DIR/.env" ]; then
  cp "$PROJECT_DIR/.env.example" "$PROJECT_DIR/.env"
  echo "✅ Created .env from .env.example"
  echo "   → Edit .env with your API keys before continuing"
else
  echo "ℹ️  .env already exists, skipping"
fi

# ── Step 2: Docker check ──
if ! command -v docker &> /dev/null; then
  echo "❌ Docker not found. Install Docker Desktop: https://docker.com/products/docker-desktop"
  exit 1
fi

if ! docker compose version &> /dev/null; then
  echo "❌ Docker Compose not found. Update Docker Desktop."
  exit 1
fi

echo "✅ Docker is available"

# ── Step 3: Start n8n ──
echo ""
echo "Starting n8n + PostgreSQL..."
cd "$PROJECT_DIR"
docker compose up -d

echo ""
echo "Waiting for n8n to be ready..."
for i in $(seq 1 30); do
  if curl -sf http://localhost:5678/healthz &> /dev/null 2>&1 || curl -sf http://localhost:5678 &> /dev/null 2>&1; then
    echo "✅ n8n is running at http://localhost:5678"
    break
  fi
  if [ "$i" -eq 30 ]; then
    echo "⚠️  n8n may still be starting. Check: docker compose logs -f n8n"
  fi
  sleep 2
done

# ── Step 4: Print next steps ──
echo ""
echo "╔══════════════════════════════════════════════╗"
echo "║              Next Steps                       ║"
echo "╚══════════════════════════════════════════════╝"
echo ""
echo "1. Open n8n:  http://localhost:5678"
echo "2. Create account (first visit only)"
echo "3. Import workflows from: workflows/"
echo "   → Settings → Import from File"
echo "   → Import all 3 JSON files"
echo ""
echo "4. Configure credentials in n8n:"
echo "   • Gmail OAuth2       (support inbox)"
echo "   • Anthropic API Key  (Header: x-api-key)"
echo "   • Slack Bot Token    (xoxb-...)"
echo "   • Google Sheets OAuth2"
echo ""
echo "5. Create Google Sheet:"
echo "   → Import templates/ticket-log.csv"
echo "   → Copy Sheet ID to .env → GOOGLE_SHEETS_ID"
echo ""
echo "6. Create Gmail labels:"
echo "   → processed-by-copilot"
echo "   → spam-copilot"
echo ""
echo "7. Test without Gmail:"
echo "   → Run workflow '02-manual-test-runner'"
echo ""
echo "8. Activate main workflow when ready"
echo ""
echo "📖 Full guide: docs/setup-guide.md"
echo "📖 Architecture: docs/architecture.md"
echo "📖 Interview prep: docs/interview-talking-points.md"
