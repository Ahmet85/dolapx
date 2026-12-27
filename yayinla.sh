#!/bin/bash
# Web sürümünü paketleyip GitHub Pages'e (gh-pages dalı) yükler.
# Kullanım: ./yayinla.sh   →  https://ahmet85.github.io/dolapx/
set -euo pipefail
cd "$(dirname "$0")"

# Profil'in altında görünen yayın damgası (telefonda hangi sürümün açık olduğunu görmek için)
EXPO_PUBLIC_YAYIN="$(date '+%d.%m.%Y %H:%M')" npm run web:paket

GECICI=$(mktemp -d)
trap 'rm -rf "$GECICI"' EXIT

# Telefon eski sürümü bir süre hafızada tutar; eski sürümün sayfa dosyaları silinirse o sayfaya girince ekran kararır.
# Bu yüzden yayınlanan her sayfa dosyası, son kullanıldığı yayından sonra 14 gün daha yüklenir (yerel depo: .yayin-eski).
JS=_expo/static/js/web
mkdir -p .yayin-eski
cp dist/$JS/*.js .yayin-eski/
find .yayin-eski -name '*.js' -mtime +14 -delete
cp -R dist/. "$GECICI/"
cp .yayin-eski/*.js "$GECICI/$JS/"

cd "$GECICI"
git init -q -b gh-pages
git config user.name "Ahmet85"
git config user.email "163367169+Ahmet85@users.noreply.github.com"
git add -A
git commit -q -m "Web sürümü $(date '+%Y-%m-%d %H:%M')"
git push -q -f https://github.com/Ahmet85/dolapx.git gh-pages
echo "Yüklendi: https://ahmet85.github.io/dolapx/ (GitHub'ın yayınlaması 1-2 dakika sürebilir)"
