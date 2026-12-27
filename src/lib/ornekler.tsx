// Örnek hazır kombinler: stilist seçkisinden gelen kombinler, giyilmiş halde görselleriyle.
// Görseller kodda değil, yalnızca cihazda durur (içe aktarma dosyasıyla gelir).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { anaIdler } from './ciftGorunum';
import { fotolariYukle, fotoyuSakla, fotoyuSil } from './fotoDepo';
import type { Parca } from './gardirop';
import { sanalParca } from './ihtiyac';
import { kombinOgeleri } from './kombinler';
import { roleGoreSirala, rolu, type EtkinlikId, type KombinOgesi } from './tarz';

/** "Bana giydir" ile hazırlananların seçkisi; ürün alınınca ikincisine geçer. */
export const ALINACAKLAR = 'Alınacaklar';
export const ALDIKLARIM = 'Aldıklarım';

/** Kombindeki, henüz alınmamış ürün. Dolapta olmadığı için kendi bilgisi ve fotoğrafı burada durur. */
export interface Alinacak {
  listeId: string; // alışveriş listesindeki kaydı
  ad: string;
  foto: string;
  kategori: string;
  altKategori: string;
  renk?: string;
  kumas?: string;
  adres?: string;
}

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
  alinacak?: Alinacak;
  /** Görselin en/boy oranı (genişlik / yükseklik). */
  oran?: number;
}

/** Dokundukça sırayla gelen görünümler: fotoğraf, (varsa) ikinci fotoğraf, parçaların yazdığı açıklama kartı. */
export type OrnekGorunumu = 'ana' | 'ikinci' | 'kart';
export function ornekGorunumleri(o: OrnekKombin): OrnekGorunumu[] {
  // Eski paketlerde 2. görsel kolaj resmiydi; onun yerini uygulamanın çizdiği kart aldı
  return [...(o.gorsel ? ['ana' as const] : []), ...(o.gorsel2 && !o.ikinciKolaj ? ['ikinci' as const] : []), 'kart'];
}

/** Kombinin parçaları; alınacak ürün de sanal parça olarak içindedir. */
export function ornekOgeleri(o: OrnekKombin, parcalar: Parca[]): KombinOgesi[] {
  const ogeler = kombinOgeleri(o, parcalar);
  if (!o.alinacak) return ogeler;
  const a = o.alinacak;
  const p: Parca = { ...sanalParca([a.kategori, a.altKategori, a.renk ?? '', a.kumas]), id: `alinacak-${o.id}`, ad: a.ad, foto: a.foto };
  return roleGoreSirala([...ogeler, { parca: p, rol: rolu(p) }]);
}

interface OrnekBaglami {
  ornekler: OrnekKombin[];
  hazir: boolean;
  /** Paketten gelen örnekleri ekler; aynı id'li olan yenisiyle değişir. Görseller cihaza yazılır. */
  iceAktar: (gelen: OrnekKombin[]) => Promise<number>;
  /** Hazırlanan görseli "Alınacaklar"a ekler; görseller data: adresi olarak gelir. */
  alinacakEkle: (o: OrnekKombin & { alinacak: Alinacak }) => Promise<void>;
  /** Ürün alınıp dolaba eklendi: örnekler artık gerçek parçayı gösterir. */
  alinacakAlindi: (listeId: string, parcaId: string) => void;
  sil: (id: string) => void;
}

const ANAHTAR = 'dolapx.ornekler';
const Baglam = createContext<OrnekBaglami | null>(null);

/** "Çizgili Cuma" blazer altına eşofmanımsı çizgili altı giydiriyordu; başka pantolonla yenilenene kadar gösterilmez (silinmez). */
const gosterilir = (o: OrnekKombin) => !(o.id === 'yaz27-05' && o.parcaIdler.includes('mx3s1c2f7omyvf'));

const gorselleri = (o: OrnekKombin) => [o.gorsel, o.gorsel2, o.alinacak?.foto].filter((g): g is string => !!g);

export function OrnekSaglayici({ children }: { children: ReactNode }) {
  const [ornekler, setOrnekler] = useState<OrnekKombin[]>([]);
  const [hazir, setHazir] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(ANAHTAR)
      .then(async (v) => {
        if (!v) return;
        const liste = (JSON.parse(v) as OrnekKombin[]).map((o) => ({ ...o, parcaIdler: anaIdler(o.parcaIdler) }));
        await fotolariYukle(liste.flatMap(gorselleri)).catch(() => {});
        setOrnekler(liste);
      })
      .catch(() => {})
      .finally(() => setHazir(true));
  }, []);

  const degistir = (f: (eski: OrnekKombin[]) => OrnekKombin[]) =>
    setOrnekler((eski) => {
      const liste = f(eski);
      AsyncStorage.setItem(ANAHTAR, JSON.stringify(liste)).catch(() => {});
      return liste;
    });

  const deger = useMemo<OrnekBaglami>(
    () => ({
      ornekler: ornekler.filter(gosterilir),
      hazir,
      alinacakEkle: async (o) => {
        const gorsel = o.gorsel && (await fotoyuSakla(o.gorsel, `ornek-${o.id}-1`, 'kesik'));
        const foto = await fotoyuSakla(o.alinacak.foto, `ornek-${o.id}-urun`, 'kesik');
        degistir((eski) => {
          const no = Math.max(0, ...eski.filter((x) => x.seckin === o.seckin).map((x) => x.no)) + 1;
          return [...eski, { ...o, no, gorsel, alinacak: { ...o.alinacak, foto } }];
        });
      },
      alinacakAlindi: (listeId, parcaId) =>
        degistir((eski) =>
          eski.map((o) => {
            if (o.alinacak?.listeId !== listeId) return o;
            fotoyuSil(o.alinacak.foto);
            return { ...o, alinacak: undefined, seckin: ALDIKLARIM, parcaIdler: [parcaId, ...o.parcaIdler] };
          }),
        ),
      sil: (id) => {
        ornekler.filter((o) => o.id === id).flatMap(gorselleri).forEach(fotoyuSil);
        degistir((eski) => eski.filter((o) => o.id !== id));
      },
      iceAktar: async (gelen) => {
        const yeni: OrnekKombin[] = [];
        for (const o of gelen) {
          const sakla = (g: string | undefined, ek: string) => (g ? fotoyuSakla(g, `ornek-${o.id}-${ek}`, 'kesik') : Promise.resolve(undefined));
          yeni.push({ ...o, gorsel: await sakla(o.gorsel, '1'), gorsel2: await sakla(o.gorsel2, '2'), alinacak: o.alinacak && { ...o.alinacak, foto: (await sakla(o.alinacak.foto, 'urun')) ?? '' } });
        }
        const idler = new Set(yeni.map((o) => o.id));
        // Değişen örneklerin eski görselleri silinir (aynı anahtarla yazılanlar zaten üzerine yazıldı).
        ornekler
          .filter((o) => idler.has(o.id))
          .flatMap(gorselleri)
          .filter((g) => !yeni.some((y) => gorselleri(y).includes(g)))
          .forEach(fotoyuSil);
        // Güncellenen örnek yerinde kalır, yeniler sona eklenir
        const eskiler = new Set(ornekler.map((o) => o.id));
        const liste = [...ornekler.map((o) => yeni.find((y) => y.id === o.id) ?? o), ...yeni.filter((y) => !eskiler.has(y.id))];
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
