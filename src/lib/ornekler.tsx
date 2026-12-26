// Örnek hazır kombinler: stilist seçkisinden gelen kombinler, giyilmiş halde görselleriyle.
// Görseller kodda değil, yalnızca cihazda durur (içe aktarma dosyasıyla gelir).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { fotolariYukle, fotoyuSakla, fotoyuSil } from './fotoDepo';
import type { EtkinlikId } from './tarz';

export interface OrnekKombin {
  id: string;
  no: number;
  ad: string;
  /** Seçkinin adı, ör. "Kış 26/27". Aynı seçkidekiler birlikte listelenir. */
  seckin: string;
  etkinlik: EtkinlikId;
  /** Seçki içindeki bölüm adı, ör. "Hafta sonu". */
  bolum: string;
  parcaIdler: string[];
  aciklama?: string;
  trend?: string;
  /** Ana görsel (gerçekçi, giyilmiş hali) ve isteğe bağlı 2. seçenek. Ref ya da (pakette) data: adresi. */
  gorsel?: string;
  gorsel2?: string;
  /** Ana görsel giyilmiş hal değil, düz serim kolajı mı? */
  kolaj?: boolean;
  /** 2. görsel düz serim kolajı mı? (giyilmiş görseli gelen kombinlerde kolaj ikinci sıraya geçer) */
  ikinciKolaj?: boolean;
  /** Görselin en/boy oranı (genişlik / yükseklik). */
  oran?: number;
}

/** Dokundukça sırayla gelen görünümler: fotoğraf, (varsa) ikinci fotoğraf, parçaların yazdığı açıklama kartı. */
export type OrnekGorunumu = 'ana' | 'ikinci' | 'kart';
export function ornekGorunumleri(o: OrnekKombin): OrnekGorunumu[] {
  // Eski paketlerde 2. görsel kolaj resmiydi; onun yerini uygulamanın çizdiği kart aldı
  return [...(o.gorsel ? ['ana' as const] : []), ...(o.gorsel2 && !o.ikinciKolaj ? ['ikinci' as const] : []), 'kart'];
}

interface OrnekBaglami {
  ornekler: OrnekKombin[];
  hazir: boolean;
  /** Paketten gelen örnekleri ekler; aynı id'li olan yenisiyle değişir. Görseller cihaza yazılır. */
  iceAktar: (gelen: OrnekKombin[]) => Promise<number>;
}

const ANAHTAR = 'dolapx.ornekler';
const Baglam = createContext<OrnekBaglami | null>(null);

const gorselleri = (o: OrnekKombin) => [o.gorsel, o.gorsel2].filter((g): g is string => !!g);

export function OrnekSaglayici({ children }: { children: ReactNode }) {
  const [ornekler, setOrnekler] = useState<OrnekKombin[]>([]);
  const [hazir, setHazir] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(ANAHTAR)
      .then(async (v) => {
        if (!v) return;
        const liste: OrnekKombin[] = JSON.parse(v);
        await fotolariYukle(liste.flatMap(gorselleri)).catch(() => {});
        setOrnekler(liste);
      })
      .catch(() => {})
      .finally(() => setHazir(true));
  }, []);

  const deger = useMemo<OrnekBaglami>(
    () => ({
      ornekler,
      hazir,
      iceAktar: async (gelen) => {
        const yeni: OrnekKombin[] = [];
        for (const o of gelen) {
          const sakla = (g: string | undefined, ek: string) => (g ? fotoyuSakla(g, `ornek-${o.id}-${ek}`, 'kesik') : Promise.resolve(undefined));
          yeni.push({ ...o, gorsel: await sakla(o.gorsel, '1'), gorsel2: await sakla(o.gorsel2, '2') });
        }
        const idler = new Set(yeni.map((o) => o.id));
        const kalan = ornekler.filter((o) => !idler.has(o.id));
        // Değişen örneklerin eski görselleri silinir (aynı anahtarla yazılanlar zaten üzerine yazıldı).
        ornekler
          .filter((o) => idler.has(o.id))
          .flatMap(gorselleri)
          .filter((g) => !yeni.some((y) => y.gorsel === g || y.gorsel2 === g))
          .forEach(fotoyuSil);
        const liste = [...kalan, ...yeni];
        await AsyncStorage.setItem(ANAHTAR, JSON.stringify(liste));
        setOrnekler(liste);
        return yeni.length;
      },
    }),
    [ornekler, hazir],
  );

  return <Baglam.Provider value={deger}>{children}</Baglam.Provider>;
}

export function useOrnekler(): OrnekBaglami {
  const b = useContext(Baglam);
  if (!b) throw new Error('useOrnekler, OrnekSaglayici içinde kullanılmalı');
  return b;
}
