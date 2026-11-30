// Aynı fotoğrafı bulma (web): fotoğrafın küçük renkli izi çıkarılır, izler karşılaştırılır.
// Boyut, JPEG sıkıştırması ve saydam zemin farkına dayanıklı; farklı ürünü (aynı renk ve biçimde olsa da) ayırır.
// Tamamen cihazda; model indirmez.

export const benzerlikDestekleniyor = true;

const K = 24; // iz K × K piksel, RGB
// Saydam yerler açık zemine konur: koyu kıyafet zeminden ayrılsın, biçim farkı izde görünsün
const ZEMIN = '#FFFFFF';

export type Iz = Uint8ClampedArray;

const onbellek = new Map<string, Promise<Iz | null>>();

/** Fotoğrafın izi; okunamazsa null. Aynı adres için bir kez hesaplanır. */
export function izCikar(uri: string): Promise<Iz | null> {
  if (!uri) return Promise.resolve(null);
  let s = onbellek.get(uri);
  if (!s) {
    s = (async () => {
      const img = new Image();
      img.src = uri;
      await img.decode();
      // Adım adım yarıya küçült: tek seferde küçültmek ince desende titreşim (aliasing) yapar
      let kaynak: CanvasImageSource = img;
      let g = img.naturalWidth;
      let y = img.naturalHeight;
      while (g > K * 4 || y > K * 4) {
        const ara = document.createElement('canvas');
        ara.width = Math.max(K, Math.round(g / 2));
        ara.height = Math.max(K, Math.round(y / 2));
        const ax = ara.getContext('2d')!;
        if (kaynak === img) {
          ax.fillStyle = ZEMIN;
          ax.fillRect(0, 0, ara.width, ara.height);
        }
        ax.drawImage(kaynak, 0, 0, ara.width, ara.height);
        kaynak = ara;
        g = ara.width;
        y = ara.height;
      }
      const c = document.createElement('canvas');
      c.width = K;
      c.height = K;
      const ctx = c.getContext('2d', { willReadFrequently: true })!;
      ctx.fillStyle = ZEMIN;
      ctx.fillRect(0, 0, K, K);
      ctx.drawImage(kaynak, 0, 0, K, K);
      const d = ctx.getImageData(0, 0, K, K).data;
      const iz = new Uint8ClampedArray(K * K * 3);
      for (let i = 0, j = 0; i < d.length; i += 4) {
        iz[j++] = d[i];
        iz[j++] = d[i + 1];
        iz[j++] = d[i + 2];
      }
      return iz;
    })().catch(() => null);
    onbellek.set(uri, s);
  }
  return s;
}

/** İki iz arasındaki ortalama renk farkı (0–255). Küçükse aynı fotoğraf. */
export function izFarki(a: Iz, b: Iz): number {
  let t = 0;
  for (let i = 0; i < a.length; i++) t += Math.abs(a[i] - b[i]);
  return t / a.length;
}

/** Bu farkın altı "aynı fotoğraf" sayılır. Ölçüm (52 gerçek fotoğraf): aynı fotoğrafın kaydedilmiş hali ≤ 7,5, birbirine en benzeyen iki farklı kazak 10,9. */
export const AYNI_ESIK = 8;
