// Bugün kalan haklar (stilist isteği ve "Üzerimde gör" görseli). Sayıyı sunucu tutar; gün 00:00 UTC'de (Türkiye 03:00) yenilenir.
import { useSyncExternalStore } from 'react';

export type HakTuru = 'stilist' | 'giydir';
type Haklar = Partial<Record<HakTuru, number>>;

const bugun = () => new Date().toISOString().slice(0, 10);
let gun = '';
let haklar: Haklar = {};
const dinleyenler = new Set<() => void>();

/** Aynı gün içinde sayı yalnız azalır: sunucunun sayacı birkaç saniye geriden gelebilir. */
export function hakYaz(yeni: Partial<Record<HakTuru, unknown>>) {
  if (gun !== bugun()) {
    gun = bugun();
    haklar = {};
  }
  const son = { ...haklar };
  for (const t of ['stilist', 'giydir'] as const) {
    const n = yeni[t];
    if (typeof n === 'number' && n >= 0) son[t] = Math.min(n, haklar[t] ?? n);
  }
  haklar = son;
  dinleyenler.forEach((f) => f());
}

/** Sunucuya sorar; Claude'a gitmez, ücret yazmaz. Ulaşılamazsa eldeki sayı durur. */
export async function hakTazele(ayar: { adres: string; kod: string }) {
  try {
    const r = await fetch(`${ayar.adres}/saglik`, { headers: { 'x-erisim-kodu': ayar.kod } });
    const v = (await r.json()) as { hak?: Haklar } | null;
    if (v?.hak) hakYaz(v.hak);
  } catch {}
}

export function useHak(): Haklar {
  const h = useSyncExternalStore((f) => {
    dinleyenler.add(f);
    return () => {
      dinleyenler.delete(f);
    };
  }, () => haklar, () => haklar);
  return gun === bugun() ? h : {};
}

/** Hakların yenilendiği yerel saat: "03:00" */
export const yenilenmeSaati = () => {
  const d = new Date();
  d.setUTCHours(24, 0, 0, 0);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
