// Kombin motorunu (src/lib/tarz.ts) örnek dolaplarla dener ve göze batan kombinleri sayar.
// node tools/kombin-denetim/denetim.mjs [--ornek KOD] [--liste PROFİL] [--yeni] [--dolap yedek.json]
// Denetim kuralları motordan ayrı yazılmıştır; motor değişince önce/sonra karşılaştırması için.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { DOLAPLAR, YENI_DOLAPLAR } from './dolaplar.mjs';

const KOK = path.resolve(import.meta.dirname, '../..');
const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'kombin-'));
for (const ad of ['tarz', 'etiketler', 'varsayilanlar', 'kategoriler', 'uyumKurallari']) {
  const f = `${KOK}/src/lib/${ad}.ts`;
  if (!fs.existsSync(f)) continue;
  const js = ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: 'ESNext', target: 'ES2022' } }).outputText;
  fs.writeFileSync(`${gecici}/${ad}.mjs`, js.replace(/from '\.\/(\w+)'/g, "from './$1.mjs'"));
}
const yukle = (ad) => import(pathToFileURL(`${gecici}/${ad}.mjs`).href);
const { tarzYap, rolu, etkinlikBul } = await yukle('tarz');
const { VARSAYILANLAR } = await yukle('varsayilanlar');
const { KATEGORILER } = await yukle('kategoriler');
fs.rmSync(gecici, { recursive: true });
const arg = (a) => (process.argv.includes(a) ? process.argv[process.argv.indexOf(a) + 1] : undefined);

/** "gomlek beyaz kareli keten r3 s2 'Ad'" → parça; yazılmayan etiketler uygulamadaki varsayılanlardan gelir. */
function parca(satir, i) {
  const ad = satir.match(/'(.+)'/)?.[1];
  const [tur, renk, ...ek] = satir.replace(/'.+'/, '').trim().split(/\s+/);
  const kategori = KATEGORILER.find((k) => k.alt.some((x) => x.id === tur));
  if (!kategori) throw new Error(`tür yok: ${tur}`);
  const p = { id: `p${i}`, foto: '', ad: ad ?? `${renk} ${tur}`, kategori: kategori.id, altKategori: tur, renk, desen: 'duz', mevsimler: [], resmiyet: 3, sicaklik: 3, durum: 'dolapta', giyilmeSayisi: 1, eklenme: '2026-01-01', ...VARSAYILANLAR[tur] };
  for (const e of ek) {
    if (/^r\d$/.test(e)) p.resmiyet = +e[1];
    else if (/^s\d$/.test(e)) p.sicaklik = +e[1];
    else if (['cizgili', 'kareli', 'puantiyeli', 'cicekli', 'desenli', 'hayvan', 'kamuflaj'].includes(e)) p.desen = e;
    else if (['dar', 'normal', 'bol', 'oversize'].includes(e)) p.kalip = e;
    else p.kumas = e;
  }
  return p;
}

const CANLI = ['mavi', 'yesil', 'bordo', 'kirmizi', 'pembe', 'mor', 'sari', 'turuncu', 'haki', 'acik-mavi'];
const KAVGA = ['kirmizi+pembe', 'kirmizi+turuncu', 'kirmizi+yesil', 'kirmizi+mor', 'kirmizi+sari', 'mor+turuncu', 'mor+yesil', 'mor+sari', 'pembe+turuncu', 'pembe+sari', 'bordo+turuncu', 'bordo+mor', 'sari+turuncu', 'sari+yesil', 'turuncu+yesil', 'haki+mor', 'mavi+turuncu'];
const sporSapka = (p) => p.altKategori !== 'bere' && /kep\b|spor|beyzbol|cap\b/i.test(p.ad);

