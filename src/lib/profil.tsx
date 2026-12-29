// Profil (şimdilik cihazda). Supabase gelince `profiles` tablosuna taşınacak.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { guvenliOku, guvenliYaz, nesneMi, yazmayaAc } from './guvenliKayit';
import type { Cinsiyet } from './kategoriler';
import { olculeriOku, type Olculer } from './olcu';

const ANAHTAR = 'dolapx.profil';

export type TarzTercihi = 'klasik' | 'minimal' | 'sportif' | 'bohem' | 'sokak' | 'sik';
export const TARZLAR: TarzTercihi[] = ['klasik', 'minimal', 'sportif', 'bohem', 'sokak', 'sik'];

export interface Sehir {
  ad: string;
  bolge?: string; // il / ülke, aynı adlı yerleri ayırmak için
  enlem: number;
  boylam: number;
}

export interface Profil {
  cinsiyet: Cinsiyet | null;
  tarzlar: TarzTercihi[];
  sehir: Sehir | null;
  tesettur: boolean; // tesettür modu: uzun/bol parçalar, kombinlere başörtüsü
  magazalar: string[]; // favori mağaza ve markalar, seçiliş sırasıyla (lib/magazalar)
  olculer: Olculer; // vücut ölçüleri ve bilinen bedenler (lib/olcu)
  kurulumBitti: boolean; // ilk açılış akışı tamamlandı mı
}

const BOS: Profil = { cinsiyet: null, tarzlar: [], sehir: null, tesettur: false, magazalar: [], olculer: {}, kurulumBitti: false };

interface ProfilBaglami extends Profil {
  hazir: boolean;
  guncelle: (degisiklik: Partial<Profil>) => void;
  cinsiyetSec: (c: Cinsiyet | null) => void;
}

const Baglam = createContext<ProfilBaglami | null>(null);

export function ProfilSaglayici({ children }: { children: ReactNode }) {
  const [profil, setProfil] = useState<Profil>(BOS);
  const [hazir, setHazir] = useState(false);

  useEffect(() => {
    guvenliOku<Partial<Profil>>(ANAHTAR, nesneMi)
      .then((v) => {
        yazmayaAc(ANAHTAR);
        if (v) setProfil({ ...BOS, ...v, olculer: olculeriOku(v.olculer) });
      })
      .catch(() => {})
      .finally(() => setHazir(true));
  }, []);

  const deger = useMemo<ProfilBaglami>(() => {
    const guncelle = (degisiklik: Partial<Profil>) =>
      setProfil((eski) => {
        const yeni = { ...eski, ...degisiklik };
        guvenliYaz(ANAHTAR, yeni).catch(() => {});
        return yeni;
      });
    return { ...profil, hazir, guncelle, cinsiyetSec: (cinsiyet) => guncelle({ cinsiyet }) };
  }, [profil, hazir]);

  return <Baglam.Provider value={deger}>{children}</Baglam.Provider>;
}

export function useProfil(): ProfilBaglami {
  const b = useContext(Baglam);
  if (!b) throw new Error('useProfil, ProfilSaglayici içinde kullanılmalı');
  return b;
}
