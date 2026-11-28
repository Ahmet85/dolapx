// Arka plan silme (web): U²-Net küçük modeli (u2netp, Apache 2.0) tarayıcıda ONNX Runtime Web (MIT) ile çalışır.
// Fotoğraf hiçbir sunucuya gönderilmez. İlk kullanımda ≈15 MB indirilir, sonra tarayıcı önbellekten kullanır.
// Telefon uygulamasında ileride sunucu tarafında yapılacak (bkz. arkaPlan.ts).

declare global {
  interface Window {
    ort?: any;
  }
}

// Yayında public/ dosyaları /dolapx/ altında; geliştirme sunucusu ise onları kökten verir.
const TABAN = __DEV__ ? '/' : `${process.env.EXPO_BASE_URL ?? ''}/`;
const GIRIS = 320; // modelin giriş boyutu
const CALISMA = 1000; // kesik fotoğrafın uzun kenarı
const ORTALAMA = [0.485, 0.456, 0.406];
const SAPMA = [0.229, 0.224, 0.225];

export const arkaPlanDestekleniyor = true;

let oturumSozu: Promise<any> | null = null;

function betikYukle(src: string): Promise<void> {
  return new Promise((coz, red) => {
    const b = document.createElement('script');
    b.src = src;
    b.onload = () => coz();
    b.onerror = () => red(new Error('ONNX Runtime yüklenemedi'));
    document.head.appendChild(b);
  });
}

function oturum(): Promise<any> {
  if (!oturumSozu) {
    oturumSozu = (async () => {
      if (!window.ort) await betikYukle(`${TABAN}ort/ort.wasm.min.js`);
      const ort = window.ort;
      ort.env.wasm.wasmPaths = `${TABAN}ort/`;
      ort.env.wasm.numThreads = 1; // GitHub Pages çoklu iş parçacığı başlıklarını vermiyor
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

/**
 * Modelin kıyafet sandığı ama zeminle aynı renkte olan, zeminden kesintisiz ulaşılan pikselleri
 * maskeden çıkarır (alfa = 0). Kıyafetle zemin arasında yeterli renk farkı yoksa hiçbir şeye dokunmaz.
 */
function zeminRenginiTemizle(rgb: Uint8ClampedArray, maske: Uint8ClampedArray, G: number, Y: number) {
  const n = G * Y;
  // Zeminin ve kıyafetin ortalama rengi
  let zr = 0, zg = 0, zb = 0, zs = 0;
  let kr = 0, kg = 0, kb = 0, ks = 0;
  for (let i = 0; i < n; i++) {
    const a = maske[i * 4 + 3];
    if (a < 25) {
      zr += rgb[i * 4]; zg += rgb[i * 4 + 1]; zb += rgb[i * 4 + 2]; zs++;
    } else if (a > 230) {
      kr += rgb[i * 4]; kg += rgb[i * 4 + 1]; kb += rgb[i * 4 + 2]; ks++;
    }
  }
  if (zs < n * 0.02 || ks < n * 0.02) return;
  zr /= zs; zg /= zs; zb /= zs;
  kr /= ks; kg /= ks; kb /= ks;
  const uzaklik = (r: number, g: number, b: number) =>
    Math.sqrt(0.3 * (r - zr) ** 2 + 0.59 * (g - zg) ** 2 + 0.11 * (b - zb) ** 2);

  // Her pikselin zemin rengine uzaklığı, kumaş/örtü dokusu gürültüsünü azaltmak için 3×3 ortalamalı
  const ham = new Float32Array(n);
  for (let i = 0; i < n; i++) ham[i] = uzaklik(rgb[i * 4], rgb[i * 4 + 1], rgb[i * 4 + 2]);
  const yatay = new Float32Array(n);
  for (let y = 0; y < Y; y++) {
    for (let x = 0; x < G; x++) {
      const i = y * G + x;
      yatay[i] = (ham[x > 0 ? i - 1 : i] + ham[i] + ham[x < G - 1 ? i + 1 : i]) / 3;
    }
  }
  const mesafe = new Float32Array(n);
  for (let y = 0; y < Y; y++) {
    for (let x = 0; x < G; x++) {
      const i = y * G + x;
      mesafe[i] = (yatay[y > 0 ? i - G : i] + yatay[i] + yatay[y < Y - 1 ? i + G : i]) / 3;
    }
  }

  // Eşik: zemin piksellerinin %90'ı bu uzaklığın altında kalıyor (biraz paylı)
  const kutu = new Uint32Array(256);
  for (let i = 0; i < n; i++) if (maske[i * 4 + 3] < 25) kutu[Math.min(255, Math.round(mesafe[i]))]++;
  let birikim = 0;
  let p90 = 255;
  for (let d = 0; d < 256; d++) {
    birikim += kutu[d];
    if (birikim >= zs * 0.9) {
      p90 = d;
      break;
    }
  }
  const esik = Math.min(90, Math.max(28, p90 * 1.6));
  if (uzaklik(kr, kg, kb) < esik * 1.8) return; // kıyafet zemine çok benziyor: dokunma

  // Zeminden başlayıp zemin rengindeki komşulara yayıl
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
      if (k < 0 || durum[k] || mesafe[k] >= esik) continue;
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

/**
 * Fotoğraftaki kıyafeti zeminden ayırır; kırpılmış, saydam zeminli PNG'nin blob: adresini döner.
 * Model kıyafeti güvenle bulamazsa null döner (orijinal fotoğraf kullanılır).
 */
export async function arkaPlaniKaldir(uri: string): Promise<string | null> {
  const ses = await oturum();
  const img = new window.Image();
  img.src = uri;
  await img.decode();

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
