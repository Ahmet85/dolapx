// Boydan fotoğrafın cihazdaki kaydı: "Üzerimde gör" yazar, "Bana giydir" de okur.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Nokta } from './beden';
import { fotoAdresi, fotolariYukle } from './fotoDepo';

export const BEDEN_ANAHTARI = 'dolapx.beden';

export interface BedenKaydi {
  foto: string; // fotoDepo ref
  noktalar: Nokta[];
  oran: number; // en / boy
}

export async function bedenOku(): Promise<BedenKaydi | null> {
  try {
    const j = await AsyncStorage.getItem(BEDEN_ANAHTARI);
    const k = j ? (JSON.parse(j) as BedenKaydi) : null;
    if (k) await fotolariYukle([k.foto]);
    return k && fotoAdresi(k.foto) ? k : null;
  } catch {
    return null;
  }
}
