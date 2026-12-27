// Fotoğraftan baskın renk tahmini (web): arka planı silinmiş fotoğrafın görünen piksellerini
// en yakın palet rengine sayar. Fotoğraf cihazdan çıkmaz.
import { RENKLER } from './etiketler';

const PALET = RENKLER.filter((r) => r.id !== 'altin' && r.id !== 'gumus').map((r) => ({
  id: r.id,
  rgb: [1, 3, 5].map((i) => parseInt(r.hex.slice(i, i + 2), 16)),
}));

/** Piksele en yakın palet rengi. */
export function enYakinRenk(r: number, g: number, b: number): string {
  let enIyi = PALET[0].id;
  let enAz = Infinity;
  for (const p of PALET) {
    // İnsan gözüne yakın ağırlıklı uzaklık
    const dr = r - p.rgb[0], dg = g - p.rgb[1], db = b - p.rgb[2];
    const rOrt = (r + p.rgb[0]) / 2;
    const u = (2 + rOrt / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rOrt) / 256) * db * db;
    if (u < enAz) {
      enAz = u;
      enIyi = p.id;
    }
  }
  return enIyi;
}

function resimYukle(uri: string): Promise<HTMLImageElement> {
  return new Promise((coz, red) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => coz(img);
    img.onerror = () => red(new Error('resim yüklenemedi'));
    img.src = uri;
  });
}

/** Görünen (saydam olmayan) piksellerin palet renklerine dağılımı (0–1). Neredeyse boşsa null. */
export async function renkPaylari(uri: string): Promise<Record<string, number> | null> {
  const img = await resimYukle(uri);
  const K = 64;
  const c = document.createElement('canvas');
  c.width = K;
  c.height = K;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, K, K);
  const d = ctx.getImageData(0, 0, K, K).data;
  const sayac = new Map<string, number>();
  let toplam = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 200) continue; // saydam (silinmiş arka plan)
    const id = enYakinRenk(d[i], d[i + 1], d[i + 2]);
    sayac.set(id, (sayac.get(id) ?? 0) + 1);
    toplam++;
  }
  if (toplam < 50) return null; // neredeyse boş: güvenilmez
  return Object.fromEntries([...sayac.entries()].map(([id, n]) => [id, n / toplam]));
}

export async function renkTahmin(uri: string): Promise<{ ana?: string; ikinci?: string } | null> {
  const paylar = await renkPaylari(uri);
  if (!paylar) return null;
  const sirali = Object.entries(paylar).sort((a, b) => b[1] - a[1]);
  const ana = sirali[0][0];
  const ikinci = sirali[1] && sirali[1][1] >= 0.25 ? sirali[1][0] : undefined;
  return { ana, ikinci };
}
