#!/bin/sh
# Publica o portfólio na raiz do renecastro.com.br.
#
# O site mora na raiz do domínio e o repo é o próprio GitHub Pages
# (reneacastro/renecastro · branch main · path /), então o build vai para a raiz do repo,
# ao lado das outras pastas, que este script não toca.
#
#   sh portfolio/publica.sh     # roda de qualquer lugar; commit e push ficam a seu cargo
set -eu

aqui=$(cd "$(dirname "$0")" && pwd)
raiz=$(cd "$aqui/.." && pwd)

# o que já é de outro projeto na raiz: o build nunca pode escrever por cima
OUTROS="japao mostar rotinas trem reveillon reveillon26-27 shared portfolio CNAME README.md .git .gitignore"

# antes de apagar nada, confirmar que a raiz é mesmo este site
grep -qx 'renecastro.com.br' "$raiz/CNAME" 2>/dev/null || {
  echo "abortado: $raiz/CNAME não é renecastro.com.br" >&2; exit 1; }

cd "$aqui"
npm run build

# Os caminhos de topo do dist são os únicos que este script mexe na raiz. Apagar antes de copiar
# porque cada build gera assets com hash novo — sem isso os antigos acumulam.
alvos=$(ls -A dist)
for a in $alvos; do
  for o in $OUTROS; do
    [ "$a" = "$o" ] && { echo "abortado: o build quer escrever em '$a', que é de outro projeto" >&2; exit 1; }
  done
done
for a in $alvos; do rm -rf "$raiz/$a"; done
cp -R dist/. "$raiz/"

cd "$raiz"
echo
echo "na raiz agora:"
# shellcheck disable=SC2086
git status --short -- $alvos | sed 's/^/  /'
