// Listedeki ürünü kullanıcının boydan fotoğrafında giydirilmiş gösterir. Görseller cihazda küçültülür, yalnız düğmeye
// basınca kendi ara sunucumuza (worker /giydir → Cloudflare Workers AI) gider; sonuç cihaza yazılır.
import type { GiydirHatasi, GiydirIstegi } from './banaGiydir';
import { kirp } from './beden.web';
import { DESENLER, RENKLER, secenekAdi } from './etiketler';
import { fotoAdresi } from './fotoDepo';
import type { Parca } from './gardirop';
import { kiyafetKutusu } from './goruntu.web';
import { altKategoriBul } from './kategoriler';
import { stilistAyariOku } from './stilist';
import { rolu } from './tarz';

export const giydirDestekleniyor = true;

const KENAR = 511; // model girdi görselini 512'den küçük ister
const ALAN = 1_000_000; // çıkan görsel ≈1 megapiksel

async function resim(uri: string): Promise<HTMLImageElement> {
  const img = new window.Image();
  img.src = uri;
  await img.decode();
  return img;
}

function tuval(en: number, boy: number) {
  const t = document.createElement('canvas');
  t.width = Math.max(1, Math.round(en));
  t.height = Math.max(1, Math.round(boy));
  const c = t.getContext('2d')!;
  c.imageSmoothingQuality = 'high';
  c.fillStyle = '#fff'; // saydam parça fotoğrafı beyaz zeminde gider
  c.fillRect(0, 0, t.width, t.height);
  return { t, c };
}

const jpeg = (t: HTMLCanvasElement): Promise<Blob> => new Promise((coz, red) => t.toBlob((b) => (b ? coz(b) : red(new Error('JPEG'))), 'image/jpeg', 0.93));

const KUCUK = ['ayakkabi', 'canta', 'sapka', 'atki', 'taki', 'aksesuar'];

interface Kutu { x: number; y: number; g: number; h: number }

/** Resmin (ya da kutusunun) uzun kenarı en çok `kenar` olan kopyası. */
function kopya(img: HTMLImageElement, kenar: number, k: Kutu = { x: 0, y: 0, g: img.naturalWidth, h: img.naturalHeight }, buyut = false) {
  const o = kenar / Math.max(k.g, k.h);
  const oran = buyut ? o : Math.min(1, o);
  const { t, c } = tuval(k.g * oran, k.h * oran);
  c.drawImage(img, k.x, k.y, k.g, k.h, 0, 0, t.width, t.height);
  return t;
}

/** Ekran görüntüsünde dokunulan ürün, çevresinde payla kırpılır (yazı ve düğmeler dışarıda kalsın). */
export async function urunuKirp(uri: string, nokta: { x: number; y: number }, kategori: string): Promise<string> {
  const img = await resim(uri);
  const G = img.naturalWidth;
  const Y = img.naturalHeight;
  const b = kiyafetKutusu(img, nokta.x, nokta.y);
  // Renk bölgesi parçanın bir kısmını bulabilir (önü açık montun tek yanı): giysi geniş, küçük parça dar kırpılır
  const enAz = KUCUK.includes(kategori) ? 0.5 : 0.85;
  const g = Math.min(G, Math.max((b?.g ?? 0) * 1.2, G * enAz));
  const h = Math.min(Y, Math.max((b?.h ?? 0) * 1.2, G * enAz));
  const ox = b ? b.x + b.g / 2 : nokta.x * G;
  const oy = b ? b.y + b.h / 2 : nokta.y * Y;
  const k = { x: Math.min(G - g, Math.max(0, ox - g / 2)), y: Math.min(Y - h, Math.max(0, oy - h / 2)), g, h };
  return kopya(img, 900, k).toDataURL('image/jpeg', 0.9);
}

/** Dolap parçasının yalnız türü gider: rengi ve deseni fotoğraf belirler (etiketteki renk yanlışsa model yazıya uyuyordu). */
const altta = (p: Parca, dis: boolean) => dis && rolu(p) === 'ust';
const turAdi = (p: Parca) => (altKategoriBul(p.kategori, p.altKategori)?.ad.en ?? 'garment').toLowerCase();

