#!/bin/bash
# Double-click this file in Finder to start Upskill (courses + DB Lab).
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Install it with: brew install node"; read -r -p "Press Enter to close"; exit 1
fi
if [ ! -d node_modules ]; then
  echo "First run: installing dependencies…"; npm install --no-fund --no-audit || { read -r -p "Install failed. Press Enter to close"; exit 1; }
fi
npm start