function denet(ogeler, i) {
  const h = [];
  const P = ogeler.map((o) => o.parca);
  const tur = (...t) => P.some((p) => t.includes(p.altKategori));
  const rol = (r) => ogeler.find((o) => o.rol === r)?.parca;
  const ciddi = tur('takim-elbise', 'dopiyes') || etkinlikBul(i.etkinlik).resmiyet >= 4;
  const v = new Set(P.filter((p) => p.altKategori !== 'jean').flatMap((p) => [p.renk, p.ikinciRenk]).filter((r) => CANLI.includes(r)));
  const L = [...v].sort();
  if (v.size >= 3) h.push('3 canlı renk');
  if (L.some((a, x) => L.slice(x + 1).some((b) => KAVGA.includes(`${a}+${b}`)))) h.push('kavgalı renkler');
  if (P.filter((p) => /hırka|hirka/i.test(p.ad)).length > 1) h.push('hırka üstüne hırka');
  if (P.filter((p) => p.desen !== 'duz' && p.desen).length > 1) h.push('iki desen');
  if (ciddi && rol('bas') && !['esarp', 'sal-ortu'].includes(rol('bas').altKategori)) h.push('resmî kombinde şapka');
  if (rol('bas') && sporSapka(rol('bas')) && tur('blazer', 'kaban', 'trenckot', 'klasik', 'topuklu', 'elbise', 'loafer')) h.push('spor kep + klasik');
  if (rol('bas')?.altKategori === 'kasket' && !sporSapka(rol('bas')) && tur('mont', 'sweatshirt')) h.push('klasik kasket + sportif');
  if (tur('sirt') && (tur('takim-elbise', 'dopiyes', 'topuklu', 'klasik', 'abaya') || ['dugun', 'aksam', 'nisan', 'randevu', 'kina', 'mezuniyet', 'mulakat'].includes(i.etkinlik))) h.push('şık kombinde sırt çantası');
  if (tur('clutch') && (tur('spor-ayakkabi', 'mont', 'sweatshirt', 'bot') || ['is', 'gunluk', 'seyahat', 'mulakat'].includes(i.etkinlik))) h.push('gündüz clutch');
  if (tur('evrak') && ['randevu', 'dugun', 'aksam', 'nisan', 'kina', 'gunluk', 'seyahat', 'bayram'].includes(i.etkinlik)) h.push('işsiz evrak çantası');
  if (tur('sort') && (tur('kazak', 'bot', 'topuklu', 'klasik', 'blazer', 'kaban', 'trenckot', 'mont') || !['sicak', 'ilik'].includes(i.hava))) h.push('şort uyumsuz');
  if (tur('topuklu') && tur('sweatshirt', 'tisort', 'mont') && !tur('blazer')) h.push('topuklu + spor üst');
  if (tur('topuklu') && ['seyahat', 'spor'].includes(i.etkinlik)) h.push('yolda/sporda topuklu');
  if (tur('topuklu', 'babet') && ['yagmur', 'soguk'].includes(i.hava) && i.dolap.some((p) => p.altKategori === 'bot') && i.etkinlik === 'gunluk') h.push('kışın açık ayakkabı');
  if (tur('takim-elbise', 'dopiyes') && tur('spor-ayakkabi', 'mont', 'bot')) h.push('takım + spor parça');
  if (!i.rahat && ['dugun', 'nisan', 'mulakat', 'is', 'aksam'].includes(i.etkinlik) && tur('spor-ayakkabi')) h.push('resmî yerde spor ayakkabı');
  if (['dugun', 'nisan', 'mulakat'].includes(i.etkinlik) && tur('jean')) h.push('resmî yerde jean');
  if (i.etkinlik === 'spor' && tur('jean', 'kazak', 'gomlek', 'pantolon', 'elbise', 'etek', 'bot')) h.push('sporda günlük giysi');
  if (i.hava === 'soguk' && ['ceket', 'blazer', 'yelek', 'trenckot', undefined].includes(rol('dis')?.altKategori) && i.dolap.some((p) => ['mont', 'kaban'].includes(p.altKategori))) h.push('soğukta ince dış giyim');
  if (i.hava === 'soguk' && tur('atlet', 'tisort') && !tur('kazak', 'hirka', 'sweatshirt')) h.push('soğukta ince üst');
  if (i.hava === 'sicak' && tur('bot', 'kazak', 'sweatshirt')) h.push('sıcakta kalın');
  if (tur('atki') && i.hava === 'ilik') h.push('ılıkta atkı');
  const kot = P.filter((p) => p.kumas === 'denim');
  if (new Set(kot.map((p) => p.renk)).size < kot.length) h.push('kot üstüne kot');
  const taki = P.filter((p) => ['taki', 'aksesuar'].includes(p.kategori));
  if (taki.some((p) => p.renk === 'altin') && taki.some((p) => p.renk === 'gumus')) h.push('altın + gümüş');
  const deri = P.filter((p) => ['klasik', 'loafer', 'kemer', 'evrak'].includes(p.altKategori));
  if (deri.some((p) => p.renk === 'siyah') && deri.some((p) => ['kahve', 'taba'].includes(p.renk))) h.push('siyah + kahve deri');
  const iddia = P.filter((p) => (p.desen && !['duz', 'cizgili'].includes(p.desen)) || ['altin', 'gumus'].includes(p.renk) && !['taki', 'aksesuar'].includes(p.kategori) || ['kirmizi', 'turuncu', 'sari', 'mor', 'pembe'].includes(p.renk) || ['bas'].includes(rolu(p)) && p.altKategori !== 'bere' && !['esarp', 'sal-ortu'].includes(p.altKategori) || /kroko|parlak|pul|payet|simli|tüy/i.test(p.ad));
  if (iddia.length > 2) h.push('fazla iddialı parça');
  return h;
}

