// İhtiyaç önerilerinin ekranlar arası durumu: hesap dolap değişmedikçe bir kez yapılır, geçilen öneriler cihazda saklanır.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { useGardirop } from './gardirop';
import { ihtiyaclariBul, type Ihtiyac } from './ihtiyac';
import { useProfil } from './profil';

const ANAHTAR = 'dolapx.ihtiyac';
let gecilen: string[] | null = null;
const dinleyenler = new Set<() => void>();
const oku = (): Promise<string[]> =>
  AsyncStorage.getItem(ANAHTAR)
    .then((v) => (v ? (JSON.parse(v) as string[]) : []))
    .catch(() => []);
const duyur = () => dinleyenler.forEach((f) => f());
const abone = (f: () => void) => {
  dinleyenler.add(f);
  if (gecilen === null && dinleyenler.size === 1)
    oku().then((v) => {
      gecilen ??= v;
      duyur();
    });
  return () => {
    dinleyenler.delete(f);
  };
};
function yaz(yeni: string[]) {
  gecilen = yeni;
  duyur();
  AsyncStorage.setItem(ANAHTAR, JSON.stringify(yeni)).catch(() => {});
}

export const ihtiyacGecilenEkle = async (idler: string[]) => yaz([...new Set([...(gecilen ?? (await oku())), ...idler])]);

let sonHesap: { anahtar: string; liste: Ihtiyac[] } | null = null;

export function useIhtiyac() {
  const { parcalar, hazir } = useGardirop();
  const { cinsiyet, tarzlar, tesettur, hazir: profilHazir } = useProfil();
  const gec = useSyncExternalStore(abone, () => gecilen, () => null);
  // Giyilme sayısı değil, yalnız etiketler sonucu değiştirir
  const anahtar = [cinsiyet, tesettur, tarzlar.join(), ...parcalar.map((p) => [p.id, p.altKategori, p.renk, p.ikinciRenk, p.kumas, p.desen, p.resmiyet, p.sicaklik, p.mevsimler.join('')].join(':'))].join('|');
  const [hesap, setHesap] = useState(sonHesap);

  useEffect(() => {
    if (!hazir || !profilHazir || sonHesap?.anahtar === anahtar) return;
    let iptal = false;
    ihtiyaclariBul(parcalar, { cinsiyet, tarzlar, tesettur }, undefined, () => iptal).then((liste) => {
      if (iptal) return;
      sonHesap = { anahtar, liste };
      setHesap(sonHesap);
    });
    return () => {
      iptal = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- anahtar, hesabın bütün girdilerini kapsar
  }, [anahtar, hazir, profilHazir]);

  const guncel = hesap?.anahtar === anahtar ? hesap : sonHesap?.anahtar === anahtar ? sonHesap : null;
  return {
    hazir: !!guncel && gec !== null,
    liste: guncel && gec ? guncel.liste.filter((x) => !gec.includes(x.id)) : [],
    gecilenSayisi: guncel && gec ? guncel.liste.filter((x) => gec.includes(x.id)).length : 0,
    gec: (id: string) => yaz([...(gecilen ?? []), id]),
    geriGetir: () => yaz([]),
  };
}
