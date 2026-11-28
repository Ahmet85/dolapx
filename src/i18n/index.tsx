// Dil altyapısı: telefon diline göre açılır, Profil'den değiştirilir ve hatırlanır.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { en, tr, type Metinler } from './metinler';

export type Dil = 'tr' | 'en';
const ANAHTAR = 'dolapx.dil';

function telefonDili(): Dil {
  const kod = getLocales()[0]?.languageCode ?? 'tr';
  return kod === 'tr' ? 'tr' : 'en';
}

interface DilBaglami {
  dil: Dil;
  t: Metinler;
  dilDegistir: (d: Dil) => void;
  buyuk: (metin: string) => string;
}

const Baglam = createContext<DilBaglami | null>(null);

// Türkçede i → İ, ı → I dönüşümü doğru yapılmalı (KIŞ · RESMİ).
export function buyukHarf(metin: string, dil: Dil): string {
  if (dil === 'tr') return metin.replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase();
  return metin.toUpperCase();
}

export function DilSaglayici({ children }: { children: ReactNode }) {
  const [dil, setDil] = useState<Dil>(telefonDili);

  useEffect(() => {
    AsyncStorage.getItem(ANAHTAR).then((d) => {
      if (d === 'tr' || d === 'en') setDil(d);
    });
  }, []);

  const deger = useMemo<DilBaglami>(
    () => ({
      dil,
      t: dil === 'tr' ? tr : en,
      dilDegistir: (d) => {
        setDil(d);
        AsyncStorage.setItem(ANAHTAR, d);
      },
      buyuk: (m) => buyukHarf(m, dil),
    }),
    [dil],
  );

  return <Baglam.Provider value={deger}>{children}</Baglam.Provider>;
}

export function useDil(): DilBaglami {
  const b = useContext(Baglam);
  if (!b) throw new Error('useDil, DilSaglayici içinde kullanılmalı');
  return b;
}