const ETKINLIK = ['gunluk', 'is', 'aksam', 'randevu', 'dugun', 'spor', 'seyahat', 'nisan', 'bayram', 'mulakat'];
const HAVA = ['sicak', 'ilik', 'serin', 'soguk', 'yagmur'];
const TOHUM = +(arg('--tohum') ?? 8);
const dolaplar = Object.entries(process.argv.includes('--yeni') ? YENI_DOLAPLAR : DOLAPLAR).map(([ad, d]) => ({ ad, ...d, parcalar: d.parcalar.map(parca) }));
if (arg('--dolap')) {
  const parcalar = JSON.parse(fs.readFileSync(arg('--dolap'), 'utf8')).parcalar.map((p) => ({ ...p, foto: '' }));
  dolaplar.splice(0, dolaplar.length, { ad: 'gerçek dolap', parcalar, tarzlar: (arg('--tarz') ?? 'klasik').split(',') });
}
const toplam = {};
const ornek = {};
let kombinSayisi = 0;
let hatali = 0;
for (const d of dolaplar) {
  let n = 0;
  let k = 0;
  const bos = [];
  const cesit = new Set();
  for (const etkinlik of ETKINLIK)
    for (const hava of HAVA) {
      let en = 0;
      for (let t = 1; t <= TOHUM; t++) {
        const r = tarzYap(d.parcalar, { etkinlik, hava, reddedilen: new Set(), tohum: t * 7919, tarzlar: d.tarzlar, tesettur: d.tesettur });
        en = Math.max(en, r.kombinler.length);
        for (const x of r.kombinler) {
          n++;
          cesit.add(x.anahtar);
          const h = denet(x.ogeler, { etkinlik, hava, dolap: d.parcalar, rahat: r.uyarilar.includes('gevsetildi') });
          if (h.length) k++;
          const satir = `${d.ad} · ${etkinlik} · ${hava}: ${x.ogeler.map((o) => o.parca.ad).join(' | ')}`;
          if (arg('--liste') === d.ad && t === 1) console.log(satir, h.length ? `  << ${h.join(', ')}` : '');
          for (const kod of h) {
            toplam[kod] = (toplam[kod] ?? 0) + 1;
            (ornek[kod] ??= []).push(satir);
          }
        }
      }
      if (!en) bos.push(`${etkinlik}/${hava}`);
    }
  kombinSayisi += n;
  hatali += k;
  console.log(`${d.ad.padEnd(16)} ${String(d.parcalar.length).padStart(3)} parça  ${String(n).padStart(5)} kombin  ${String(cesit.size).padStart(4)} çeşit  hatalı %${((k / Math.max(1, n)) * 100).toFixed(1)}  boş ${bos.length}/50 ${bos.length <= 12 ? bos.join(' ') : ''}`);
}
console.log(`\nTOPLAM ${kombinSayisi} kombin, hatalı ${hatali} (%${((hatali / kombinSayisi) * 100).toFixed(1)})`);
for (const [kod, s] of Object.entries(toplam).sort((a, b) => b[1] - a[1])) console.log(String(s).padStart(6), kod.padEnd(28), arg('--ornek') ? '' : `ör. ${ornek[kod][Math.floor(ornek[kod].length / 2)]}`);
if (arg('--ornek')) for (const s of (ornek[arg('--ornek')] ?? []).filter((_, i, l) => i % Math.ceil(l.length / 12) === 0)) console.log(' -', s);