/** Alınacak ürünün adı, ekran görüntüsünde hangisi olduğu anlaşılsın diye rengiyle gider: "burgundy striped sweater" */
function adi(p: Parca): string {
  const desen = p.desen && p.desen !== 'duz' ? secenekAdi(DESENLER, p.desen, 'en') : '';
  return [secenekAdi(RENKLER, p.renk, 'en'), desen, altKategoriBul(p.kategori, p.altKategori)?.ad.en].filter(Boolean).join(' ').toLowerCase();
}

/**
 * Dolap parçaları tek görselde, 2×2. Dış giyimin altındaki üstün yalnız ortası (önü açık dış giyimde görünen yeri) konur:
 * bütünü gidince göğsündeki harf ve kolundaki şerit alınacak montun üstüne geçiyordu.
 */
async function pano(parcalar: Parca[], dis: boolean): Promise<Blob> {
  const { t, c } = tuval(510, 510);
  for (const [i, p] of parcalar.entries()) {
    const serit = altta(p, dis);
    const img = await resim(serit ? (await kirp(fotoAdresi(p.foto))).uri : fotoAdresi(p.foto));
    const G = img.naturalWidth * (serit ? 0.26 : 1);
    const o = Math.min(250 / G, 250 / img.naturalHeight);
    const g = G * o;
    const h = img.naturalHeight * o;
    c.drawImage(img, (img.naturalWidth - G) / 2, 0, G, img.naturalHeight, (i % 2) * 255 + (250 - g) / 2, Math.floor(i / 2) * 255 + (250 - h) / 2, g, h);
  }
  return jpeg(t);
}

export async function banaGiydir({ beden, urun, parcalar, dis }: GiydirIstegi): Promise<{ gorsel: string; oran: number } | { hata: GiydirHatasi }> {
  const ayar = await stilistAyariOku();
  if (!ayar) return { hata: 'ayar' };
  const kontrol = new AbortController();
  const zamanlayici = setTimeout(() => kontrol.abort(), 90_000);
  try {
    const ben = await resim(fotoAdresi(beden.foto));
    const G = ben.naturalWidth;
    const Y = ben.naturalHeight;
    // Yüz yakın planı: burun çevresinde omuz genişliği kadar kare
    const n = beden.noktalar;
    const omuz = Math.hypot((n[11].x - n[12].x) * G, (n[11].y - n[12].y) * Y);
    const k = Math.min(G, Y, Math.max(omuz * 1.1, G * 0.12));
    const yuz = { x: Math.min(G - k, Math.max(0, n[0].x * G - k / 2)), y: Math.min(Y - k, Math.max(0, n[0].y * Y - k / 2)), g: k, h: k };

    const dolaptan = parcalar.filter((p) => fotoAdresi(p.foto)).slice(0, 4);
    const f = new FormData();
    f.append('ben', await jpeg(kopya(ben, KENAR)), 'ben.jpg');
    f.append('yuz', await jpeg(kopya(ben, 500, yuz, true)), 'yuz.jpg');
    f.append('urun', await jpeg(kopya(await resim(fotoAdresi(urun.foto)), KENAR, undefined, true)), 'urun.jpg');
    if (dolaptan.length) f.append('pano', await pano(dolaptan, dis), 'pano.jpg');
    f.append('urunAdi', adi(urun));
    dolaptan.forEach((p) => f.append('parcaAdi', turAdi(p) + (altta(p, dis) ? ', close-up of its front centre' : '')));
    f.append('dis', dis ? '1' : '0');
    const oran = Math.min(1.2, Math.max(0.5, G / Y));
    const en = Math.floor(Math.sqrt(ALAN * oran) / 16) * 16;
    const boy = Math.floor(Math.sqrt(ALAN / oran) / 16) * 16;
    f.append('en', String(en));
    f.append('boy', String(boy));

    const r = await fetch(`${ayar.adres}/giydir`, { method: 'POST', headers: { 'x-erisim-kodu': ayar.kod }, body: f, signal: kontrol.signal });
    const v = (await r.json()) as { gorsel?: unknown; hata?: string };
    if (r.ok && typeof v.gorsel === 'string') return { gorsel: `data:image/jpeg;base64,${v.gorsel}`, oran: en / boy };
    return { hata: v.hata === 'kod' || v.hata === 'sinir' || v.hata === 'ret' ? v.hata : 'servis' };
  } catch {
    return { hata: 'servis' };
  } finally {
    clearTimeout(zamanlayici);
  }
}
