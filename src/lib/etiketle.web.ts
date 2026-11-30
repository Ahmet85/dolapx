// Fotoğraftan tür / desen / kumaş tahmini (web): OpenAI CLIP ViT-B/32 (MIT) görüntü kodlayıcısı tarayıcıda çalışır.
// Etiket metinlerinin karşılıkları tools/clip-etiket/uret.mjs ile önceden hesaplanıp public/model/clip-etiketler.json'a yazıldı.
// Fotoğraf cihazdan çıkmaz. İlk kullanımda ≈89 MB model iner ve tarayıcıda saklanır.
import { kategoriBul } from './kategoriler';
import { modelIndir, ortYukle, TABAN } from './onnx.web';

export const etiketlemeDestekleniyor = true;

const GIRIS = 224;
const ORTALAMA = [0.48145466, 0.4578275, 0.40821073];
const SAPMA = [0.26862954, 0.26130258, 0.27577711];
const OLCEK = 100; // CLIP'in logit ölçeği

type Vektorler = Record<string, Float32Array>;
type Sikistirilmis = Record<string, [number, string]>; // [ölçek, int8 base64]
interface HamEtiketler {
  surum: 2;
  isim: Record<string, string>; // altKategori → modelin anladığı İngilizce ad ("sweater")
  tur: Sikistirilmis; // 'kategori/altKategori'
  renk: Record<string, Sikistirilmis>; // ad → renk id
  desen: Record<string, Sikistirilmis>; // ad → desen id
}
interface Etiketler {
  isim: Record<string, string>;
  tur: Vektorler;
  renk: Record<string, Vektorler>;
  desen: Record<string, Vektorler>;
}

function ac(s: Sikistirilmis): Vektorler {
  const o: Vektorler = {};
  for (const [id, [olcek, b64]] of Object.entries(s)) {
    const ikili = atob(b64);
    const v = new Float32Array(ikili.length);
    for (let i = 0; i < ikili.length; i++) v[i] = ((ikili.charCodeAt(i) << 24) >> 24) * olcek; // işaretli bayt
    o[id] = v;
  }
  return o;
}

function etiketleriAc(h: HamEtiketler): Etiketler {
  const grup = (g: Record<string, Sikistirilmis>) => Object.fromEntries(Object.entries(g).map(([k, v]) => [k, ac(v)]));
  return { isim: h.isim, tur: ac(h.tur), renk: grup(h.renk), desen: grup(h.desen) };
}

export interface TurAdayi {
  kategori: string;
  altKategori: string;
  olasilik: number;
}

export interface EtiketTahmini {
  turler: TurAdayi[]; // en olasıdan başlayarak ilk 3
  desen?: string;
  renk?: string;
  ikinciRenk?: string;
}

let hazirlik: Promise<{ ses: any; etiketler: Etiketler }> | null = null;
const dinleyiciler = new Set<(oran: number) => void>();

/** Modeli indirmeye başlar; ilerleme 0–1 (yalnız ilk indirmede). */
export function etiketlemeHazirla(ilerleme?: (oran: number) => void) {
  if (ilerleme) dinleyiciler.add(ilerleme);
  if (!hazirlik) {
    hazirlik = (async () => {
      const [ort, bayt, etiketler] = await Promise.all([
        ortYukle(),
        modelIndir('model/clip-vision-q8.onnx', (o) => dinleyiciler.forEach((d) => d(o))),
        fetch(`${TABAN}model/clip-etiketler.json`).then(async (y) => etiketleriAc((await y.json()) as HamEtiketler)),
      ]);
      const ses = await ort.InferenceSession.create(bayt, { executionProviders: ['wasm'] });
      return { ses, etiketler };
    })();
    hazirlik.catch(() => {
      hazirlik = null;
    });
  }
  return hazirlik;
}

function resim(uri: string): Promise<HTMLImageElement> {
  return new Promise((coz, red) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => coz(img);
    img.onerror = () => red(new Error('resim yüklenemedi'));
    img.src = uri;
  });
}

/** Kıyafetin tamamı görünsün diye kırpmadan kareye sığdırır, açık zemine oturtur. */
async function girdi(uri: string): Promise<Float32Array> {
  const img = await resim(uri);
  const t = document.createElement('canvas');
  t.width = GIRIS;
  t.height = GIRIS;
  const ctx = t.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, GIRIS, GIRIS);
  const oran = Math.min(GIRIS / img.naturalWidth, GIRIS / img.naturalHeight) * 0.94;
  const g = img.naturalWidth * oran;
  const y = img.naturalHeight * oran;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, (GIRIS - g) / 2, (GIRIS - y) / 2, g, y);
  const p = ctx.getImageData(0, 0, GIRIS, GIRIS).data;
  const alan = GIRIS * GIRIS;
  const v = new Float32Array(3 * alan);
  for (let i = 0; i < alan; i++) for (let k = 0; k < 3; k++) v[k * alan + i] = (p[i * 4 + k] / 255 - ORTALAMA[k]) / SAPMA[k];
  return v;
}

