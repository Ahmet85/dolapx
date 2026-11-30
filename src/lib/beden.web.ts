// Vücut noktaları (web): MediaPipe Pose Landmarker (Google, Apache 2.0) tarayıcıda çalışır, fotoğraf cihazdan çıkmaz.
// İlk kullanımda ≈24 MB (çalışma dosyası + model) iner. Telefon uygulaması için bkz. beden.ts.
import { TABAN } from './onnx.web';

export const bedenDestekleniyor = true;

/** Normalleştirilmiş nokta: x, y fotoğrafın eni/boyuna göre 0–1; g = görünürlük 0–1. */
export interface Nokta {
  x: number;
  y: number;
  g: number;
}

// Metro paketleyicisi dışından modül yüklemek için (public/ içindeki .mjs)
const disariYukle = new Function('u', 'return import(u)') as (u: string) => Promise<any>;

let bulucuSozu: Promise<any> | null = null;
function bulucu(): Promise<any> {
  if (!bulucuSozu) {
    bulucuSozu = (async () => {
      const kok = `${location.origin}${TABAN}`;
      const v = await disariYukle(`${kok}mediapipe/vision_bundle.mjs`);
      const dosyalar = await v.FilesetResolver.forVisionTasks(`${kok}mediapipe`);
      return await v.PoseLandmarker.createFromOptions(dosyalar, {
        baseOptions: { modelAssetPath: `${kok}model/pose_landmarker_full.task`, delegate: 'CPU' },
        runningMode: 'IMAGE',
        numPoses: 1,
      });
    })();
    bulucuSozu.catch(() => {
      bulucuSozu = null;
    });
  }
  return bulucuSozu;
}

export function bedenHazirla() {
  bulucu().catch(() => {});
}

async function resim(uri: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = uri;
  await img.decode();
  return img;
}

/** Fotoğraftaki kişinin 33 vücut noktası; kişi bulunamazsa null. */
export async function noktalariBul(uri: string): Promise<{ noktalar: Nokta[]; en: number; boy: number } | null> {
  const [b, img] = await Promise.all([bulucu(), resim(uri)]);
  const sonuc = b.detect(img);
  const ham = sonuc?.landmarks?.[0] as { x: number; y: number; visibility?: number }[] | undefined;
  if (!ham?.length) return null;
  return {
    noktalar: ham.map((n) => ({ x: n.x, y: n.y, g: n.visibility ?? 1 })),
    en: img.naturalWidth,
    boy: img.naturalHeight,
  };
}

const kirpilmislar = new Map<string, Promise<{ uri: string; oran: number }>>();

/**
 * Saydam kenarları kırpar (ChatGPT görsellerinde ürünün etrafında boşluk olabiliyor).
 * oran: en / boy. Saydam olmayan fotoğraf olduğu gibi döner.
 */
export function kirp(uri: string): Promise<{ uri: string; oran: number }> {
  let s = kirpilmislar.get(uri);
  if (!s) {
    s = (async () => {
      const img = await resim(uri);
      const K = Math.min(1, 600 / Math.max(img.naturalWidth, img.naturalHeight));
      const g = Math.max(1, Math.round(img.naturalWidth * K));
      const y = Math.max(1, Math.round(img.naturalHeight * K));
      const t = document.createElement('canvas');
      t.width = g;
      t.height = y;
      const ctx = t.getContext('2d', { willReadFrequently: true })!;
      ctx.drawImage(img, 0, 0, g, y);
      const d = ctx.getImageData(0, 0, g, y).data;
      let x0 = g, y0 = y, x1 = -1, y1 = -1;
      for (let j = 0; j < y; j++)
        for (let i = 0; i < g; i++)
          if (d[(j * g + i) * 4 + 3] > 24) {
            if (i < x0) x0 = i;
            if (i > x1) x1 = i;
            if (j < y0) y0 = j;
            if (j > y1) y1 = j;
          }
      const tam = { uri, oran: img.naturalWidth / img.naturalHeight };
      if (x1 < 0) return tam;
      const ke = x1 - x0 + 1;
      const kb = y1 - y0 + 1;
      if (ke > g * 0.97 && kb > y * 0.97) return tam; // kırpılacak kenar yok
      const sx = x0 / K, sy = y0 / K, se = ke / K, sb = kb / K;
      const c = document.createElement('canvas');
      c.width = Math.round(se);
      c.height = Math.round(sb);
      c.getContext('2d')!.drawImage(img, sx, sy, se, sb, 0, 0, c.width, c.height);
      const blob = await new Promise<Blob | null>((coz) => c.toBlob(coz, 'image/png'));
      return blob ? { uri: URL.createObjectURL(blob), oran: se / sb } : tam;
    })();
    kirpilmislar.set(uri, s);
  }
  return s;
}
