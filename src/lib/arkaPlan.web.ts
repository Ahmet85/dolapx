// Arka plan silme (web): U²-Net küçük modeli (u2netp, Apache 2.0) tarayıcıda ONNX Runtime Web (MIT) ile çalışır.
// Fotoğraf hiçbir sunucuya gönderilmez. İlk kullanımda ≈15 MB indirilir, sonra tarayıcı önbellekten kullanır.
// Telefon uygulamasında ileride sunucu tarafında yapılacak (bkz. arkaPlan.ts).

import { ortYukle, TABAN } from './onnx.web';

const GIRIS = 320; // modelin giriş boyutu
const CALISMA = 1000; // kesik fotoğrafın uzun kenarı
const ORTALAMA = [0.485, 0.456, 0.406];
const SAPMA = [0.229, 0.224, 0.225];

export const arkaPlanDestekleniyor = true;

let oturumSozu: Promise<any> | null = null;

function oturum(): Promise<any> {
  if (!oturumSozu) {
    oturumSozu = (async () => {
      const ort = await ortYukle();
      return await ort.InferenceSession.create(`${TABAN}model/u2netp.onnx`, { executionProviders: ['wasm'] });
    })();
    oturumSozu.catch(() => {
      oturumSozu = null; // bir dahaki denemede yeniden yüklesin
    });
  }
  return oturumSozu;
}

/** Modeli önceden indirmeye başlar (Parça ekle ekranı açılınca çağrılır). */
export function arkaPlanHazirla() {
  oturum().catch(() => {});
}

function tuval(g: number, y: number) {
  const t = document.createElement('canvas');
  t.width = g;
  t.height = y;
  return { t, ctx: t.getContext('2d', { willReadFrequently: true })! };
}

/** Tek kanalda yarıçapı r olan kutu bulanıklığı (yatay + dikey, kayan toplam). */
function kutuBulanikla(kaynak: Float32Array, G: number, Y: number, r: number): Float32Array {
  const ara = new Float32Array(G * Y);
  const sonuc = new Float32Array(G * Y);
  for (let y = 0; y < Y; y++) {
    const s = y * G;
    let top = 0;
    let say = 0;
    for (let x = 0; x <= Math.min(r, G - 1); x++) {
      top += kaynak[s + x];
      say++;
    }
    for (let x = 0; x < G; x++) {
      ara[s + x] = top / say;
      const cik = x - r;
      const gir = x + r + 1;
      if (cik >= 0) {
        top -= kaynak[s + cik];
        say--;
      }
      if (gir < G) {
        top += kaynak[s + gir];
        say++;
      }
    }
  }
  for (let x = 0; x < G; x++) {
    let top = 0;
    let say = 0;
    for (let y = 0; y <= Math.min(r, Y - 1); y++) {
      top += ara[y * G + x];
      say++;
    }
    for (let y = 0; y < Y; y++) {
      sonuc[y * G + x] = top / say;
      const cik = y - r;
      const gir = y + r + 1;
      if (cik >= 0) {
        top -= ara[cik * G + x];
        say--;
      }
      if (gir < Y) {
        top += ara[gir * G + x];
        say++;
      }
    }
  }
  return sonuc;
}

const AGIRLIK = [0.3, 0.59, 0.11]; // göze göre renk ağırlıkları (R, G, B)

/**
 * Model iç boşlukları kıyafet sanar (pantolon bacak arası, askı deliği). Burada her pikselin renginin
 * zemine mi kıyafete mi daha yakın olduğuna bakılır; zemine yakın olup zeminden kesintisiz ulaşılan
 * yerler maskeden çıkarılır. Parlak saten, kırışık örtü gibi düz olmayan zeminlerde de çalışsın diye
 * renkler önce bulanıklaştırılır. Kıyafetle zemin arasında yeterli fark yoksa hiçbir şeye dokunmaz.
 */
