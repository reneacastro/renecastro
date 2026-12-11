#!/bin/sh
# Gera public/og.jpg (1200×630) — a prévia do link em WhatsApp, LinkedIn e afins.
# JPG de propósito: alguns previews ainda tropeçam em WebP.
#   sh fonte/og.sh      (da raiz do projeto)
set -e
AQUI=$(cd "$(dirname "$0")" && pwd)
RAIZ=$(cd "$AQUI/.." && pwd)
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
TMP=$(mktemp -d)
"$CH" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=2 \
  --window-size=1200,630 --screenshot="$TMP/og.png" "file://$AQUI/og.html" >/dev/null 2>&1
magick "$TMP/og.png" -resize 1200x630 -quality 86 -strip "$RAIZ/public/og.jpg"
rm -rf "$TMP"
echo "og.jpg: $(identify -format '%wx%h' "$RAIZ/public/og.jpg"), $(du -h "$RAIZ/public/og.jpg" | cut -f1)"
