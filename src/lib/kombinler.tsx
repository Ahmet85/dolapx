// Kaydedilen kombinler ve 👎 alanlar (şimdilik cihazda; Supabase gelince `outfits` tablosuna taşınacak).
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { anaAnahtar, anaIdler } from './ciftGorunum';
import { ayniGun, useGardirop, type Parca } from './gardirop';
import { guvenliOku, guvenliYaz, nesneMi, yazmayaAc } from './guvenliKayit';
import { roleGoreSirala, rolu, type EtkinlikId, type KombinOgesi, type Zevk } from './tarz';
import { nedenleriOku, zevkHesapla, type BegenmemeNedeni, type BegenmemeNedenleri } from './zevk';

export interface KayitliKombin {
  id: string;
  parcaIdler: string[];
  parfumId?: string; // giysi sayılmaz: anahtar, eksik parça ve beğeni hesabına girmez
  ad?: string;
  etkinlik?: EtkinlikId;
  kaynak: 'tarz' | 'elle';
  eklenme: string;
  giyilmeSayisi: number;
  sonGiyilme?: string;
}

interface Depo {
  kombinler: KayitliKombin[];
  begenilmeyen: string[]; // kombin anahtarları
  nedenler: BegenmemeNedenleri; // 👎 alanların söylenen nedeni
  begenilen: string[]; // 👍 alan kombin anahtarları (kaydedilenler de beğeni sayılır); en yeni sonda
}

interface KombinBaglami extends Depo {
  hazir: boolean;
  kaydet: (k: Omit<KayitliKombin, 'id' | 'eklenme' | 'giyilmeSayisi'>) => KayitliKombin;
  guncelle: (id: string, degisiklik: Partial<Omit<KayitliKombin, 'id'>>) => void;
  sil: (id: string) => void;
  giydim: (id: string) => void;
  begenme: (anahtar: string) => void;
  begenmeGeriAl: (anahtar: string) => void;
  nedenYaz: (anahtar: string, neden: BegenmemeNedeni) => void;
  /** Öğrenilen zevk sıfırlanır; beğenilmeyen kombinler yine gelmez. */
  nedenleriUnut: () => void;
  /** 👍: stilist bu kombinin dilini öğrenir. İkinci dokunuş geri alır. */
  begen: (anahtar: string) => void;
  /** Paketten gelen kombinleri ekler; aynı id'li olan atlanır. */
  iceAktar: (gelen: KayitliKombin[]) => void;
  /** Yedekteki 👍 ve 👎 kayıtlarını ekler; buradaki oy geçerli kalır. */
  begenileriEkle: (begenilen: string[], begenilmeyen: string[], nedenler: BegenmemeNedenleri) => void;
}

const ANAHTAR = 'dolapx.kombinler';
/** İkinci görünümü ayrı parça sayan eski kayıtlar ana parçaya döner. */
const anaya = (d: Depo): Depo => ({
  kombinler: d.kombinler.map((k) => ({ ...k, parcaIdler: anaIdler(k.parcaIdler) })),
  begenilmeyen: [...new Set(d.begenilmeyen.map(anaAnahtar))],
  begenilen: [...new Set(d.begenilen.map(anaAnahtar))],
  nedenler: Object.fromEntries(Object.entries(nedenleriOku(d.nedenler)).map(([k, n]) => [anaAnahtar(k), { ...n, parcalar: n.parcalar && anaIdler(n.parcalar) }])),
});

const BOS: Depo = { kombinler: [], begenilmeyen: [], begenilen: [], nedenler: {} };

const Baglam = createContext<KombinBaglami | null>(null);

