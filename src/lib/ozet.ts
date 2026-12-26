// Kartlardaki kısa özet: "KIŞ · RESMİ", "4 MEVSİM · ŞIK" gibi.
import type { Dil } from '@/i18n';
import type { Metinler } from '@/i18n/metinler';
import { MEVSIMLER, secenekAdi } from './etiketler';
import type { Parca } from './gardirop';
import { parfumBilgisi } from './parfum';

export function mevsimMetni(mevsimler: string[], dil: Dil, t: Metinler): string {
  if (mevsimler.length === 0 || mevsimler.length === 4) return t.alan.dortMevsim;
  // Takvim sırasına göre
  const sirali = MEVSIMLER.filter((m) => mevsimler.includes(m.id)).map((m) => secenekAdi(MEVSIMLER, m.id, dil));
  return sirali.join(' / ');
}

/** Türk lirası, kuruşsuz: ₺1.250 */
export function para(n: number, dil: Dil): string {
  return new Intl.NumberFormat(dil === 'tr' ? 'tr-TR' : 'en-GB', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(n);
}

/** Metin alanındaki fiyatı sayıya çevirir ("1.250", "1250,50", "₺900"); boşsa undefined. */
export function fiyatOku(metin: string): number | undefined {
  const temiz = metin.replace(/[^\d.,]/g, '');
  if (!temiz) return undefined;
  // Son ayraç virgülse ondalık say, noktalar binlik ayracıdır
  const sayi = Number(temiz.includes(',') ? temiz.replace(/\./g, '').replace(',', '.') : temiz.replace(/\.(?=\d{3}(\D|$))/g, ''));
  return Number.isFinite(sayi) && sayi > 0 ? Math.round(sayi) : undefined;
}

export function parcaOzeti(p: Parca, dil: Dil, t: Metinler): string {
  if (p.kategori === 'parfum') return parfumBilgisi(p)?.aile[dil] ?? t.stil.parfum; // mevsim ve resmiyet yerine koku ailesi
  return `${mevsimMetni(p.mevsimler, dil, t)} · ${t.alan.resmiyetAd[p.resmiyet - 1]}`;
}
