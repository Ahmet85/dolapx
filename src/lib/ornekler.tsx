// Örnek hazır kombinler: stilist seçkisinden gelen kombinler, giyilmiş halde görselleriyle.
// Görseller kodda değil, yalnızca cihazda durur (içe aktarma dosyasıyla gelir).
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { anaIdler } from './ciftGorunum';
import { fotolariYukle, fotoyuSakla, fotoyuSil } from './fotoDepo';
import type { Parca } from './gardirop';
import { guvenliOku, guvenliYaz, yazmayaAc } from './guvenliKayit';
import { sanalParca } from './ihtiyac';
import { kombinOgeleri } from './kombinler';
import { roleGoreSirala, rolu, type EtkinlikId, type KombinOgesi } from './tarz';

/** "Bana giydir" ile hazırlananların seçkisi; ürün alınınca ikincisine geçer. */
export const ALINACAKLAR = 'Alınacaklar';
export const ALDIKLARIM = 'Aldıklarım';
/** "Üzerimde gör"de hazırlanıp kaydedilen kombinlerin seçkisi. */
export const UZERIMDE = 'Üzerimde';
const UZERIMDE_ON_EK = 'uz-';
export const uzerimdeKimligi = (ozet: string) => UZERIMDE_ON_EK + ozet;
/** Kullanıcının hazırlattığı görsel mi? (paketten gelen değil; silinebilir) */
export const kendiGorseli = (o: Pick<OrnekKombin, 'id'>) => o.id.startsWith('al-') || o.id.startsWith(UZERIMDE_ON_EK);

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
  /** Mağaza ürünleri birlikte denendiyse ilkinden sonrakiler (alinacak boşsa bu da boştur). */
  digerAlinacak?: Alinacak[];
  /** Kaydedildiği andaki "Üzerimde gör" görseli: sonra yeniden hazırlandıysa kaydın eski kaldığı anlaşılır. */
  kaynak?: string;
  /** Görselin en/boy oranı (genişlik / yükseklik). */
  oran?: number;
}

export const alinacaklari = (o: Pick<OrnekKombin, 'alinacak' | 'digerAlinacak'>): Alinacak[] => (o.alinacak ? [o.alinacak, ...(o.digerAlinacak ?? [])] : []);
const alinacakYaz = (l: Alinacak[]) => ({ alinacak: l[0], digerAlinacak: l.length > 1 ? l.slice(1) : undefined });

/** Kayıtlı kombinin giyilmiş görseli: aynı parçalardan hazırlanıp kaydedilen, yoksa aynı parçalı örnek. */
export function kombinGorseli(parcaIdler: string[], ornekler: OrnekKombin[]): OrnekKombin | undefined {
  const anahtar = [...parcaIdler].sort().join();
  const uyan = ornekler.filter((o) => o.gorsel && !o.kolaj && !o.alinacak && [...o.parcaIdler].sort().join() === anahtar);
  return uyan.find((o) => o.id.startsWith(UZERIMDE_ON_EK)) ?? uyan[0];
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
  const yeniler = alinacaklari(o).map((a, i): KombinOgesi => {
    const p: Parca = { ...sanalParca([a.kategori, a.altKategori, a.renk ?? '', a.kumas]), id: `alinacak-${o.id}${i ? `-${i}` : ''}`, ad: a.ad, foto: a.foto };
    return { parca: p, rol: rolu(p) };
  });
  return yeniler.length ? roleGoreSirala([...ogeler, ...yeniler]) : ogeler;
}

interface OrnekBaglami {
  ornekler: OrnekKombin[];
  hazir: boolean;
  /** Paketten gelen örnekleri ekler; aynı id'li olan yenisiyle değişir. Görseller cihaza yazılır. */
  iceAktar: (gelen: OrnekKombin[]) => Promise<number>;
  /** Hazırlanan görseli kendi seçkisine ekler (aynı id varsa yeniler); görseller data: adresi olarak gelir. */
  gorselEkle: (o: OrnekKombin) => Promise<void>;
  /** Ürün alınıp dolaba eklendi: örnekler artık gerçek parçayı gösterir. */
  alinacakAlindi: (listeId: string, parcaId: string) => void;
  sil: (id: string) => void;
}