export function KombinSaglayici({ children }: { children: ReactNode }) {
  const [depo, setDepo] = useState<Depo>(BOS);
  const [hazir, setHazir] = useState(false);

  useEffect(() => {
    guvenliOku<Partial<Depo>>(ANAHTAR, nesneMi)
      .then((v) => {
        const okunan = v && anaya({ ...BOS, ...v });
        yazmayaAc(ANAHTAR);
        if (okunan) setDepo(okunan);
      })
      .catch(() => {})
      .finally(() => setHazir(true));
  }, []);

  const deger = useMemo<KombinBaglami>(() => {
    const yaz = (degistir: (d: Depo) => Depo) =>
      setDepo((eski) => {
        const yeni = degistir(eski);
        guvenliYaz(ANAHTAR, yeni).catch(() => {});
        return yeni;
      });
    return {
      ...depo,
      hazir,
      kaydet: (k) => {
        const kombin: KayitliKombin = {
          ...k,
          id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
          eklenme: new Date().toISOString(),
          giyilmeSayisi: 0,
        };
        yaz((d) => ({ ...d, kombinler: [kombin, ...d.kombinler] }));
        return kombin;
      },
      guncelle: (id, degisiklik) => yaz((d) => ({ ...d, kombinler: d.kombinler.map((k) => (k.id === id ? { ...k, ...degisiklik } : k)) })),
      sil: (id) => yaz((d) => ({ ...d, kombinler: d.kombinler.filter((k) => k.id !== id) })),
      giydim: (id) =>
        yaz((d) => ({
          ...d,
          kombinler: d.kombinler.map((k) =>
            k.id !== id || ayniGun(k.sonGiyilme) ? k : { ...k, giyilmeSayisi: k.giyilmeSayisi + 1, sonGiyilme: new Date().toISOString() },
          ),
        })),
      iceAktar: (gelen) =>
        yaz((d) => {
          const idler = new Set(d.kombinler.map((k) => k.id));
          const yeni = gelen.filter((k) => !idler.has(k.id));
          return yeni.length ? { ...d, kombinler: [...yeni, ...d.kombinler] } : d;
        }),
      begenileriEkle: (iyi, kotu, nedenler) =>
        yaz((d) => {
          const varolan = new Set([...d.begenilen, ...d.begenilmeyen]);
          const yeni = (l: string[]) => [...new Set(l.map(anaAnahtar))].filter((x) => !varolan.has(x));
          return { ...d, begenilen: [...yeni(iyi), ...d.begenilen].slice(-100), begenilmeyen: [...yeni(kotu), ...d.begenilmeyen], nedenler: { ...anaya({ ...BOS, nedenler }).nedenler, ...d.nedenler } };
        }),
      begenme: (anahtar) =>
        yaz((d) =>
          d.begenilmeyen.includes(anahtar)
            ? d
            : { ...d, begenilmeyen: [...d.begenilmeyen, anahtar], begenilen: d.begenilen.filter((x) => x !== anahtar) },
        ),
      begenmeGeriAl: (anahtar) =>
        yaz((d) => {
          const { [anahtar]: _, ...nedenler } = d.nedenler;
          return { ...d, nedenler, begenilmeyen: d.begenilmeyen.filter((x) => x !== anahtar) };
        }),
      nedenYaz: (anahtar, neden) =>
        yaz((d) => {
          const { [anahtar]: _, ...diger } = d.nedenler;
          return { ...d, nedenler: neden.turler.length ? { ...diger, [anahtar]: neden } : diger };
        }),
      nedenleriUnut: () => yaz((d) => ({ ...d, nedenler: {} })),
      begen: (anahtar) =>
        yaz((d) => ({
          ...d,
          begenilen: d.begenilen.includes(anahtar) ? d.begenilen.filter((x) => x !== anahtar) : [...d.begenilen, anahtar].slice(-100),
        })),
    };
  }, [depo, hazir]);

  return <Baglam.Provider value={deger}>{children}</Baglam.Provider>;
}

/** Kayıtlı kombinin hâlâ gardıropta olan parçaları, rolleriyle ve kombin sırasıyla. */
export function kombinOgeleri(k: Pick<KayitliKombin, 'parcaIdler'>, parcalar: Parca[]): KombinOgesi[] {
  return roleGoreSirala(
    k.parcaIdler
      .map((id) => parcalar.find((p) => p.id === id))
      .filter((p): p is Parca => !!p)
      .map((parca) => ({ parca, rol: rolu(parca) })),
  );
}

/** Söylenen nedenlerden öğrenilen zevk; Tarz Yap ve Günün kombini puanlarına girer. */
export function useZevk(): Zevk | undefined {
  const { nedenler } = useKombinler();
  const { parcalar } = useGardirop();
  return useMemo(() => zevkHesapla(nedenler, (anahtar) => kombinOgeleri({ parcaIdler: anahtar.split('+') }, parcalar)), [nedenler, parcalar]);
}

export function useKombinler(): KombinBaglami {
  const b = useContext(Baglam);
  if (!b) throw new Error('useKombinler, KombinSaglayici içinde kullanılmalı');
  return b;
}
