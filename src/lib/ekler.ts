// Yedeğin dolap dışında kalan kısmı: profil, dil, boydan fotoğraf, beğeniler, stilist bağlantısı, valiz ve öbür küçük kayıtlar.
// Boş dolaba (yeni simge, yeni telefon) hepsi yazılır. Dolu dolapta hiçbir ayar değişmez; yalnız eksikler tamamlanır.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BEDEN_ANAHTARI, type BedenKaydi } from './bedenKaydi';
import { fotoVerisi, fotoyuSakla } from './fotoDepo';
import { giydirilenleriOku, giydirilenleriEkle, type Giydirilenler } from './giydirilen';
import { nesneMi } from './guvenliKayit';
import { ihtiyacGecilenEkle } from './ihtiyacDurum';
import { olculeriOku } from './olcu';
import { TARZLAR, type Profil } from './profil';
import { stilistAyariOku, stilistAyariYaz, type StilistAyari } from './stilist';
import { nedenleriOku, type BegenmemeNedenleri } from './zevk';

export interface Ekler {
  dil?: 'tr' | 'en';
  profil?: Partial<Profil>;
  begenilen?: string[];
  begenilmeyen?: string[];
  nedenler?: BegenmemeNedenleri;
  beden?: BedenKaydi; // foto: data: adresi
  giydirilen?: Giydirilenler; // foto: data: adresi
  stilist?: StilistAyari;
  ihtiyac?: string[];
  valiz?: object;
  elleSira?: object;
  gunun?: object;
  akis?: object; // grup üyeliği (cihaz anahtarı)
  akisKayitli?: object;
}

const metinler = (x: unknown): x is string[] => Array.isArray(x) && x.every((m) => typeof m === 'string');
const alan = (x: unknown, ad: string) => (x as Record<string, unknown>)[ad];
const fotoMu = (x: unknown): x is string => typeof x === 'string' && /^(data:image\/(png|jpeg|webp);base64,|blob:)/.test(x);
const oranMi = (x: unknown): x is number => typeof x === 'number' && x > 0.1 && x < 10;

// Olduğu gibi taşınan kayıtlar ve ekranın çökmemesi için gereken en az şekil
const DUZ = {
  valiz: (x: unknown) => nesneMi(x) && typeof alan(x, 'gun') === 'number' && typeof alan(x, 'hava') === 'string' && metinler(alan(x, 'etkinlikler')) && metinler(alan(x, 'toplanan')),
  elleSira: nesneMi,
  gunun: (x: unknown) => nesneMi(x) && typeof alan(x, 'gun') === 'string' && metinler(alan(x, 'ids')) && metinler(alan(x, 'gosterilen')),
  akis: (x: unknown) => nesneMi(x) && /^[0-9a-f]{64}$/.test(String(alan(x, 'anahtar'))) && nesneMi(alan(x, 'uye')),
  akisKayitli: (x: unknown) => Array.isArray(x) && x.every((g) => nesneMi(g) && typeof alan(g, 'id') === 'string'),
};
const DUZ_ADLAR = Object.keys(DUZ) as (keyof typeof DUZ)[];

const oku = async (ad: string): Promise<unknown> => {
  const v = await AsyncStorage.getItem(`dolapx.${ad}`);
  if (!v) return undefined;
  try {
    return JSON.parse(v);
  } catch {
    return undefined;
  }
};

