// Dolabın yedeğini alma ve hatırlatma. Kayıt yalnızca cihazda: simge silinirse ya da telefon değişirse
// dolabı ancak dışa aktarılan dosya geri getirir.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { dosyaAdi, paketYaz } from './aktarim';
import { bakimVerisi } from './bakimDurum';
import { dosyaYazici } from './dosya';
import { useGardirop } from './gardirop';
import { useKombinler } from './kombinler';
import { useOrnekler } from './ornekler';

const ANAHTAR = 'dolapx.sonYedek';
const GUN = 86_400_000;

export interface YedekKaydi {
  tarih?: string; // son dışa aktarma, ISO
  parca?: number; // o yedekteki parça sayısı
  ertelenen?: string; // bu güne kadar hatırlatma, ISO
}

/** Hatırlatma gerekli mi? Hiç yedek yoksa, son yedek 30 günü geçtiyse ya da o günden beri dolap 10 parça büyüdüyse. */
export function yedekGerekli(k: YedekKaydi, parca: number, simdi: number): boolean {
  if (parca < 10) return false;
  if (k.ertelenen && Date.parse(k.ertelenen) > simdi) return false;
  if (!k.tarih) return true;
  return simdi - Date.parse(k.tarih) > 30 * GUN || parca - (k.parca ?? 0) >= 10;
}

let kayit: YedekKaydi | null = null;
let yuklendi = false;
const dinleyenler = new Set<() => void>();
const bildir = () => dinleyenler.forEach((f) => f());

function abone(f: () => void) {
  dinleyenler.add(f);
  if (!yuklendi) {
    yuklendi = true;
    AsyncStorage.getItem(ANAHTAR)
      .then((v) => (v ? (JSON.parse(v) as YedekKaydi) : {}))
      .catch(() => ({}))
      .then((v) => {
        kayit ??= v ?? {};
        bildir();
      });
  }
  return () => {
    dinleyenler.delete(f);
  };
}

function yaz(yeni: YedekKaydi) {
  kayit = yeni;
  bildir();
  AsyncStorage.setItem(ANAHTAR, JSON.stringify(yeni)).catch(() => {});
}

export const yedegiErtele = () => yaz({ ...kayit, ertelenen: new Date(Date.now() + 7 * GUN).toISOString() });

/** Boş dolap yedekten kuruldu: o dosya hâlâ geçerli yedek, hatırlatma hemen çıkmasın. */
export const yedektenGeldi = (tarih: string, parca: number) => yaz({ tarih, parca });

/** null: henüz okunmadı */
export const useYedekKaydi = () => useSyncExternalStore(abone, () => kayit, () => null);

export type YedekSonucu = { durum: 'tamam' | 'hata' | 'bos'; eksik: number };

export function useYedekAl() {
  const { parcalar } = useGardirop();
  const { kombinler } = useKombinler();
  const { ornekler } = useOrnekler();
  const [hazirlaniyor, setHazirlaniyor] = useState(false);
  const al = useCallback(async (): Promise<YedekSonucu> => {
    if (!parcalar.length) return { durum: 'bos', eksik: 0 };
    setHazirlaniyor(true);
    try {
      const dosya = dosyaYazici();
      const { tarih, parca, eksik } = await paketYaz(parcalar, kombinler, ornekler, await bakimVerisi(), dosya.yaz);
      await dosya.kaydet(dosyaAdi());
      // Eksik yedek "alındı" sayılmaz: hatırlatma sürer
      if (!eksik) yaz({ tarih, parca });
      return { durum: 'tamam', eksik };
    } catch {
      return { durum: 'hata', eksik: 0 };
    } finally {
      setHazirlaniyor(false);
    }
  }, [parcalar, kombinler, ornekler]);
  return { al, hazirlaniyor };
}

/** Gardıropta hatırlatma gösterilsin mi? (saat yalnız açılışta okunur) */
export function useYedekGerekli(): boolean {
  const { parcalar, hazir } = useGardirop();
  const k = useYedekKaydi();
  const [simdi, setSimdi] = useState(0);
  useEffect(() => {
    const s = setTimeout(() => setSimdi(Date.now()), 0);
    return () => clearTimeout(s);
  }, [k]);
  return hazir && !!k && simdi > 0 && yedekGerekli(k, parcalar.length, simdi);
}