const ANAHTAR = 'dolapx.ornekler';
const urunAnahtari = (id: string, i: number) => `ornek-${id}-urun${i ? i + 1 : ''}`;
const Baglam = createContext<OrnekBaglami | null>(null);

/** "Çizgili Cuma" blazer altına eşofmanımsı çizgili altı giydiriyordu; başka pantolonla yenilenene kadar gösterilmez (silinmez). */
const gosterilir = (o: OrnekKombin) => !(o.id === 'yaz27-05' && o.parcaIdler.includes('mx3s1c2f7omyvf'));

const gorselleri = (o: OrnekKombin) => [o.gorsel, o.gorsel2, ...alinacaklari(o).map((a) => a.foto)].filter((g): g is string => !!g);

export function OrnekSaglayici({ children }: { children: ReactNode }) {
  const [ornekler, setOrnekler] = useState<OrnekKombin[]>([]);
  const [hazir, setHazir] = useState(false);

  useEffect(() => {
    guvenliOku<OrnekKombin[]>(ANAHTAR, Array.isArray)
      .then(async (v) => {
        const liste = (v ?? []).map((o) => ({ ...o, parcaIdler: anaIdler(o.parcaIdler) }));
        await fotolariYukle(liste.flatMap(gorselleri)).catch(() => {});
        yazmayaAc(ANAHTAR);
        setOrnekler(liste);
      })
      .catch(() => {})
      .finally(() => setHazir(true));
  }, []);

  const degistir = (f: (eski: OrnekKombin[]) => OrnekKombin[]) =>
    setOrnekler((eski) => {
      const liste = f(eski);
      guvenliYaz(ANAHTAR, liste).catch(() => {});
      return liste;
    });

  const deger = useMemo<OrnekBaglami>(
    () => ({
      ornekler: ornekler.filter(gosterilir),
      hazir,
      gorselEkle: async (o) => {
        const gorsel = o.gorsel && (await fotoyuSakla(o.gorsel, `ornek-${o.id}-1`, 'kesik'));
        const al: Alinacak[] = [];
        for (const [i, a] of alinacaklari(o).entries()) al.push({ ...a, foto: await fotoyuSakla(a.foto, urunAnahtari(o.id, i), 'kesik') });
        degistir((eski) => {
          const no = Math.max(0, ...eski.filter((x) => x.seckin === o.seckin).map((x) => x.no)) + 1;
          const yeni = { ...o, no, gorsel, ...alinacakYaz(al) };
          return eski.some((x) => x.id === o.id) ? eski.map((x) => (x.id === o.id ? { ...yeni, no: x.no } : x)) : [...eski, yeni];
        });
      },
      alinacakAlindi: (listeId, parcaId) =>
        degistir((eski) =>
          eski.map((o) => {
            const alinan = alinacaklari(o).find((a) => a.listeId === listeId);
            if (!alinan) return o;
            fotoyuSil(alinan.foto);
            const kalan = alinacaklari(o).filter((a) => a !== alinan);
            return { ...o, ...alinacakYaz(kalan), seckin: kalan.length ? o.seckin : ALDIKLARIM, parcaIdler: [parcaId, ...o.parcaIdler] };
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
          const al: Alinacak[] = [];
          for (const [i, a] of alinacaklari(o).entries()) al.push({ ...a, foto: await fotoyuSakla(a.foto, urunAnahtari(o.id, i), 'kesik') });
          yeni.push({ ...o, gorsel: await sakla(o.gorsel, '1'), gorsel2: await sakla(o.gorsel2, '2'), ...alinacakYaz(al) });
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
        await guvenliYaz(ANAHTAR, liste);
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
