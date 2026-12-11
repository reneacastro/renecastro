#!/bin/sh
# Gera as telas das soluções (1600×1000) e o wireframe do comparador, e grava em public/img como WebP 1280×800.
# Rode da raiz do projeto:  sh fonte/telas/gerar.sh
set -e
AQUI=$(cd "$(dirname "$0")" && pwd)
RAIZ=$(cd "$AQUI/../.." && pwd)
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
TMP=$(mktemp -d)
for t in propostas codificador campanhas disparos painel base inbound conector; do
  "$CH" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --window-size=1600,1000 --screenshot="$TMP/$t.png" "file://$AQUI/telas.html?t=$t" >/dev/null 2>&1
  cwebp -quiet -q 82 -resize 1280 800 "$TMP/$t.png" -o "$RAIZ/public/img/sol-$t.webp"
done
"$CH" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
  --window-size=1600,1000 --screenshot="$TMP/wire.png" "file://$AQUI/telas.html?t=propostas&w=1" >/dev/null 2>&1
cwebp -quiet -q 82 -resize 1280 800 "$TMP/wire.png" -o "$RAIZ/public/img/wire-propostas.webp"
rm -rf "$TMP"
echo "telas geradas em public/img/"
