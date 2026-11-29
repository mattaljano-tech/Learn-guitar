#!/usr/bin/env bash
# Bygger mappen www/ som läggs in i Android-appen: webbappen + React och typsnitt lokalt, så att allt fungerar utan nät.
set -euo pipefail
cd "$(dirname "$0")"
rm -rf www && mkdir -p www/vendor/fonts
cp ../index.html ../manifest.webmanifest www/
[ -f ../sync-url.json ] && cp ../sync-url.json www/ || true
cp -r ../icons ../audio ../hand ../video www/
cp node_modules/react/umd/react.production.min.js node_modules/react-dom/umd/react-dom.production.min.js www/vendor/
css=www/vendor/fonts.css; : > "$css"
add() { # paket familj vikt
  local f="node_modules/@fontsource/$1/files/$1-latin-$3-normal.woff2"
  cp "$f" www/vendor/fonts/
  printf "@font-face{font-family:'%s';font-style:normal;font-weight:%s;font-display:swap;src:url(fonts/%s) format('woff2')}\n" "$2" "$3" "$(basename "$f")" >> "$css"
}
for w in 400 500 600 700 800; do add plus-jakarta-sans "Plus Jakarta Sans" $w; done
for w in 500 700; do add jetbrains-mono "JetBrains Mono" $w; done
add corinthia Corinthia 400
add corinthia Corinthia 700
# Appens enda brödtext- och rubriktypsnitt måste finnas, annars visar telefonen Roboto
for w in 400 500 600 700 800; do
  grep -q "font-family:'Plus Jakarta Sans';font-style:normal;font-weight:$w;" "$css" || { echo "FEL: Plus Jakarta Sans $w saknas i $css" >&2; exit 1; }
  [ -s "www/vendor/fonts/plus-jakarta-sans-latin-$w-normal.woff2" ] || { echo "FEL: plus-jakarta-sans-latin-$w-normal.woff2 saknas" >&2; exit 1; }
done
python3 - <<'PY'
import re
p='www/index.html'; s=open(p, encoding='utf-8').read()
n0=len(s)
s=s.replace('https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js','vendor/react.production.min.js')
s=s.replace('https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js','vendor/react-dom.production.min.js')
s=re.sub(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com/[^"]*">','<link rel="stylesheet" href="vendor/fonts.css">',s)
s=re.sub(r'<link rel="preconnect"[^>]*>\n?','',s)
s=s.replace('<link rel="manifest" href="manifest.webmanifest">\n','')
assert 'cdnjs.cloudflare.com' not in s and 'fonts.googleapis.com' not in s, 'externa länkar kvar'
open(p,'w', encoding='utf-8').write(s)
print('www/index.html klar')
PY
