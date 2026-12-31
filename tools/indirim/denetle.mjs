// veri/indirimler.json'u uygulamanın kendi kurallarıyla denetler; hata varsa 1 ile çıkar. Kullanım: node tools/indirim/denetle.mjs
import { readFileSync } from 'node:fs';
import ts from 'typescript';
const kok = new URL('../../', import.meta.url);
const js = ts.transpileModule(readFileSync(new URL('src/lib/indirim.ts', kok), 'utf8'), { compilerOptions: { module: 'esnext', target: 'es2022' } }).outputText;
const m = await import('data:text/javascript,' + encodeURIComponent(js));
const ham = JSON.parse(readFileSync(new URL('veri/indirimler.json', kok), 'utf8'));
const l = m.listeOku(ham);
const hata = [];
const bugun = new Date().toLocaleDateString('sv');
if (!l) hata.push('liste okunamadı');
else {
  if (l.kampanyalar.length !== ham.kampanyalar.length) hata.push(`${ham.kampanyalar.length - l.kampanyalar.length} kayıt kurallara uymuyor`);
  if (l.guncel > bugun) hata.push('guncel ileri tarihli');
  for (const k of l.kampanyalar) {
    if (!l.bakilan.includes(k.magaza)) hata.push(`${k.magaza}: bakilan listesinde yok`);
    if (k.bitis && k.bitis < l.guncel) hata.push(`${k.magaza}: bitmiş kampanya`);
    if (k.bitis && k.baslangic && k.bitis < k.baslangic) hata.push(`${k.magaza}: bitiş başlangıçtan önce`);
    if (k.durum === 'basladi' && k.baslangic && k.baslangic > l.guncel) hata.push(`${k.magaza}: ileri tarihli kampanya "basladi" olamaz`);
  }
  if (new Set(l.kampanyalar.map((k) => k.magaza + k.tr)).size !== l.kampanyalar.length) hata.push('yinelenen kayıt');
}
console.log(hata.length ? `HATA\n${hata.join('\n')}` : `Tamam: ${l.guncel}, ${l.kampanyalar.length} kampanya, ${l.bakilan.length} mağaza`);
process.exit(hata.length ? 1 : 0);