function zeminRenginiTemizle(rgb: Uint8ClampedArray, maske: Uint8ClampedArray, G: number, Y: number) {
  const n = G * Y;
  const r = Math.max(2, Math.round(Math.min(G, Y) / 150));
  const kanal = [0, 1, 2].map((k) => {
    const a = new Float32Array(n);
    for (let i = 0; i < n; i++) a[i] = rgb[i * 4 + k];
    return kutuBulanikla(a, G, Y, r);
  });

  const ortalama = (sec: (i: number) => boolean) => {
    const t = [0, 0, 0];
    let s = 0;
    for (let i = 0; i < n; i++) {
      if (!sec(i)) continue;
      t[0] += kanal[0][i];
      t[1] += kanal[1][i];
      t[2] += kanal[2][i];
      s++;
    }
    return { renk: t.map((v) => v / Math.max(1, s)), sayi: s };
  };
  const zemin = ortalama((i) => maske[i * 4 + 3] < 25);
  let kiyafet = ortalama((i) => maske[i * 4 + 3] > 230);
  if (zemin.sayi < n * 0.02 || kiyafet.sayi < n * 0.02) return;

  const z = zemin.renk;
  let eksen = [0, 0, 0];
  let boy2 = 0;
  const eksenKur = () => {
    eksen = [0, 1, 2].map((k) => kiyafet.renk[k] - z[k]);
    boy2 = eksen.reduce((t, v, k) => t + AGIRLIK[k] * v * v, 0);
  };
  // t = 0: zemin rengi, t = 1: kıyafet rengi. dik: bu eksenin dışında kalan renk farkı.
  const konum = (i: number) => {
    let t = 0;
    let fark2 = 0;
    for (let k = 0; k < 3; k++) {
      const d = kanal[k][i] - z[k];
      t += AGIRLIK[k] * d * eksen[k];
      fark2 += AGIRLIK[k] * d * d;
    }
    t /= boy2;
    return { t, dik: Math.sqrt(Math.max(0, fark2 - t * t * boy2)) };
  };
  eksenKur();
  if (boy2 < 35 * 35) return;
  // Kıyafet ortalamasına modelin yanlışlıkla aldığı zemin parçaları karışmasın
  kiyafet = ortalama((i) => maske[i * 4 + 3] > 230 && konum(i).t > 0.35);
  if (kiyafet.sayi < n * 0.02) return;
  eksenKur();
  const karsitlik = Math.sqrt(boy2);
  if (karsitlik < 35) return; // kıyafet zemine çok benziyor: dokunma

  // Zeminden başlayıp zemine benzeyen komşulara yayıl
  const durum = new Uint8Array(n); // 1 = zemin, 2 = silinecek
  const kuyruk = new Int32Array(n);
  let bas = 0;
  let son = 0;
  let maskeAlani = 0;
  for (let i = 0; i < n; i++) {
    if (maske[i * 4 + 3] < 128) {
      durum[i] = 1;
      kuyruk[son++] = i;
    } else maskeAlani++;
  }
  let silinen = 0;
  while (bas < son) {
    const i = kuyruk[bas++];
    const x = i % G;
    const komsular = [x > 0 ? i - 1 : -1, x < G - 1 ? i + 1 : -1, i >= G ? i - G : -1, i + G < n ? i + G : -1];
    for (const k of komsular) {
      if (k < 0 || durum[k]) continue;
      const { t, dik } = konum(k);
      if (t >= 0.45 || dik >= karsitlik * 0.6) continue;
      durum[k] = 2;
      silinen++;
      kuyruk[son++] = k;
    }
  }
  if (silinen === 0 || silinen > maskeAlani * 0.4) return; // hiç yok ya da kıyafete taştı: dokunma

  for (let i = 0; i < n; i++) if (durum[i] === 2) maske[i * 4 + 3] = 0;
  // Yeni açılan kenarları biraz yumuşat
  for (let i = 0; i < n; i++) {
    if (durum[i] !== 0) continue;
    const x = i % G;
    if ((x > 0 && durum[i - 1] === 2) || (x < G - 1 && durum[i + 1] === 2) || (i >= G && durum[i - G] === 2) || (i + G < n && durum[i + G] === 2)) {
      maske[i * 4 + 3] = Math.round(maske[i * 4 + 3] * 0.55);
    }
  }
}

/** Kenar şeridindeki piksellerin çoğu saydamsa görselin arka planı zaten silinmiştir. */
function zatenSaydam(img: HTMLImageElement): boolean {
  const K = 64;
  const { ctx } = tuval(K, K);
  ctx.drawImage(img, 0, 0, K, K);
  const d = ctx.getImageData(0, 0, K, K).data;
  let kenar = 0;
  let saydam = 0;
  for (let y = 0; y < K; y++) {
    for (let x = 0; x < K; x++) {
      if (x > 2 && x < K - 3 && y > 2 && y < K - 3) continue;
      kenar++;
      if (d[(y * K + x) * 4 + 3] < 40) saydam++;
    }
  }
  return saydam / kenar > 0.6;
}

/**
 * Fotoğraftaki kıyafeti zeminden ayırır; kırpılmış, saydam zeminli PNG'nin blob: adresini döner.
 * Model kıyafeti güvenle bulamazsa null döner (orijinal fotoğraf kullanılır).
 */
