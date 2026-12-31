// Haftalık kampanya listesi: GitHub'daki dosyadan okunur, cihazda saklanır. İstekte kullanıcıya ait hiçbir bilgi gitmez.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { listeOku, type IndirimListesi } from './indirim';

const ADRES = 'https://raw.githubusercontent.com/Ahmet85/dolapx/main/veri/indirimler.json';
const ONBELLEK = 'dolapx.indirimler';
const ARA_MS = 60 * 60 * 1000;

let liste: IndirimListesi | null = null;
let sonBakis = 0;
let suren: Promise<void> | null = null;
const dinleyenler = new Set<() => void>();
const koy = (l: IndirimListesi | null) => {
  // Eski kopya yenisini ezmesin
  if (!l || (liste && l.guncel < liste.guncel)) return;
  liste = l;
  dinleyenler.forEach((f) => f());
};

function tazele(): Promise<void> {
  if (Date.now() - sonBakis < ARA_MS) return Promise.resolve();
  suren ??= (async () => {
    if (!liste) {
      try {
        koy(listeOku(JSON.parse((await AsyncStorage.getItem(ONBELLEK)) ?? 'null')));
      } catch {}
    }
    try {
      const r = await fetch(ADRES);
      const l = r.ok ? listeOku(await r.json()) : null;
      if (l) {
        sonBakis = Date.now();
        koy(l);
        AsyncStorage.setItem(ONBELLEK, JSON.stringify(l)).catch(() => {});
      }
    } catch {
      // bağlantı yok: saklanan liste kalır
    }
  })().finally(() => {
    suren = null;
  });
  return suren;
}

/** liste null ve bakildi true ise liste alınamadı. */
export function useIndirimler(): { liste: IndirimListesi | null; bakildi: boolean } {
  const [bakildi, setBakildi] = useState(false);
  useEffect(() => {
    let iptal = false;
    tazele().then(() => !iptal && setBakildi(true));
    return () => {
      iptal = true;
    };
  }, []);
  const l = useSyncExternalStore((f) => {
    dinleyenler.add(f);
    return () => {
      dinleyenler.delete(f);
    };
  }, () => liste, () => null);
  return { liste: l, bakildi };
}
