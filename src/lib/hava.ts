// Otomatik hava: Open-Meteo (ücretsiz, anahtarsız). Şehir adı → konum (geocoding), konum → önümüzdeki
// 12 saatin hissedilen sıcaklığı ve yağış ihtimali → Tarz Yap için hava önerisi.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import type { Dil } from '@/i18n';
import type { Sehir } from './profil';
import type { HavaId } from './tarz';

export interface HavaDurumu {
  sicaklik: number; // şimdi
  hissedilen: number; // şimdi
  enDusuk: number; // önümüzdeki 12 saat, hissedilen
  enYuksek: number;
  yagisIhtimali: number; // %, önümüzdeki 12 saatin en yükseği
  kar: boolean;
  oneri: HavaId;
  zaman: number; // ne zaman alındı
}

const ONBELLEK = 'dolapx.hava';
const GECERLILIK = 60 * 60 * 1000; // 1 saat

// WMO hava kodları: yağmur/sağanak/fırtına ve kar
const YAGMUR = (k: number) => (k >= 51 && k <= 67) || (k >= 80 && k <= 82) || k >= 95;
const KAR = (k: number) => (k >= 71 && k <= 77) || k === 85 || k === 86;

export async function sehirAra(ad: string, dil: Dil): Promise<Sehir[]> {
  const q = ad.trim();
  if (q.length < 2) return [];
  const yanit = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=${dil}&format=json`,
  );
  if (!yanit.ok) throw new Error('geocoding');
  const veri = (await yanit.json()) as {
    results?: { name: string; latitude: number; longitude: number; admin1?: string; country?: string }[];
  };
  return (veri.results ?? []).map((r) => ({
    ad: r.name,
    bolge: [r.admin1, r.country].filter((x, i, a) => x && x !== r.name && a.indexOf(x) === i).join(', ') || undefined,
    enlem: Math.round(r.latitude * 100) / 100,
    boylam: Math.round(r.longitude * 100) / 100,
  }));
}

function oneriBul(ortHissedilen: number, yagis: number, yagmurKodu: boolean, kar: boolean): HavaId {
  if (kar || ortHissedilen < 10) return yagis >= 55 && !kar && ortHissedilen >= 5 ? 'yagmur' : 'soguk';
  if (yagis >= 55 || (yagmurKodu && yagis >= 35)) return ortHissedilen >= 25 ? 'sicak' : 'yagmur';
  if (ortHissedilen >= 25) return 'sicak';
  if (ortHissedilen >= 18) return 'ilik';
  return 'serin';
}

export async function havaGetir(sehir: Sehir): Promise<HavaDurumu> {
  const kayit = await AsyncStorage.getItem(ONBELLEK).catch(() => null);
  if (kayit) {
    const o = JSON.parse(kayit) as { enlem: number; boylam: number; durum: HavaDurumu };
    if (o.enlem === sehir.enlem && o.boylam === sehir.boylam && Date.now() - o.durum.zaman < GECERLILIK) return o.durum;
  }
  const yanit = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${sehir.enlem}&longitude=${sehir.boylam}` +
      '&current=temperature_2m,apparent_temperature,weather_code' +
      '&hourly=apparent_temperature,precipitation_probability,weather_code&forecast_hours=12&timezone=auto',
  );
  if (!yanit.ok) throw new Error('hava');
  const v = (await yanit.json()) as {
    current: { temperature_2m: number; apparent_temperature: number; weather_code: number };
    hourly: { apparent_temperature: number[]; precipitation_probability: (number | null)[]; weather_code: number[] };
  };
  const his = v.hourly.apparent_temperature;
  const ort = his.reduce((t, x) => t + x, 0) / Math.max(1, his.length);
  const yagis = Math.max(0, ...v.hourly.precipitation_probability.map((x) => x ?? 0));
  const kodlar = [v.current.weather_code, ...v.hourly.weather_code];
  const kar = kodlar.some(KAR);
  const durum: HavaDurumu = {
    sicaklik: Math.round(v.current.temperature_2m),
    hissedilen: Math.round(v.current.apparent_temperature),
    enDusuk: Math.round(Math.min(...his)),
    enYuksek: Math.round(Math.max(...his)),
    yagisIhtimali: yagis,
    kar,
    oneri: oneriBul(ort, yagis, kodlar.some(YAGMUR), kar),
    zaman: Date.now(),
  };
  AsyncStorage.setItem(ONBELLEK, JSON.stringify({ enlem: sehir.enlem, boylam: sehir.boylam, durum })).catch(() => {});
  return durum;
}

/** Profildeki şehrin havası; şehir yoksa ya da alınamazsa durum null kalır. */
export function useHava(sehir: Sehir | null) {
  const [sonuc, setSonuc] = useState<{ anahtar: string; durum: HavaDurumu | null; hata: boolean } | null>(null);
  const anahtar = sehir ? `${sehir.enlem},${sehir.boylam}` : '';

  useEffect(() => {
    if (!sehir) return;
    let iptal = false;
    havaGetir(sehir)
      .then((durum) => !iptal && setSonuc({ anahtar: `${sehir.enlem},${sehir.boylam}`, durum, hata: false }))
      .catch(() => !iptal && setSonuc({ anahtar: `${sehir.enlem},${sehir.boylam}`, durum: null, hata: true }));
    return () => {
      iptal = true;
    };
  }, [sehir]);

  const gecerli = sonuc && sonuc.anahtar === anahtar ? sonuc : null;
  return { durum: gecerli?.durum ?? null, yukleniyor: !!sehir && !gecerli, hata: gecerli?.hata ?? false };
}
