// "Beğenmedim, çünkü…": söylenen nedenlerden öğrenilen zevk. Hiçbir şeyi yasaklamaz, yalnız puanı değiştirir;
// dolapta başka seçenek yoksa parça yine önerilir.
import type { Parca } from './gardirop';
import { ANA_ROLLER, etkinResmiyet, type EtkinlikId, type HavaId, type KombinOgesi, type Zevk } from './tarz';

export const NEDEN_TURLERI = ['renk', 'uyum', 'resmi', 'spor', 'usurum', 'terlerim', 'parca'] as const;
export type NedenTuru = (typeof NEDEN_TURLERI)[number];
/** Biri seçilince öbürü kalkar. */
const KARSIT: Partial<Record<NedenTuru, NedenTuru>> = { resmi: 'spor', spor: 'resmi', usurum: 'terlerim', terlerim: 'usurum' };

export interface BegenmemeNedeni {
  turler: NedenTuru[];
  parcalar?: string[]; // sevilmeyen parçaların kimlikleri ('parca' seçiliyse)
  etkinlik: EtkinlikId;
  hava: HavaId;
}
export type BegenmemeNedenleri = Record<string, BegenmemeNedeni>; // kombin anahtarı → neden

export function nedenDegistir(n: BegenmemeNedeni, tur: NedenTuru): BegenmemeNedeni {
  const turler = n.turler.includes(tur) ? n.turler.filter((x) => x !== tur) : [...n.turler.filter((x) => x !== KARSIT[tur]), tur];
  return { ...n, turler, parcalar: turler.includes('parca') ? n.parcalar : undefined };
}

const GIYSI = ['ust', 'alt', 'tek', 'takim', 'dis'];
const renkAdi = (p: Parca) => p.renk && (p.altKategori === 'jean' ? `kot-${p.renk}` : p.renk);

/** Listedeki her ikilinin sırasız anahtarı. */
function ikililer(l: string[]): string[] {
  const s = [...l].sort();
  return s.flatMap((a, i) => s.slice(i + 1).map((b) => `${a}+${b}`));
}
const renkIkilileri = (ogeler: { parca: Parca; rol: string }[]) => [...new Set(ikililer(ogeler.filter((o) => GIYSI.includes(o.rol)).flatMap((o) => renkAdi(o.parca) ?? [])))];
const ortalama = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
const sinirla = (x: number, enCok: number) => Math.max(-enCok, Math.min(enCok, x));

/** ogeler: beğenilmeyen kombinin parçaları (dolapta kalanlar) */
export function zevkHesapla(nedenler: BegenmemeNedenleri, ogeleri: (anahtar: string) => KombinOgesi[]): Zevk | undefined {
  const kayitlar = Object.entries(nedenler).filter(([, n]) => n.turler.length);
  if (!kayitlar.length) return undefined;
  const parca = new Set<string>();
  const renk = new Map<string, number>();
  const ikili = new Map<string, number>();
  const resmi: Record<string, number> = {}; // etkinlik → artı: daha rahat giyinmek istiyor
  const sicak: Record<string, number> = {}; // hava → artı: daha kalın giyinmek istiyor
  const say = (m: Map<string, number>, l: string[]) => l.forEach((k) => m.set(k, (m.get(k) ?? 0) + 1));
  for (const [anahtar, n] of kayitlar) {
    n.parcalar?.forEach((id) => parca.add(id));
    if (n.turler.includes('renk')) say(renk, renkIkilileri(ogeleri(anahtar)));
    if (n.turler.includes('uyum')) say(ikili, ikililer(anahtar.split('+')));
    if (n.turler.includes('resmi')) resmi[n.etkinlik] = (resmi[n.etkinlik] ?? 0) + 1;
    if (n.turler.includes('spor')) resmi[n.etkinlik] = (resmi[n.etkinlik] ?? 0) - 1;
    if (n.turler.includes('usurum')) sicak[n.hava] = (sicak[n.hava] ?? 0) + 1;
    if (n.turler.includes('terlerim')) sicak[n.hava] = (sicak[n.hava] ?? 0) - 1;
  }
  return {
    parca: (id) => (parca.has(id) ? -3 : 0),
    kombin: (ogeler, istek) => {
      const ana = ogeler.filter((o) => ANA_ROLLER.includes(o.rol));
      const ceza = (m: Map<string, number>, l: string[], pay: number, enCok: number) => (m.size ? Math.min(enCok, l.reduce((t, k) => t + Math.min(3, m.get(k) ?? 0) * pay, 0)) : 0);
      const r = sinirla(resmi[istek.etkinlik] ?? 0, 2);
      const s = sinirla(sicak[istek.hava] ?? 0, 2);
      return (
        -ceza(renk, renkIkilileri(ana), 0.18, 1.2) -
        ceza(ikili, ikililer(ana.map((o) => o.parca.id)), 0.5, 1.5) -
        (r ? r * 0.7 * ortalama(ana.map((o) => etkinResmiyet(o.parca))) : 0) +
        (s ? s * 0.8 * ortalama(ana.map((o) => o.parca.sicaklik)) : 0)
      );
    },
  };
}

/** Stiliste giden kısa Türkçe neden. */
export function nedenMetniTr(n: BegenmemeNedeni | undefined, parcaAdi: (id: string) => string | undefined): string {
  if (!n?.turler.length) return '';
  const AD: Record<NedenTuru, string> = { renk: 'renkler uymadı', uyum: 'parçalar birbirine yakışmadı', resmi: 'fazla resmî', spor: 'fazla spor', usurum: 'bu havada ince kaldı', terlerim: 'bu havada kalın geldi', parca: '' };
  const sevmedigi = (n.parcalar ?? []).flatMap((id) => parcaAdi(id) ?? []);
  return [...n.turler.flatMap((x) => AD[x] || []), ...(sevmedigi.length ? [`şunu sevmiyor: ${sevmedigi.join(', ')}`] : [])].join('; ');
}

const TURLER = new Set<unknown>(NEDEN_TURLERI);
/** Kayıttan ya da yedekten gelen nedenler; bozuk olan atılır. */
export function nedenleriOku(ham: unknown): BegenmemeNedenleri {
  if (!ham || typeof ham !== 'object' || Array.isArray(ham)) return {};
  return Object.fromEntries(
    Object.entries(ham as BegenmemeNedenleri).filter(
      ([, n]) => Array.isArray(n?.turler) && n.turler.every((x) => TURLER.has(x)) && typeof n.etkinlik === 'string' && typeof n.hava === 'string' && (n.parcalar === undefined || (Array.isArray(n.parcalar) && n.parcalar.every((p) => typeof p === 'string'))),
    ),
  );
}
