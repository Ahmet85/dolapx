// Kartlardaki kısa özet: "KIŞ · RESMİ", "4 MEVSİM · ŞIK" gibi.
import type { Dil } from '@/i18n';
import type { Metinler } from '@/i18n/metinler';
import { MEVSIMLER, secenekAdi } from './etiketler';
import type { Parca } from './gardirop';

export function mevsimMetni(mevsimler: string[], dil: Dil, t: Metinler): string {
  if (mevsimler.length === 0 || mevsimler.length === 4) return t.alan.dortMevsim;
  // Takvim sırasına göre
  const sirali = MEVSIMLER.filter((m) => mevsimler.includes(m.id)).map((m) => secenekAdi(MEVSIMLER, m.id, dil));
  return sirali.join(' / ');
}

export function parcaOzeti(p: Parca, dil: Dil, t: Metinler): string {
  return `${mevsimMetni(p.mevsimler, dil, t)} · ${t.alan.resmiyetAd[p.resmiyet - 1]}`;
}
