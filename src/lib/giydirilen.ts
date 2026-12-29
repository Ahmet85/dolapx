// "Üzerimde gör"de hazırlanan görseller: aynı kombin yeniden açılınca hazır gelir, ikinci kez hak harcanmaz.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ListeOgesi } from './bakim';
import { fotolariYukle, fotoyuSakla, fotoyuSil } from './fotoDepo';
import type { Parca } from './gardirop';
import { ihtiyacAdi } from './ihtiyac';

const ANAHTAR = 'dolapx.giydirilen';

export interface Giydirilen {
  foto: string; // fotoDepo ref
  oran: number;
}
export type Giydirilenler = Record<string, Giydirilen>;

/** Alışveriş listesindeki kıyafet, dolap parçası gibi seçilebilsin diye (dolaba yazılmaz). */
export const listeKimligi = (id: string) => `liste-${id}`;
export const listeUrunu = (p: Pick<Parca, 'id'>) => p.id.startsWith('liste-');
export function listeParcasi(o: ListeOgesi, dil: 'tr' | 'en'): Parca | null {
  if (!o.parca) return null;
  return { ...o.parca, id: listeKimligi(o.id), foto: o.foto ?? '', ad: ihtiyacAdi(o.parca, dil), mevsimler: [], resmiyet: 3, sicaklik: 3, durum: 'dolapta', giyilmeSayisi: 0, eklenme: '' };
}

export const giydirAnahtari = (idler: string[]) => [...idler].sort().join('+');

export async function giydirilenleriOku(): Promise<Giydirilenler> {
  try {
    const v = JSON.parse((await AsyncStorage.getItem(ANAHTAR)) ?? '{}') as Giydirilenler | null;
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

/** Yeni görseli yazar (varsa eskisinin yerine), güncel listeyi döner. */
export async function giydirileniYaz(anahtar: string, gorsel: string, oran: number): Promise<Giydirilenler> {
  const foto = await fotoyuSakla(gorsel, `giydir-${Date.now().toString(36)}`, 'kesik');
  const v = await giydirilenleriOku();
  const eski = v[anahtar]?.foto;
  const yeni = { ...v, [anahtar]: { foto, oran } };
  await AsyncStorage.setItem(ANAHTAR, JSON.stringify(yeni));
  fotoyuSil(eski);
  return yeni;
}

/** Yedekten gelenler (fotoğraf data: ya da blob: adresi); aynı kombinin görseli varsa atlanır. */
export async function giydirilenleriEkle(gelen: Giydirilenler): Promise<void> {
  const v = await giydirilenleriOku();
  const damga = Date.now().toString(36);
  let i = 0;
  for (const [k, g] of Object.entries(gelen)) if (!v[k]) v[k] = { foto: await fotoyuSakla(g.foto, `giydir-${damga}-${i++}`, 'kesik'), oran: g.oran };
  if (i) await AsyncStorage.setItem(ANAHTAR, JSON.stringify(v));
}

export async function giydirileniSil(anahtar: string): Promise<Giydirilenler> {
  const { [anahtar]: giden, ...kalan } = await giydirilenleriOku();
  await AsyncStorage.setItem(ANAHTAR, JSON.stringify(kalan));
  fotoyuSil(giden?.foto);
  return kalan;
}

export const giydirileniYukle = (g: Giydirilen) => fotolariYukle([g.foto]);
