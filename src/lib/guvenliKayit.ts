// Dolap, kombin, örnek ve profil kayıtlarını korur:
// - Kayıt okunmadan üstüne yazılamaz; okunamayan dolap boş sanılıp ezilmez.
// - Sağlam okunan her kaydın bir kopyası "<anahtar>.yedek" olarak durur; asıl kayıt yoksa ya da bozuksa o kullanılır.
import AsyncStorage from '@react-native-async-storage/async-storage';

const acik = new Set<string>(); // yazılabilir anahtarlar

/** Kayıt okundu mu? Okunmadıysa değişiklik yapılmamalı. */
export const yazilabilir = (anahtar: string) => acik.has(anahtar);

const cozumle = <T>(v: string | null, gecerli: (x: unknown) => boolean): T | null => {
  if (!v) return null;
  try {
    const x: unknown = JSON.parse(v);
    return gecerli(x) ? (x as T) : null;
  } catch {
    return null;
  }
};

async function getir(anahtar: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(anahtar);
  } catch {
    await new Promise((coz) => setTimeout(coz, 400));
    return AsyncStorage.getItem(anahtar);
  }
}

/** Kaydı okur; hiç yoksa null döner. Depo okunamıyorsa hata verir ve kayıt yazmaya kapalı kalır. */
export async function guvenliOku<T>(anahtar: string, gecerli: (x: unknown) => boolean): Promise<T | null> {
  const ham = await getir(anahtar);
  const asil = cozumle<T>(ham, gecerli);
  if (asil) {
    const dolu = !Array.isArray(asil) || asil.length > 0;
    if (dolu) await AsyncStorage.setItem(`${anahtar}.yedek`, ham!).catch(() => {});
    return asil;
  }
  const yedekHam = await getir(`${anahtar}.yedek`);
  const yedek = cozumle<T>(yedekHam, gecerli);
  // Bozuk kayıt atılmaz, kenara konur. Konamıyorsa hata verilir ki üstüne yazılmasın.
  if (ham) await AsyncStorage.setItem(`${anahtar}.bozuk`, ham);
  if (yedek) await AsyncStorage.setItem(anahtar, yedekHam!).catch(() => {});
  return yedek;
}

/** Okunan kayıt ekrana verilirken çağrılır; bundan sonra yazılabilir. */
export const yazmayaAc = (anahtar: string) => {
  acik.add(anahtar);
};

export async function guvenliYaz(anahtar: string, veri: unknown): Promise<void> {
  if (!acik.has(anahtar)) throw new Error('kayit-okunmadi');
  await AsyncStorage.setItem(anahtar, JSON.stringify(veri));
}

export const nesneMi = (x: unknown) => !!x && typeof x === 'object' && !Array.isArray(x);
