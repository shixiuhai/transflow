#!/usr/bin/env bash
# Build a Chrome Web Store upload zip.
#
# The CWS item already owns its public key. A manifest `key` that differs from
# that item key makes CWS reject the upload ("清单中 key 字段的值与当前内容不符").
# This packager removes only the manifest key; everything else is unchanged.
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION="${1:-$(node -p "require('./package.json').version")}"
SRC=".output/transflow-${VERSION}-chrome.zip"
OUT=".output/transflow-${VERSION}-cws.zip"
TMP=".output/cws-unpacked"
[ -f "$SRC" ] || { echo "missing $SRC; run: pnpm exec wxt zip" >&2; exit 1; }
rm -rf "$TMP" "$OUT"
mkdir -p "$TMP"
unzip -q "$SRC" -d "$TMP"
node -e '
const fs=require("fs"); const p=process.argv[1];
const m=JSON.parse(fs.readFileSync(p,"utf8")); delete m.key;
fs.writeFileSync(p, JSON.stringify(m));
' "$TMP/manifest.json"
(cd "$TMP" && zip -qr "$OLDPWD/$OUT" .)
rm -rf "$TMP"
unzip -p "$OUT" manifest.json | node -e '
let s=""; process.stdin.on("data",d=>s+=d).on("end",()=>{const m=JSON.parse(s); if("key" in m) throw new Error("key still present"); console.log(`packed ${m.name} ${m.version} -> CWS zip`);});
'
ls -lh "$OUT"