export async function arkaPlaniKaldir(uri: string): Promise<string | null> {
  const img = new window.Image();
  img.src = uri;
  await img.decode();
  // Arka planı zaten saydam (ör. ChatGPT'de hazırlanmış ürün görseli): olduğu gibi kullan.
  // Modelden geçirilirse yumuşak maske kıyafetin içini yarı saydam yapıp koyu lekeler bırakıyor.
  if (zatenSaydam(img)) return uri;
  const ses = await oturum();

  // 1) Modele 320×320 giriş
  const g = tuval(GIRIS, GIRIS);
  g.ctx.drawImage(img, 0, 0, GIRIS, GIRIS);
  const piksel = g.ctx.getImageData(0, 0, GIRIS, GIRIS).data;
  let enBuyuk = 1;
  for (let i = 0; i < piksel.length; i += 4) enBuyuk = Math.max(enBuyuk, piksel[i], piksel[i + 1], piksel[i + 2]);
  const alan = GIRIS * GIRIS;
  const giris = new Float32Array(3 * alan);
  for (let i = 0; i < alan; i++) {
    for (let k = 0; k < 3; k++) giris[k * alan + i] = (piksel[i * 4 + k] / enBuyuk - ORTALAMA[k]) / SAPMA[k];
  }
  const tensor = new window.ort.Tensor('float32', giris, [1, 3, GIRIS, GIRIS]);
  const sonuc = await ses.run({ [ses.inputNames[0]]: tensor });
  const ham = sonuc[ses.outputNames[0]].data as Float32Array;

  // 2) Maskeyi 0–1 aralığına getir, yumuşak eşikle
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < alan; i++) {
    if (ham[i] < min) min = ham[i];
    if (ham[i] > max) max = ham[i];
  }
  const aralik = max - min || 1;
  const m = tuval(GIRIS, GIRIS);
  const maske = m.ctx.createImageData(GIRIS, GIRIS);
  let dolu = 0;
  for (let i = 0; i < alan; i++) {
    const deger = (ham[i] - min) / aralik;
    const a = Math.max(0, Math.min(1, (deger - 0.35) / 0.45)); // kenardaki zemin halesini azaltmak için sıkı eşik
    if (a > 0.5) dolu++;
    maske.data[i * 4 + 3] = Math.round(a * 255);
  }
  const oran = dolu / alan;
  if (oran < 0.03 || oran > 0.97) return null; // kıyafet bulunamadı ya da her yer "kıyafet"
  m.ctx.putImageData(maske, 0, 0);

  // 3) Maskeyi fotoğraf boyutuna büyüt
  const olcek = Math.min(1, CALISMA / Math.max(img.naturalWidth, img.naturalHeight));
  const G = Math.round(img.naturalWidth * olcek);
  const Y = Math.round(img.naturalHeight * olcek);
  const b = tuval(G, Y);
  b.ctx.imageSmoothingQuality = 'high';
  b.ctx.drawImage(m.t, 0, 0, G, Y);
  const buyukMaske = b.ctx.getImageData(0, 0, G, Y);

  const c = tuval(G, Y);
  c.ctx.drawImage(img, 0, 0, G, Y);
  const foto = c.ctx.getImageData(0, 0, G, Y);

  // 4) Renk temizliği: model içi boşlukları da kıyafet sanar (pantolon bacak arası, askı deliği).
  //    Zeminle aynı renkte olup zeminden kopmadan ulaşılabilen her yeri sil.
  zeminRenginiTemizle(foto.data, buyukMaske.data, G, Y);

  for (let i = 0; i < G * Y; i++) foto.data[i * 4 + 3] = buyukMaske.data[i * 4 + 3];
  c.ctx.putImageData(foto, 0, 0);

  // 5) Kıyafetin çevresine kırp (%4 pay)
  const veri = c.ctx.getImageData(0, 0, G, Y).data;
  let x0 = G;
  let y0 = Y;
  let x1 = 0;
  let y1 = 0;
  for (let y = 0; y < Y; y++) {
    for (let x = 0; x < G; x++) {
      if (veri[(y * G + x) * 4 + 3] > 24) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 <= x0 || y1 <= y0) return null;
  const pay = Math.round(Math.max(x1 - x0, y1 - y0) * 0.04);
  x0 = Math.max(0, x0 - pay);
  y0 = Math.max(0, y0 - pay);
  x1 = Math.min(G - 1, x1 + pay);
  y1 = Math.min(Y - 1, y1 + pay);
  const k = tuval(x1 - x0 + 1, y1 - y0 + 1);
  k.ctx.drawImage(c.t, x0, y0, k.t.width, k.t.height, 0, 0, k.t.width, k.t.height);

  const blob = await new Promise<Blob | null>((coz) => k.t.toBlob(coz, 'image/png'));
  return blob ? URL.createObjectURL(blob) : null;
}
