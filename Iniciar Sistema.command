#!/bin/bash
# Atalho para macOS: abre o backend e o frontend em duas janelas do Terminal e o navegador.
# Pré-requisitos: ter feito o passo a passo do README.md (npm install, .env, migrations e seed).

DIR="$(cd "$(dirname "$0")" && pwd)"

# Libera as portas 3001 (backend) e 5173 (frontend) se já estiverem em uso
lsof -ti:3001 | xargs kill -9 2>/dev/null
lsof -ti:5173 | xargs kill -9 2>/dev/null
sleep 1

osascript <<APPLESCRIPT
tell application "Terminal"
    do script "cd '$DIR/backend' && npm run dev"
    do script "cd '$DIR/frontend' && npm run dev"
    activate
end tell
APPLESCRIPT

sleep 5
open http://localhost:5173
