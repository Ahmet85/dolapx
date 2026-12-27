// Gardırop deposu (şimdilik cihazda: AsyncStorage + uygulama klasörüne kopyalanan fotoğraflar).
// Supabase gelince `items` tablosu ve fotoğraf deposuyla aynı arayüz korunarak değiştirilecek.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Alert, Platform } from 'react-native';
import { useDil } from '@/i18n';
import { fotolariYukle, fotoyuSakla, fotoyuSil, tasinmaliMi } from './fotoDepo';
import { ciftleriBirlestir } from './ciftGorunum';
import { etiketDuzelt } from './duzeltmeler';
import { guvenliOku, guvenliYaz, yazilabilir, yazmayaAc } from './guvenliKayit';

export type Puan = 1 | 2 | 3 | 4 | 5;

export interface Parca {
  id: string;
  foto: string; // fotoğrafın ref'i (gösterim için fotoAdresi kullan)
  fotoOrijinal?: string; // foto arka planı silinmiş haliyse orijinali burada durur
  fotoUtusuz?: string; // kırışıklık azaltıldıysa öncesi (geri almak için)
  fotoYan?: string; // aynı ürünün ikinci görünümü (yandan); fotoğrafa dokununca gelir
  ad: string;
  kategori: string;
  altKategori: string;
  renk?: string;
  ikinciRenk?: string;
  desen?: string;
  kumas?: string;
  mevsimler: string[];
  resmiyet: Puan;
  sicaklik: Puan;
  kalip?: string;
  marka?: string;
  fiyat?: number; // TL, giyim başı maliyet için
  durum: 'dolapta' | 'temizlemede';
  giyilmeSayisi: number;
  sonGiyilme?: string; // ISO tarih
  giyilmeGecmisi?: string[]; // giyildiği günler, 'YYYY-AA-GG' (yerel)
  eklenme: string; // ISO tarih
}

export type YeniParca = Omit<Parca, 'id' | 'durum' | 'giyilmeSayisi' | 'eklenme' | 'sonGiyilme' | 'giyilmeGecmisi' | 'fotoOrijinal'> & {
  fotoKesik?: string; // arka planı silinmiş hali (varsa kartta bu gösterilir)
};

const ANAHTAR = 'dolapx.parcalar';

function uyar(metin: string) {
  if (Platform.OS === 'web') window.alert(metin);
  else Alert.alert(metin);
}

function yeniId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

interface GardiropBaglami {
  parcalar: Parca[];
  hazir: boolean;
  /** Dolap bu açılışta okunamadı: boş görünür ama silinmemiştir, değişiklik kaydedilmez. */
  okunamadi: boolean;
  ekle: (p: YeniParca) => Promise<Parca>;
  guncelle: (id: string, degisiklik: Partial<Parca>) => void;
  sil: (id: string) => void;
  /** Verilen parçalar, dolapta kapladıkları yerlere bu sırayla dizilir; diğerleri yerinde kalır. */
  sirala: (idler: string[]) => void;
  bugunGiydim: (id: string) => void;
  arkaPlaniUygula: (id: string, kesikUri: string) => Promise<void>;
  orijinaleDon: (id: string) => void;
  utuUygula: (id: string, uri: string) => Promise<void>;
  utuGeriAl: (id: string) => void;
  /** İkinci fotoğrafı ekler ya da değiştirir. kesik: arka planı silinmiş saydam görsel mi? */
  yanFotoKoy: (id: string, uri: string, kesik: boolean) => Promise<void>;
  yanFotoKaldir: (id: string) => void;
  /**
   * Paketten gelen parçaları ekler (fotoğraflar data: adresi). Aynı id'li parça zaten varsa atlanır;
   * guncelle true ise o parçanın fotoğrafı ve bilgileri paketteki ile değişir, giyilme geçmişi ve durumu korunur.
   */
  iceAktar: (gelen: Parca[], guncelle?: boolean) => Promise<{ eklenen: Parca[]; guncellenen: number; atlanan: number }>;
}

const Baglam = createContext<GardiropBaglami | null>(null);

