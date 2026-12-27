// Bakım ürünleri ve alışveriş listesinin cihazdaki kaydı; bütün ekranlar aynı kaydı görür.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { bakimBirlestir, bakimOku, BOS_BAKIM, type BakimVerisi } from './bakim';

const ANAHTAR = 'dolapx.bakim';
let veri: BakimVerisi | null = null;
let yukleme: Promise<BakimVerisi> | null = null;
const dinleyenler = new Set<() => void>();

function yukle(): Promise<BakimVerisi> {
  yukleme ??= AsyncStorage.getItem(ANAHTAR)
    .then((v) => bakimOku(v ? JSON.parse(v) : null))
    .catch(() => BOS_BAKIM)
    .then((v) => {
      veri ??= v;
      dinleyenler.forEach((f) => f());
      return veri;
    });
  return yukleme;
}
function abone(f: () => void) {
  dinleyenler.add(f);
  yukle();
  return () => {
    dinleyenler.delete(f);
  };
}

/** Kayıt okunmadan yapılan değişiklik eskisini ezmesin diye önce yüklenir. */
export async function bakimDegistir(f: (v: BakimVerisi) => BakimVerisi) {
  const eski = veri ?? (await yukle());
  veri = f(veri ?? eski);
  dinleyenler.forEach((d) => d());
  AsyncStorage.setItem(ANAHTAR, JSON.stringify(veri)).catch(() => {});
}
export const bakimVerisi = (): Promise<BakimVerisi> => (veri ? Promise.resolve(veri) : yukle());
export const bakimIceAktar = (gelen: BakimVerisi) => bakimDegistir((v) => bakimBirlestir(v, gelen));

export function useBakim(): BakimVerisi & { hazir: boolean } {
  const v = useSyncExternalStore(abone, () => veri, () => null);
  return { ...(v ?? BOS_BAKIM), hazir: v !== null };
}

export const yeniKimlik = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
