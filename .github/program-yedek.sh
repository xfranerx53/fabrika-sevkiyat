#!/bin/bash
# v256: Google Drive için PROGRAM yedeği (tam veri + kaynak kod). Yalnız değiştiyse yüklenir; mag-yonetim «drive-yedek» sürüm ekleri.
# Drive'daki Apps Script görevi (mag-yonetim/araclar/drive-yedek) bunları alır: Program yedeği/. Günlükte yalnız boyut ve sayı.
set -e
R=xfranerx53/mag-yonetim; T=drive-yedek; D=drive-cikti; rm -rf $D; mkdir -p $D
gh release view $T -R $R >/dev/null 2>&1 || gh release create $T -R $R --title "Google Drive için program yedeği" --notes "Son hâl. Drive görevi buradan alır. Silmeyin." >/dev/null
gh release download $T -R $R -p drive-durum.json --clobber 2>/dev/null || echo '{}' > drive-durum.json
KOD="$(git rev-parse HEAD)"; YON=""
mkdir -p yonetim-kopya
if [ -n "$YONETIM_KOPYA" ]; then cp -r "$YONETIM_KOPYA/araclar" yonetim-kopya/; else gh api "repos/$R/tarball/main" | tar -xz --strip-components=1 -C yonetim-kopya --wildcards '*/araclar/*'; fi
YON=$(cd yonetim-kopya && find araclar -type f -not -path '*/__pycache__/*' -print0 | sort -z | xargs -0 sha256sum | sha256sum | cut -c1-20)
node .github/program-yedek.mjs "$KOD" "$YON" $D
if [ -f $D/program.istek ]; then
  rm $D/program.istek; mkdir -p pk/fabrika-sevkiyat pk/mag-yonetim; git archive HEAD | tar -x -C pk/fabrika-sevkiyat
  cp -r yonetim-kopya/araclar pk/mag-yonetim/   # notlar (DEVIR-NOTU vb.) kişisel bilgi içerdiği için konmaz
  (cd pk && zip -qr ../$D/program.zip . -x '*/__pycache__/*'); cp .github/geri-yukleme.txt $D/oku.txt
fi
rm -rf yonetim-kopya pk
YENI=$(ls $D | grep -v drive-durum.json || true)
[ -z "$YENI" ] && { echo "ℹ Program yedeği: değişiklik yok, yüklenmedi"; exit 0; }
[ -n "$DENEME" ] && { ls -la $D | awk 'NR>1{print $5,$9}'; exit 0; }
for i in 1 2 3; do gh release upload $T $(ls -d $D/* | grep -v drive-durum.json) -R $R --clobber && break; [ $i = 3 ] && { echo "❌ Program yedeği yüklenemedi"; exit 1; }; sleep $((i*10)); done
gh release upload $T $D/drive-durum.json -R $R --clobber
echo "✅ Program yedeği (Drive için) yüklendi: $(echo $YENI | tr '\n' ' ') $(du -sh $D | cut -f1)"
