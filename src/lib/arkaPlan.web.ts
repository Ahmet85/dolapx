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

  // 3) Maskeyi fotoğraf boyutuna büyütüp uygula
  const olcek = Math.min(1, CALISMA / Math.max(img.naturalWidth, img.naturalHeight));
  const G = Math.round(img.naturalWidth * olcek);
  const Y = Math.round(img.naturalHeight * olcek);
  const c = tuval(G, Y);
  c.ctx.drawImage(img, 0, 0, G, Y);
  c.ctx.globalCompositeOperation = 'destination-in';
  c.ctx.imageSmoothingQuality = 'high';
  c.ctx.drawImage(m.t, 0, 0, G, Y);

  // 4) Kıyafetin çevresine kırp (%4 pay)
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
