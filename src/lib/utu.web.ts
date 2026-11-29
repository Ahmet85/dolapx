// Kırışıklık azaltma (web, yapay zekâsız): kırışıklık, kumaşın üzerinde orta büyüklükte açık-koyu
// gölge dalgalarıdır. Parlaklığı üç ölçekte ayırırız: ince doku (iplik, örgü) + orta ölçek (kırışık
// gölgeleri) + geniş ölçek (genel ışık). Orta ölçeği bastırıp doku ve genel ışığı koruruz.
// Güçlü karşıtlıklar (desen, dikiş, cep kenarı) korunur. Fotoğraf cihazdan çıkmaz.
export const utuDestekleniyor = true;
export type UtuGucu = 'hafif' | 'orta' | 'guclu';
const KAT: Record<UtuGucu, number> = { hafif: 0.5, orta: 0.8, guclu: 1 };
const UZUN_KENAR = 1000;

function resimYukle(uri: string): Promise<HTMLImageElement> {
  return new Promise((coz, red) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => coz(img);
    img.onerror = () => red(new Error('resim yüklenemedi'));
    img.src = uri;
  });
}

// Tek yönlü kutu bulanıklığı (kayan toplam), yerinde değil
function kutu(kaynak: Float32Array, hedef: Float32Array, g: number, y: number, r: number, yatay: boolean) {
  const n = yatay ? g : y;
  const m = yatay ? y : g;
  for (let j = 0; j < m; j++) {
    const idx = (i: number) => (yatay ? j * g + i : i * g + j);
    let top = 0;
    for (let i = -r; i <= r; i++) top += kaynak[idx(Math.min(n - 1, Math.max(0, i)))];
    for (let i = 0; i < n; i++) {
      hedef[idx(i)] = top / (2 * r + 1);
      top += kaynak[idx(Math.min(n - 1, i + r + 1))] - kaynak[idx(Math.max(0, i - r))];
    }
  }
}

// Gauss'a yakın bulanıklık: üç kez yatay + dikey kutu
function bulanik(x: Float32Array, g: number, y: number, r: number): Float32Array {
  const a = Float32Array.from(x);
  const b = new Float32Array(x.length);
  for (let k = 0; k < 3; k++) {
    kutu(a, b, g, y, r, true);
    kutu(b, a, g, y, r, false);
  }
  return a;
}

// Saydam zemin hesaba katılmadan bulanıklaştır (kenarda zemin rengi kumaşa sızmasın)
function maskeliBulanik(L: Float32Array, w: Float32Array, g: number, y: number, r: number): Float32Array {
  const lw = new Float32Array(L.length);
  for (let i = 0; i < L.length; i++) lw[i] = L[i] * w[i];
  const pay = bulanik(lw, g, y, r);
  const payda = bulanik(w, g, y, r);
  for (let i = 0; i < L.length; i++) pay[i] = payda[i] > 1e-3 ? pay[i] / payda[i] : L[i];
  return pay;
}

function zeminiAyikla(d: Uint8ClampedArray, w: Float32Array, g: number, y: number) {
  const kenar: number[][] = [[], [], []];
  const ekle = (i: number) => {
    for (let k = 0; k < 3; k++) kenar[k].push(d[i * 4 + k]);
  };
  for (let x = 0; x < g; x += 2) {
    ekle(x);
    ekle((y - 1) * g + x);
  }
  for (let j = 0; j < y; j += 2) {
    ekle(j * g);
    ekle(j * g + g - 1);
  }
  const ortanca = kenar.map((liste) => liste.sort((a, b) => a - b)[liste.length >> 1]);
  for (let i = 0; i < w.length; i++) {
    const u = Math.hypot(d[i * 4] - ortanca[0], d[i * 4 + 1] - ortanca[1], d[i * 4 + 2] - ortanca[2]);
    w[i] = Math.max(0, Math.min(1, (u - 18) / 22));
  }
}

export async function kirisikligiAzalt(uri: string, guc: UtuGucu): Promise<string | null> {
  const img = await resimYukle(uri);
  const olcek = Math.min(1, UZUN_KENAR / Math.max(img.naturalWidth, img.naturalHeight));
  const g = Math.max(1, Math.round(img.naturalWidth * olcek));
  const y = Math.max(1, Math.round(img.naturalHeight * olcek));
  const c = document.createElement('canvas');
  c.width = g;
  c.height = y;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, g, y);
  const veri = ctx.getImageData(0, 0, g, y);
  const d = veri.data;
  const n = g * y;

  const L = new Float32Array(n);
  const w = new Float32Array(n);
  let saydamVar = false;
  for (let i = 0; i < n; i++) {
    L[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    w[i] = d[i * 4 + 3] / 255;
    if (d[i * 4 + 3] < 250) saydamVar = true;
  }
  // Arka planı silinmemiş fotoğraf: zemin rengini kenarlardan tahmin et, ona benzeyen pikselleri hesaba katma
  if (!saydamVar) zeminiAyikla(d, w, g, y);

  const boyut = Math.max(g, y);
  const ince = maskeliBulanik(L, w, g, y, Math.max(2, Math.round(boyut * 0.004))); // doku altı
  const genis = maskeliBulanik(L, w, g, y, Math.max(8, Math.round(boyut * 0.05))); // genel ışık
  const k = KAT[guc];
  const ESIK = 60; // bundan büyük farklar desen/dikiş sayılır, korunur

  for (let i = 0; i < n; i++) {
    if (w[i] < 0.05) continue;
    const kirisik = ince[i] - genis[i];
    const koru = 1 / (1 + (kirisik / ESIK) ** 4);
    const fark = -k * kirisik * koru * w[i];
    for (let c2 = 0; c2 < 3; c2++) d[i * 4 + c2] = Math.max(0, Math.min(255, d[i * 4 + c2] + fark));
  }
  ctx.putImageData(veri, 0, 0);
  return c.toDataURL('image/png');
}
