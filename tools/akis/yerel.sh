#!/bin/bash
# Yerel Akış veritabanını boşaltır (yalnız bu Mac'teki deneme). Kullanım: tools/akis/yerel.sh <klasör>
set -e
cd "$(dirname "$0")/../../worker"
cat > .wrangler/bosalt.sql <<'S'
DELETE FROM uye; DELETE FROM davet;
S
npx wrangler d1 execute yerel --local --persist-to "$1" -c .wrangler/yerel.toml --file .wrangler/bosalt.sql >/dev/null 2>&1
