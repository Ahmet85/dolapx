// Tarayıcıda ONNX Runtime Web (MIT) yükleyicisi: arka plan silme ve etiketleme modelleri ortak kullanır.

declare global {
  interface Window {
    ort?: any;
  }
}

// Yayında public/ dosyaları /dolapx/ altında; geliştirme sunucusu ise onları kökten verir.
export const TABAN = __DEV__ ? '/' : `${process.env.EXPO_BASE_URL ?? ''}/`;

let ortSozu: Promise<any> | null = null;

function betikYukle(src: string): Promise<void> {
  return new Promise((coz, red) => {
    const b = document.createElement('script');
    b.src = src;
    b.onload = () => coz();
    b.onerror = () => red(new Error('ONNX Runtime yüklenemedi'));
    document.head.appendChild(b);
  });
}

export function ortYukle(): Promise<any> {
  if (!ortSozu) {
    ortSozu = (async () => {
      if (!window.ort) await betikYukle(`${TABAN}ort/ort.wasm.min.js`);
      const ort = window.ort;
      ort.env.wasm.wasmPaths = `${TABAN}ort/`;
      ort.env.wasm.numThreads = 1; // GitHub Pages çoklu iş parçacığı başlıklarını vermiyor
      return ort;
    })();
    ortSozu.catch(() => {
      ortSozu = null;
    });
  }
  return ortSozu;
}

/**
 * Büyük model dosyasını indirir; tarayıcının kalıcı önbelleğinde (Cache Storage) saklar ki bir daha inmesin.
 * ilerleme: 0–1 arası (sunucu boyut bildirmezse çağrılmaz).
 */
export async function modelIndir(yol: string, ilerleme?: (oran: number) => void): Promise<Uint8Array> {
  const adres = `${TABAN}${yol}`;
  let depo: Cache | null = null;
  try {
    depo = await caches.open('dolapx-modeller');
    const kayitli = await depo.match(adres);
    if (kayitli) return new Uint8Array(await kayitli.arrayBuffer());
  } catch {
    depo = null; // önbellek yoksa (gizli sekme vb.) her seferinde indir
  }
  const yanit = await fetch(adres);
  if (!yanit.ok || !yanit.body) throw new Error('Model indirilemedi');
  const toplam = Number(yanit.headers.get('content-length')) || 0;
  const okuyucu = yanit.body.getReader();
  const parcalar: Uint8Array[] = [];
  let gelen = 0;
  for (;;) {
    const { done, value } = await okuyucu.read();
    if (done) break;
    parcalar.push(value);
    gelen += value.length;
    if (toplam && ilerleme) ilerleme(Math.min(1, gelen / toplam));
  }
  const bayt = new Uint8Array(gelen);
  let i = 0;
  for (const p of parcalar) {
    bayt.set(p, i);
    i += p.length;
  }
  if (depo) depo.put(adres, new Response(bayt)).catch(() => {});
  return bayt;
}