/** eksik: kaydı olduğu halde boydan fotoğraf okunamadıysa 1 */
export async function ekleriTopla(): Promise<{ ekler: Ekler; eksik: number }> {
  const dil = await AsyncStorage.getItem('dolapx.dil');
  const kombin = await oku('kombinler');
  const ham: Record<string, unknown> = { dil, profil: await oku('profil'), ihtiyac: await oku('ihtiyac'), stilist: (await stilistAyariOku()) ?? undefined };
  if (nesneMi(kombin)) Object.assign(ham, { begenilen: alan(kombin, 'begenilen'), begenilmeyen: alan(kombin, 'begenilmeyen'), nedenler: alan(kombin, 'nedenler') });
  for (const ad of DUZ_ADLAR) ham[ad] = await oku(ad);

  let eksik = 0;
  const beden = await oku('beden');
  if (nesneMi(beden)) {
    const foto = await fotoVerisi((beden as BedenKaydi).foto).catch(() => undefined);
    if (foto) ham.beden = { ...(beden as BedenKaydi), foto };
    else eksik = 1;
  }
  const giydirilen: Giydirilenler = {};
  for (const [k, g] of Object.entries(await giydirilenleriOku())) {
    const foto = await fotoVerisi(g.foto).catch(() => undefined);
    if (foto) giydirilen[k] = { ...g, foto };
  }
  return { ekler: ekleriOku({ ...ham, giydirilen }), eksik };
}

/** Dosyadan gelen kaydı ayıklar; tanınmayan ya da bozuk alan atılır. */
export function ekleriOku(ham: unknown): Ekler {
  if (!nesneMi(ham)) return {};
  const h = ham as Record<string, unknown>;
  const e: Ekler = {};
  if (h.dil === 'tr' || h.dil === 'en') e.dil = h.dil;
  if (nesneMi(h.profil)) {
    const p = h.profil as Partial<Profil>;
    const s = p.sehir;
    e.profil = {
      cinsiyet: p.cinsiyet === 'kadin' || p.cinsiyet === 'erkek' ? p.cinsiyet : null,
      tarzlar: metinler(p.tarzlar) ? p.tarzlar.filter((x) => TARZLAR.includes(x)) : [],
      sehir: s && typeof s.ad === 'string' && typeof s.enlem === 'number' && typeof s.boylam === 'number' ? s : null,
      tesettur: p.tesettur === true,
      magazalar: metinler(p.magazalar) ? p.magazalar : [],
      olculer: olculeriOku(p.olculer),
    };
  }
  for (const ad of ['begenilen', 'begenilmeyen', 'ihtiyac'] as const) {
    const v = h[ad];
    if (metinler(v)) e[ad] = v;
  }
  if (nesneMi(h.nedenler)) e.nedenler = nedenleriOku(h.nedenler);
  const b = h.beden as BedenKaydi | undefined;
  if (nesneMi(b) && fotoMu(b!.foto) && oranMi(b!.oran) && Array.isArray(b!.noktalar) && b!.noktalar.every((n) => [n?.x, n?.y, n?.g].every((s) => typeof s === 'number'))) e.beden = b;
  if (nesneMi(h.giydirilen)) e.giydirilen = Object.fromEntries(Object.entries(h.giydirilen as Giydirilenler).filter(([, g]) => fotoMu(g?.foto) && oranMi(g?.oran)));
  const a = h.stilist as Partial<StilistAyari> | undefined;
  if (typeof a?.adres === 'string' && a.adres.startsWith('https://') && typeof a.kod === 'string') e.stilist = { adres: a.adres, kod: a.kod };
  for (const ad of DUZ_ADLAR) if (DUZ[ad](h[ad])) e[ad] = h[ad] as object;
  return e;
}

/** Profil, dil ve beğeniler ekranların kendi deposundan geçer; onları çağıran yazar. */
export async function ekleriYukle(e: Ekler, bosDolap: boolean): Promise<void> {
  if (e.beden && (bosDolap || !(await oku('beden')))) {
    const foto = await fotoyuSakla(e.beden.foto, 'beden', 'kesik');
    await AsyncStorage.setItem(BEDEN_ANAHTARI, JSON.stringify({ ...e.beden, foto }));
  }
  if (e.giydirilen) await giydirilenleriEkle(e.giydirilen);
  if (e.ihtiyac?.length) await ihtiyacGecilenEkle(e.ihtiyac);
  if (!bosDolap) return;
  if (e.stilist) await stilistAyariYaz(e.stilist);
  for (const ad of DUZ_ADLAR) if (e[ad]) await AsyncStorage.setItem(`dolapx.${ad}`, JSON.stringify(e[ad]));
}