function olasiliklar(goruntu: Float32Array, vektorler: Vektorler, izin?: (id: string) => boolean): [string, number][] {
  const puanlar = Object.entries(vektorler)
    .filter(([id]) => !izin || izin(id))
    .map(([id, v]) => {
      let s = 0;
      for (let i = 0; i < v.length; i++) s += v[i] * goruntu[i];
      return [id, s * OLCEK] as [string, number];
    });
  const enBuyuk = Math.max(...puanlar.map((x) => x[1]));
  const ustel = puanlar.map(([id, s]) => [id, Math.exp(s - enBuyuk)] as [string, number]);
  const toplam = ustel.reduce((a, x) => a + x[1], 0);
  return ustel.map(([id, e]) => [id, e / toplam] as [string, number]).sort((a, b) => b[1] - a[1]);
}

const birimle = (v: Float32Array) => {
  const n = Math.hypot(...v) || 1;
  return v.map((x) => x / n);
};

async function gomme(ses: any, ort: any, uri: string): Promise<Float32Array> {
  const tensor = new ort.Tensor('float32', await girdi(uri), [1, 3, GIRIS, GIRIS]);
  const sonuc = await ses.run({ [ses.inputNames[0]]: tensor });
  return birimle(sonuc[ses.outputNames[0]].data as Float32Array);
}

/**
 * Parçanın türünü (ilk 3 aday), desenini ve rengini tahmin eder.
 * Tür ve desen için arka planı silinmiş ve orijinal fotoğrafın ortak görüntüsü kullanılır (ikisi birlikte daha isabetli);
 * renk, kesik fotoğrafta modelin tahmini ile piksellerin palet dağılımı birleştirilerek bulunur.
 * uygunMu: profile göre gösterilmeyecek türleri eler.
 */
export async function etiketTahmin(
  o: { kesik?: string; orijinal: string; paylar?: Record<string, number> | null },
  uygunMu?: (kategori: string, altKategori: string) => boolean,
): Promise<EtiketTahmini> {
  const { ses, etiketler } = await etiketlemeHazirla();
  const ort = await ortYukle();
  const gOrj = await gomme(ses, ort, o.orijinal);
  const gKesik = o.kesik ? await gomme(ses, ort, o.kesik) : null;
  const ortak = gKesik ? birimle(gKesik.map((x, i) => x + gOrj[i])) : gOrj;

  const turler = olasiliklar(ortak, etiketler.tur, (id) => {
    const [k, a] = id.split('/');
    return !!kategoriBul(k) && (!uygunMu || uygunMu(k, a));
  })
    .slice(0, 3)
    .map(([id, olasilik]) => {
      const [kategori, altKategori] = id.split('/');
      return { kategori, altKategori, olasilik };
    });
  if (!turler.length) return { turler };

  const isim = etiketler.isim[turler[0].altKategori];
  const desenler = etiketler.desen[isim] ? olasiliklar(ortak, etiketler.desen[isim]) : [];
  // Emin değilse düz say (örgü dokusu kolayca "desenli" sanılıyor)
  const desen = desenler[0] && desenler[0][0] !== 'duz' && desenler[0][1] >= 0.5 ? desenler[0][0] : 'duz';

  let renk: string | undefined;
  let ikinciRenk: string | undefined;
  if (etiketler.renk[isim]) {
    const model = Object.fromEntries(olasiliklar(gKesik ?? gOrj, etiketler.renk[isim]));
    const paylar = o.paylar ?? {};
    const puan = (id: string) => Math.log((model[id] ?? 0) + 1e-4) + (o.paylar ? Math.log((paylar[id] ?? 0) + 0.02) : 0);
    renk = Object.keys(model).sort((a, b) => puan(b) - puan(a))[0];
    // İkinci renk: piksellerin en az %25'i ve model de olası buluyor
    const aday = Object.entries(paylar)
      .filter(([id]) => id !== renk)
      .sort((a, b) => b[1] - a[1])[0];
    if (aday && aday[1] >= 0.25 && (model[aday[0]] ?? 0) >= 0.05) ikinciRenk = aday[0];
  }
  return { turler, desen, renk, ikinciRenk };
}