export function GardiropSaglayici({ children }: { children: ReactNode }) {
  const [parcalar, setParcalar] = useState<Parca[]>([]);
  const [hazir, setHazir] = useState(false);
  const [okunamadi, setOkunamadi] = useState(false);
  const { t } = useDil();

  useEffect(() => {
    (async () => {
      const okunan = (await guvenliOku<Parca[]>(ANAHTAR, Array.isArray)) ?? [];
      let liste = okunan;
      // Eski web sürümünde fotoğraflar localStorage'da (data: adresi) duruyordu; büyük depoya taşı.
      if (liste.some((p) => tasinmaliMi(p.foto))) {
        liste = await Promise.all(
          liste.map(async (p) => (tasinmaliMi(p.foto) ? { ...p, foto: await fotoyuSakla(p.foto, p.id, 'orijinal').catch(() => p.foto) } : p)),
        );
      }
      const duzgun = ciftleriBirlestir(liste.map(etiketDuzelt));
      if (duzgun.length !== liste.length || duzgun.some((p, i) => p !== liste[i])) {
        liste = duzgun;
      }
      // Fotoğraf okunamazsa parça yine listede kalır
      await fotolariYukle(liste.flatMap((p) => [p.foto, p.fotoOrijinal ?? '', p.fotoUtusuz ?? '', p.fotoYan ?? ''].filter(Boolean))).catch(() => {});
      yazmayaAc(ANAHTAR);
      setParcalar(liste);
      if (liste !== okunan) await guvenliYaz(ANAHTAR, liste).catch(() => {});
    })()
      .catch(() => setOkunamadi(true))
      .finally(() => setHazir(true));
  }, []);

  useEffect(() => {
    if (okunamadi) uyar(t.gardirop.okunamadi);
  }, [okunamadi, t]);

  /** Ekleme ekranları "eklendi" demesin diye okunmamış dolapta hata verir. */
  const kilitliyseDur = useCallback(() => {
    if (yazilabilir(ANAHTAR)) return;
    uyar(t.gardirop.okunamadi);
    throw new Error('kayit-okunmadi');
  }, [t]);

  const kaydet = useCallback((degistir: (eski: Parca[]) => Parca[]) => {
    if (!yazilabilir(ANAHTAR)) {
      uyar(t.gardirop.okunamadi);
      return;
    }
    setParcalar((eski) => {
      const yeni = degistir(eski);
      guvenliYaz(ANAHTAR, yeni).catch(() => uyar(t.gardirop.depoDolu));
      return yeni;
    });
  }, [t]);

  const deger = useMemo<GardiropBaglami>(
    () => ({
      parcalar,
      hazir,
      okunamadi,
      ekle: async ({ fotoKesik, ...p }) => {
        kilitliyseDur();
        const id = yeniId();
        const orijinal = await fotoyuSakla(p.foto, id, 'orijinal');
        const kesik = fotoKesik ? await fotoyuSakla(fotoKesik, `${id}-kesik`, 'kesik') : undefined;
        const parca: Parca = {
          ...p,
          id,
          foto: kesik ?? orijinal,
          fotoOrijinal: kesik ? orijinal : undefined,
          durum: 'dolapta',
          giyilmeSayisi: 0,
          eklenme: new Date().toISOString(),
        };
        kaydet((eski) => [parca, ...eski]);
        return parca;
      },
      guncelle: (id, degisiklik) => kaydet((eski) => eski.map((x) => (x.id === id ? { ...x, ...degisiklik } : x))),
      sil: (id) =>
        kaydet((eski) => {
          const p = eski.find((x) => x.id === id);
          if (p) {
            fotoyuSil(p.foto);
            fotoyuSil(p.fotoOrijinal);
            fotoyuSil(p.fotoUtusuz);
            fotoyuSil(p.fotoYan);
          }
          return eski.filter((x) => x.id !== id);
        }),
      sirala: (idler) =>
        kaydet((eski) => {
          const bul = new Map(eski.map((x) => [x.id, x]));
          const sira = idler.flatMap((id) => bul.get(id) ?? []);
          const tasinan = new Set(sira.map((x) => x.id));
          let i = 0;
          return eski.map((x) => (tasinan.has(x.id) ? sira[i++] : x));
        }),
      bugunGiydim: (id) =>
        kaydet((eski) =>
          eski.map((x) => {
            if (x.id !== id || ayniGun(x.sonGiyilme)) return x;
            const simdi = new Date();
            return {
              ...x,
              giyilmeSayisi: x.giyilmeSayisi + 1,
              sonGiyilme: simdi.toISOString(),
              giyilmeGecmisi: [...new Set([...giyimGunleri(x), gunAnahtari(simdi)])], // aynı gün bir kez
            };
          }),
        ),
      arkaPlaniUygula: async (id, kesikUri) => {
        const kesik = await fotoyuSakla(kesikUri, `${id}-kesik`, 'kesik');
        kaydet((eski) => eski.map((x) => (x.id === id ? { ...x, foto: kesik, fotoOrijinal: x.fotoOrijinal ?? x.foto } : x)));
      },
      orijinaleDon: (id) =>
        kaydet((eski) =>
          eski.map((x) => {
            if (x.id !== id || !x.fotoOrijinal) return x;
            fotoyuSil(x.foto);
            if (x.fotoUtusuz !== x.fotoOrijinal) fotoyuSil(x.fotoUtusuz);
            return { ...x, foto: x.fotoOrijinal, fotoOrijinal: undefined, fotoUtusuz: undefined };
          }),
        ),
      // Kırışıklık azaltma her zaman ütüsüz fotoğraftan yapılır; ütülü hali ayrı anahtarda durur
      utuUygula: async (id, uri) => {
        const utulu = await fotoyuSakla(uri, `${id}-utu`, 'kesik');
        kaydet((eski) =>
          eski.map((x) => (x.id === id ? { ...x, foto: utulu, fotoUtusuz: x.fotoUtusuz ?? x.foto } : x)),
        );
      },
      utuGeriAl: (id) =>
        kaydet((eski) =>
          eski.map((x) => {
            if (x.id !== id || !x.fotoUtusuz) return x;
            fotoyuSil(x.foto);
            return { ...x, foto: x.fotoUtusuz, fotoUtusuz: undefined };
          }),
        ),
      yanFotoKoy: async (id, uri, kesik) => {
        kilitliyseDur();
        const ref = await fotoyuSakla(uri, `${id}-yan-${Date.now().toString(36)}`, kesik ? 'kesik' : 'orijinal');
        kaydet((eski) =>
          eski.map((x) => {
            if (x.id !== id) return x;
            if (x.fotoYan !== ref) fotoyuSil(x.fotoYan);
            return { ...x, fotoYan: ref };
          }),
        );
      },
      yanFotoKaldir: (id) =>
        kaydet((eski) =>
          eski.map((x) => {
            if (x.id !== id || !x.fotoYan) return x;
            fotoyuSil(x.fotoYan);
            return { ...x, fotoYan: undefined };
          }),
        ),
      iceAktar: async (gelen, guncelle = false) => {
        kilitliyseDur();
        const mevcut = new Map(parcalar.map((x) => [x.id, x]));
        const goruldu = new Set<string>();
        const eklenen: Parca[] = [];
        const yenilenen = new Map<string, Parca>();
        const silinecek: (string | undefined)[] = [];
        // Eski yedekten yanlış etiket ve ayrı duran ikinci görünüm geri gelmesin
        for (const g of ciftleriBirlestir(gelen.map(etiketDuzelt))) {
          if (goruldu.has(g.id)) continue;
          goruldu.add(g.id);
          const eski = mevcut.get(g.id);
          if (eski && !guncelle) continue;
          // Yeni anahtar: eski fotoğrafın üstüne yazılmaz, eskisi kayıttan sonra silinir
          const ek = eski ? `-${Date.now().toString(36)}` : '';
          // 'kesik' türü fotoğrafı olduğu gibi (saydamlığıyla) saklar
          const fotolar = {
            foto: await fotoyuSakla(g.foto, `${g.id}-ice${ek}`, 'kesik'),
            fotoOrijinal: g.fotoOrijinal ? await fotoyuSakla(g.fotoOrijinal, `${g.id}${ek}`, 'kesik') : undefined,
            fotoUtusuz: g.fotoUtusuz ? await fotoyuSakla(g.fotoUtusuz, `${g.id}-utusuz${ek}`, 'kesik') : undefined,
            fotoYan: g.fotoYan ? await fotoyuSakla(g.fotoYan, `${g.id}-yan${ek}`, 'kesik') : eski?.fotoYan,
          };
          if (!eski) {
            eklenen.push({ ...g, ...fotolar });
            continue;
          }
          silinecek.push(eski.foto, eski.fotoOrijinal, eski.fotoUtusuz, g.fotoYan ? eski.fotoYan : undefined);
          yenilenen.set(g.id, {
            ...g,
            ...fotolar,
            fiyat: g.fiyat ?? eski.fiyat,
            durum: eski.durum,
            giyilmeSayisi: Math.max(eski.giyilmeSayisi, g.giyilmeSayisi),
            sonGiyilme: eski.sonGiyilme ?? g.sonGiyilme,
            giyilmeGecmisi: eski.giyilmeGecmisi ?? g.giyilmeGecmisi,
            eklenme: eski.eklenme,
          });
        }
        if (eklenen.length || yenilenen.size) {
          kaydet((eskiler) => {
            const idler = new Set(eskiler.map((x) => x.id));
            return [...eklenen.filter((x) => !idler.has(x.id)), ...eskiler.map((x) => yenilenen.get(x.id) ?? x)];
          });
          silinecek.forEach(fotoyuSil);
        }
        return { eklenen, guncellenen: yenilenen.size, atlanan: goruldu.size - eklenen.length - yenilenen.size };
      },
    }),
    [parcalar, hazir, okunamadi, kaydet, kilitliyseDur],
  );

  return <Baglam.Provider value={deger}>{children}</Baglam.Provider>;
}

/** Yerel saate göre gün anahtarı: 'YYYY-AA-GG' */
export function gunAnahtari(t: Date): string {
  const iki = (n: number) => String(n).padStart(2, '0');
  return `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}`;
}

/** Parçanın giyildiği günler (geçmiş tutulmadan önce giyilenler için son giyilme günü). */
export function giyimGunleri(p: Pick<Parca, 'giyilmeGecmisi' | 'sonGiyilme'>): string[] {
  if (p.giyilmeGecmisi) return p.giyilmeGecmisi;
  return p.sonGiyilme ? [gunAnahtari(new Date(p.sonGiyilme))] : [];
}

export function ayniGun(iso?: string): boolean {
  if (!iso) return false;
  return new Date(iso).toDateString() === new Date().toDateString();
}

export function useGardirop(): GardiropBaglami {
  const b = useContext(Baglam);
  if (!b) throw new Error('useGardirop, GardiropSaglayici içinde kullanılmalı');
  return b;
}
