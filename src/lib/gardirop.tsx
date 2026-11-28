// Gardırop deposu (şimdilik cihazda: AsyncStorage + uygulama klasörüne kopyalanan fotoğraflar).
// Supabase gelince `items` tablosu ve fotoğraf deposuyla aynı arayüz korunarak değiştirilecek.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Alert, Platform } from 'react-native';
import { useDil } from '@/i18n';

export type Puan = 1 | 2 | 3 | 4 | 5;

export interface Parca {
  id: string;
  foto: string;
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
  durum: 'dolapta' | 'temizlemede';
  giyilmeSayisi: number;
  sonGiyilme?: string; // ISO tarih
  eklenme: string; // ISO tarih
}

export type YeniParca = Omit<Parca, 'id' | 'durum' | 'giyilmeSayisi' | 'eklenme' | 'sonGiyilme'>;

const ANAHTAR = 'dolapx.parcalar';

function yeniId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

// Web sürümü (deneme): fotoğraf tarayıcı deposuna (≈5 MB) sığsın diye uzun kenarı 900 px'e
// küçültülüp JPEG olarak veri adresine çevrilir (parça başına ≈60–120 KB).
const WEB_EN_BUYUK = 900;
async function webFotoKucult(uri: string): Promise<string> {
  const img = new window.Image();
  img.src = uri;
  await img.decode();
  const oran = Math.min(1, WEB_EN_BUYUK / Math.max(img.naturalWidth, img.naturalHeight));
  const tuval = document.createElement('canvas');
  tuval.width = Math.round(img.naturalWidth * oran);
  tuval.height = Math.round(img.naturalHeight * oran);
  const ctx = tuval.getContext('2d');
  if (!ctx) return uri;
  ctx.fillStyle = '#1A1816'; // saydam alanlar koyu zemin olsun
  ctx.fillRect(0, 0, tuval.width, tuval.height);
  ctx.drawImage(img, 0, 0, tuval.width, tuval.height);
  return tuval.toDataURL('image/jpeg', 0.8);
}

// Seçilen fotoğraf geçici klasörde durur; kaybolmaması için uygulamanın kendi klasörüne kopyalanır.
async function fotoyuSakla(uri: string, id: string): Promise<string> {
  if (Platform.OS === 'web') return await webFotoKucult(uri);
  const klasor = new Directory(Paths.document, 'parcalar');
  if (!klasor.exists) klasor.create({ intermediates: true, idempotent: true });
  const uzanti = uri.split('?')[0].split('.').pop()?.toLowerCase() ?? 'jpg';
  const hedef = new File(klasor, `${id}.${uzanti.length <= 4 ? uzanti : 'jpg'}`);
  await new File(uri).copy(hedef);
  return hedef.uri;
}

function fotoyuSil(uri: string) {
  if (Platform.OS === 'web') return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // dosya zaten yoksa sorun değil
  }
}

interface GardiropBaglami {
  parcalar: Parca[];
  hazir: boolean;
  ekle: (p: YeniParca) => Promise<Parca>;
  guncelle: (id: string, degisiklik: Partial<Parca>) => void;
  sil: (id: string) => void;
  bugunGiydim: (id: string) => void;
}

const Baglam = createContext<GardiropBaglami | null>(null);

export function GardiropSaglayici({ children }: { children: ReactNode }) {
  const [parcalar, setParcalar] = useState<Parca[]>([]);
  const [hazir, setHazir] = useState(false);
  const { t } = useDil();

  useEffect(() => {
    AsyncStorage.getItem(ANAHTAR)
      .then((v) => v && setParcalar(JSON.parse(v)))
      .finally(() => setHazir(true));
  }, []);

  const kaydet = useCallback((degistir: (eski: Parca[]) => Parca[]) => {
    setParcalar((eski) => {
      const yeni = degistir(eski);
      AsyncStorage.setItem(ANAHTAR, JSON.stringify(yeni)).catch(() => {
        if (Platform.OS === 'web') window.alert(t.gardirop.depoDolu);
        else Alert.alert(t.gardirop.depoDolu);
      });
      return yeni;
    });
  }, [t]);

  const deger = useMemo<GardiropBaglami>(
    () => ({
      parcalar,
      hazir,
      ekle: async (p) => {
        const id = yeniId();
        const foto = await fotoyuSakla(p.foto, id);
        const parca: Parca = {
          ...p,
          id,
          foto,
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
          if (p) fotoyuSil(p.foto);
          return eski.filter((x) => x.id !== id);
        }),
      bugunGiydim: (id) =>
        kaydet((eski) =>
          eski.map((x) => {
            if (x.id !== id || ayniGun(x.sonGiyilme)) return x;
            return { ...x, giyilmeSayisi: x.giyilmeSayisi + 1, sonGiyilme: new Date().toISOString() };
          }),
        ),
    }),
    [parcalar, hazir, kaydet],
  );

  return <Baglam.Provider value={deger}>{children}</Baglam.Provider>;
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
