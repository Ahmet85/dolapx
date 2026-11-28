// Profil (şimdilik cihazda). Supabase gelince `profiles` tablosuna taşınacak.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Cinsiyet } from './kategoriler';

const ANAHTAR = 'dolapx.profil';

interface Profil {
  cinsiyet: Cinsiyet | null;
}

interface ProfilBaglami extends Profil {
  cinsiyetSec: (c: Cinsiyet | null) => void;
}

const Baglam = createContext<ProfilBaglami | null>(null);

export function ProfilSaglayici({ children }: { children: ReactNode }) {
  const [profil, setProfil] = useState<Profil>({ cinsiyet: null });

  useEffect(() => {
    AsyncStorage.getItem(ANAHTAR).then((v) => {
      if (v) setProfil({ cinsiyet: null, ...JSON.parse(v) });
    });
  }, []);

  const deger = useMemo<ProfilBaglami>(
    () => ({
      ...profil,
      cinsiyetSec: (cinsiyet) => {
        const yeni = { ...profil, cinsiyet };
        setProfil(yeni);
        AsyncStorage.setItem(ANAHTAR, JSON.stringify(yeni));
      },
    }),
    [profil],
  );

  return <Baglam.Provider value={deger}>{children}</Baglam.Provider>;
}

export function useProfil(): ProfilBaglami {
  const b = useContext(Baglam);
  if (!b) throw new Error('useProfil, ProfilSaglayici içinde kullanılmalı');
  return b;
}
