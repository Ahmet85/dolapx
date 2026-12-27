// Akış'a gidecek resim: kombinin kolajı ya da seçilen fotoğraf. İkisi de cihazda yeniden çizilip küçültülür;
// böylece fotoğrafın içindeki konum, tarih gibi çekim bilgileri sunucuya gitmez.
import type { AkisGorseli } from './akisGorsel';
import { fotoAdresi } from './fotoDepo';
import type { Parca } from './gardirop';
import { kolajYerlesimi } from './kolajYerlesim';
import type { KombinOgesi } from './tarz';

export const akisGorselDestekleniyor = true;
const EN_BUYUK = 650_000; // bayt; sunucunun sınırının altında

async function resim(uri: string): Promise<HTMLImageElement> {
  const img = new window.Image();
  img.src = uri;
  await img.decode();
  return img;
}

function tuval(en: number, boy: number) {
  const t = document.createElement('canvas');
  t.width = Math.round(en);
  t.height = Math.round(boy);
  const c = t.getContext('2d')!;
  c.imageSmoothingQuality = 'high';
  return { t, c };
}

function jpeg(t: HTMLCanvasElement): string {
  for (const kalite of [0.86, 0.75, 0.6, 0.45]) {
    const v = t.toDataURL('image/jpeg', kalite);
    if (v.length * 0.75 < EN_BUYUK) return v;
  }
  throw new Error('buyuk');
}

export async function kolajCiz(ogeler: KombinOgesi[], parfum?: Parca): Promise<AkisGorseli> {
  const [G, Y] = [1000, 1250];
  const { t, c } = tuval(G, Y);
  const isik = c.createRadialGradient(G / 2, Y * 0.46, 0, G / 2, Y * 0.46, Y * 0.62);
  isik.addColorStop(0, '#2E2925');
  isik.addColorStop(1, '#161412');
  c.fillStyle = isik;
  c.fillRect(0, 0, G, Y);
  c.shadowColor = 'rgba(0,0,0,0.5)';
  c.shadowBlur = 30;
  c.shadowOffsetY = 18;
  for (const { parca, kutu } of kolajYerlesimi(ogeler, parfum)) {
    const adres = fotoAdresi(parca.foto);
    const img = adres ? await resim(adres).catch(() => null) : null;
    if (!img) continue;
    const [x, y, g, h] = [(kutu[0] * G) / 100, (kutu[1] * Y) / 100, (kutu[2] * G) / 100, (kutu[3] * Y) / 100];
    const o = Math.min(g / img.naturalWidth, h / img.naturalHeight);
    const [w, b] = [img.naturalWidth * o, img.naturalHeight * o];
    c.drawImage(img, x + (g - w) / 2, y + (h - b) / 2, w, b);
  }
  return { gorsel: jpeg(t), oran: G / Y };
}

export async function fotoHazirla(uri: string): Promise<AkisGorseli> {
  const img = await resim(uri);
  const o = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
  // Çok uzun ya da çok geniş fotoğrafın ortası alınır
  const oran = Math.min(1.6, Math.max(0.5, img.naturalWidth / img.naturalHeight));
  const g = Math.min(img.naturalWidth, img.naturalHeight * oran);
  const h = Math.min(img.naturalHeight, img.naturalWidth / oran);
  const { t, c } = tuval(g * o, h * o);
  c.fillStyle = '#FBF9F5';
  c.fillRect(0, 0, t.width, t.height);
  c.drawImage(img, (img.naturalWidth - g) / 2, (img.naturalHeight - h) / 2, g, h, 0, 0, t.width, t.height);
  return { gorsel: jpeg(t), oran: t.width / t.height };
}
