#!/usr/bin/env bash
# Bewijst dat een wijziging aan de reis-app klaar is. De Stop-hook
# (~/.claude/hooks/check-done.sh) roept dit aan; los draaien kan ook:
#   bash .claude/check.sh
# Exit 0 = alles goed. Anders staat hieronder wat er mis is.
#
# Checks:
#   1. CACHE in sw.js is opgehoogd als er app-bestanden gewijzigd zijn
#      (vergeleken met wat al gepusht is, dus ook commits die nog niet gepusht zijn).
#   2. Alle JavaScript-bestanden in git zijn foutloos te parsen.
#   3. tests/opmaak.html: alle tests slagen.
# 2 en 3 draaien in headless Chrome (geen Node op deze laptop).

set -u
cd "$(git rev-parse --show-toplevel)" || exit 1

fout=0
meld() { echo "✗ $*"; fout=1; }
goed() { echo "✓ $*"; }

# --- 1. CACHE-versie -----------------------------------------------------
# Basis = het splitsingspunt met wat gepusht is (niet de tip: die kan voorlopen).
basis=""
for b in '@{u}' origin/main origin/master; do
  basis="$(git merge-base HEAD "$b" 2>/dev/null)" && [ -n "$basis" ] && break
done
if [ -z "$basis" ]; then
  meld "Geen upstream of origin/main gevonden: kan niet bepalen wat er sinds de laatste push gewijzigd is."
  exit 1
fi
gewijzigd="$( { git -c core.quotepath=off diff --name-only "$basis"; git -c core.quotepath=off ls-files --others --exclude-standard; } | sort -u )"
# Geen app-bestanden: documentatie, tests, migraties en Claude-instructies.
app="$(printf '%s\n' "$gewijzigd" | grep -vE '^(tests/|supabase/|\.claude/|\.github/)|\.md$|^\.git(ignore|attributes)$|^$' || true)"
if [ -n "$app" ]; then
  oud="$(git show "$basis:sw.js" 2>/dev/null | tr -d '\r' | grep -m1 'const CACHE')"
  nieuw="$(tr -d '\r' < sw.js | grep -m1 'const CACHE')"
  oudnr="$(printf '%s' "$oud" | grep -oE '[0-9]+' | tail -1)"
  nieuwnr="$(printf '%s' "$nieuw" | grep -oE '[0-9]+' | tail -1)"
  if [ -z "$oudnr" ] || [ -z "$nieuwnr" ]; then
    meld "Versienummer in CACHE niet te lezen (oud: '$oud', nieuw: '$nieuw')."
  elif [ "$nieuwnr" -le "$oudnr" ]; then
    meld "App-bestanden gewijzigd ($(echo $app | tr '\n' ' ')) maar CACHE in sw.js is niet opgehoogd (was v$oudnr, nu v$nieuwnr)."
  else
    goed "CACHE opgehoogd: v$oudnr → v$nieuwnr"
  fi
else
  goed "Geen app-bestanden gewijzigd, CACHE hoeft niet omhoog."
fi

# --- Headless Chrome -----------------------------------------------------
CHROME=""
for c in "/c/Program Files/Google/Chrome/Application/chrome.exe" \
         "/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" \
         "$(command -v google-chrome 2>/dev/null)" "$(command -v chromium 2>/dev/null)"; do
  [ -n "$c" ] && [ -x "$c" ] && CHROME="$c" && break
done
if [ -z "$CHROME" ]; then
  meld "Geen Chrome of Edge gevonden: syntax en tests niet gecontroleerd."
  exit 1
fi

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
winpad() { if command -v cygpath >/dev/null 2>&1; then cygpath -m "$1"; else echo "$1"; fi; }
url() { echo "file:///$(winpad "$1" | sed 's#^/##')"; }
# Elke pagina krijgt hooguit 60 s; een vastgelopen test laat de hook zo niet hangen.
dom() {
  timeout 60 "$CHROME" --headless=new --disable-gpu --no-first-run --no-default-browser-check \
    --user-data-dir="$(winpad "$tmp/profiel")" --allow-file-access-from-files \
    --virtual-time-budget=15000 --dump-dom "$1" 2>/dev/null
}

# --- 2. Syntax ------------------------------------------------------------
# Elk bestand wordt alleen geparst (new Function), niet uitgevoerd.
{
  echo '<!doctype html><meta charset="utf-8"><pre id="uitslag">BEZIG</pre><script>'
  echo 'var fouten = [], bestanden = ['
  git ls-files '*.js' | while read -r f; do echo "  [$(printf '%s' "$f" | sed 's/.*/"&"/'), \"$(url "$PWD/$f")\"],"; done
  echo '];'
  cat <<'JS'
bestanden.forEach(function (b) {
  try {
    var x = new XMLHttpRequest(); x.open('GET', b[1], false); x.send();
    if (!x.responseText) { fouten.push(b[0] + ': niet te lezen'); return; }
    new Function(x.responseText);
  } catch (e) { fouten.push(b[0] + ': ' + e.name + ': ' + e.message); }
});
document.getElementById('uitslag').textContent = fouten.length ? 'FOUT | ' + fouten.join(' | ') : 'OK ' + bestanden.length;
</script>
JS
} > "$tmp/syntax.html"

uit="$(dom "$(url "$tmp/syntax.html")" | grep -o '<pre id="uitslag">[^<]*' | sed 's/<pre id="uitslag">//')"
case "$uit" in
  OK*) goed "Syntax: ${uit#OK } JavaScript-bestanden foutloos." ;;
  FOUT*) meld "Syntaxfout:"; printf '%s\n' "${uit#FOUT | }" | sed 's/ | /\n/g' | sed 's/^/    /' ;;
  *) meld "Syntaxcontrole liep niet (Chrome gaf geen uitslag)." ;;
esac

# --- 3. Tests opmaak.html ---------------------------------------------------
html="$(dom "$(url "$PWD/tests/opmaak.html")")"
som="$(printf '%s' "$html" | grep -o '<p id="som">[^<]*' | sed 's/<p id="som">//')"
case "$som" in
  *geslaagd\ ✓*) goed "Tests: $som" ;;
  *mislukt*) meld "Tests: $som"
             printf '%s' "$html" | grep -o '<li class="fout">[^<]*' | sed 's/<li class="fout">/    /' | head -20 ;;
  *) meld "Tests liepen niet (uitslag: '${som:-leeg}'). Geen internet voor React van cdnjs, een test die vastliep (> 60 s), of een laadfout in opmaak.js / ds/bundle.js." ;;
esac

exit $fout
