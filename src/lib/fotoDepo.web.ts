// Web sürümünün fotoğraf deposu: IndexedDB (tarayıcının büyük deposu; localStorage'ın ≈5 MB sınırı yok).
// Parçada saklanan değer bir "ref"tir: "idb:<anahtar>". Ekranda gösterilecek adres fotoAdresi(ref) ile alınır.

const DB_ADI = 'dolapx';
const DEPO = 'fotolar';
const ONEK = 'idb:';
const EN_BUYUK = 1200; // orijinal fotoğrafın uzun kenarı

const adresler = new Map<string, string>(); // ref → blob: adresi

let dbSozu: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  if (!dbSozu) {
    dbSozu = new Promise((coz, red) => {
      const istek = indexedDB.open(DB_ADI, 1);
      istek.onupgradeneeded = () => istek.result.createObjectStore(DEPO);
      istek.onsuccess = () => {
        istek.result.onclose = () => (dbSozu = null);
        coz(istek.result);
      };
      istek.onerror = () => {
        dbSozu = null;
        red(istek.error);
      };
    });
  }
  return dbSozu;
}

async function tekIslem<T>(kip: IDBTransactionMode, yap: (d: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db();
  return new Promise((coz, red) => {
    const istek = yap(d.transaction(DEPO, kip).objectStore(DEPO));
    istek.onsuccess = () => coz(istek.result);
    istek.onerror = () => red(istek.error);
  });
}

// iPhone arka plandan dönünce depo bağlantısı kopabiliyor: bir kez yeniden bağlanıp dener.
async function islem<T>(kip: IDBTransactionMode, yap: (d: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  try {
    return await tekIslem(kip, yap);
  } catch {
    dbSozu = null;
    return tekIslem(kip, yap);
  }
}

async function resmeCevir(uri: string): Promise<HTMLImageElement> {
  const img = new window.Image();
  img.src = uri;
  await img.decode();
  return img;
}

// Orijinal fotoğraf: uzun kenarı 1200 px'e küçültülmüş JPEG.
async function kucult(uri: string): Promise<Blob> {
  const img = await resmeCevir(uri);
  const oran = Math.min(1, EN_BUYUK / Math.max(img.naturalWidth, img.naturalHeight));
  const tuval = document.createElement('canvas');
  tuval.width = Math.round(img.naturalWidth * oran);
  tuval.height = Math.round(img.naturalHeight * oran);
  const ctx = tuval.getContext('2d')!;
  ctx.fillStyle = '#1A1816';
  ctx.fillRect(0, 0, tuval.width, tuval.height);
  ctx.drawImage(img, 0, 0, tuval.width, tuval.height);
  return await new Promise((coz, red) => tuval.toBlob((b) => (b ? coz(b) : red(new Error('JPEG'))), 'image/jpeg', 0.85));
}

/**
 * Fotoğrafı depoya yazar ve ref döner.
 * tur 'orijinal': küçültülüp JPEG yapılır. tur 'kesik': arka planı silinmiş saydam PNG, olduğu gibi saklanır.
 */
export async function fotoyuSakla(kaynakUri: string, anahtar: string, tur: 'orijinal' | 'kesik'): Promise<string> {
  const blob = tur === 'kesik' ? await (await fetch(kaynakUri)).blob() : await kucult(kaynakUri);
  await islem('readwrite', (d) => d.put(blob, anahtar));
  const ref = ONEK + anahtar;
  const eski = adresler.get(ref);
  if (eski) URL.revokeObjectURL(eski);
  adresler.set(ref, URL.createObjectURL(blob));
  return ref;
}

export function fotoyuSil(ref: string | undefined) {
  if (!ref?.startsWith(ONEK)) return;
  const anahtar = ref.slice(ONEK.length);
  islem('readwrite', (d) => d.delete(anahtar)).catch(() => {});
  const adres = adresler.get(ref);
  if (adres) URL.revokeObjectURL(adres);
  adresler.delete(ref);
}

/** Uygulama açılırken parçaların fotoğraflarını depodan okuyup gösterilebilir hale getirir. */
export async function fotolariYukle(refler: string[]): Promise<void> {
  await Promise.all(
    refler
      .filter((r) => r.startsWith(ONEK) && !adresler.has(r))
      .map(async (r) => {
        // Tek fotoğrafın okunamaması ötekileri durdurmasın
        const blob = await islem<Blob | undefined>('readonly', (d) => d.get(r.slice(ONEK.length))).catch(() => undefined);
        if (blob) adresler.set(r, URL.createObjectURL(blob));
      }),
  );
}

/** Eski sürümden kalan (localStorage içindeki data: adresli) fotoğraf depoya taşınmalı mı? */
export function tasinmaliMi(ref: string): boolean {
  return ref.startsWith('data:');
}

export function fotoAdresi(ref: string | undefined): string {
  if (!ref) return '';
  if (ref.startsWith(ONEK)) return adresler.get(ref) ?? '';
  return ref;
}

/** Fotoğrafı dışa aktarmak için data: adresi olarak okur. */
export async function fotoVerisi(ref: string | undefined): Promise<string | undefined> {
  if (!ref) return undefined;
  let blob: Blob | undefined;
  if (ref.startsWith(ONEK)) blob = await islem<Blob | undefined>('readonly', (d) => d.get(ref.slice(ONEK.length)));
  else if (ref.startsWith('data:')) return ref;
  if (!blob) return undefined;
  const okunan = blob;
  return await new Promise((coz, red) => {
    const okuyucu = new FileReader();
    okuyucu.onload = () => coz(okuyucu.result as string);
    okuyucu.onerror = () => red(okuyucu.error);
    okuyucu.readAsDataURL(okunan);
  });
}
