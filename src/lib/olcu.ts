// Vücut ölçüsünden beden: EN 13402 genel tablosu (göğüs, bel, basen; cm). Markaların kalıbı farklıdır; bu bir başlangıç tahminidir.
// Kullanıcı bildiği bedeni yazdıysa hesap yapılmaz, o söylenir.
import type { Cinsiyet } from './kategoriler';

export const OLCULER = ['gogus', 'bel', 'basen', 'icBacak', 'ayak'] as const;
export type OlcuAdi = (typeof OLCULER)[number];
export const BILINENLER = ['ustBeden', 'altBeden', 'ayakkabiNo'] as const;
export type BilinenAdi = (typeof BILINENLER)[number];
export type Olculer = Partial<Record<OlcuAdi, number>> & Partial<Record<BilinenAdi, string>>;

export const ARALIK: Record<OlcuAdi, [number, number]> = { gogus: [70, 165], bel: [55, 153], basen: [80, 155], icBacak: [60, 100], ayak: [20, 32] };
export const olcuGecerli = (ad: OlcuAdi, n: unknown): n is number => typeof n === 'number' && n >= ARALIK[ad][0] && n <= ARALIK[ad][1];
export const bilinenSade = (m: string) => m.toLocaleUpperCase('en').replace(/[^0-9A-Z/]/g, '').slice(0, 6);

export function olculeriOku(ham: unknown): Olculer {
  const h = (ham && typeof ham === 'object' ? ham : {}) as Record<string, unknown>;
  const o: Olculer = {};
  for (const ad of OLCULER) {
    const n = h[ad];
    if (olcuGecerli(ad, n)) o[ad] = n;
  }
  for (const ad of BILINENLER) {
    const m = h[ad];
    if (typeof m === 'string' && bilinenSade(m)) o[ad] = bilinenSade(m);
  }
  return o;
}

type Harf = [ad: string, ustSinir: number][];
const HARF: Record<Cinsiyet, Harf> = {
  erkek: [['XXS', 78], ['XS', 86], ['S', 94], ['M', 102], ['L', 110], ['XL', 118], ['XXL', 129], ['3XL', 141], ['4XL', 154], ['5XL', 166]],
  kadin: [['XXS', 74], ['XS', 82], ['S', 90], ['M', 98], ['L', 107], ['XL', 119], ['XXL', 131], ['3XL', 143], ['4XL', 155], ['5XL', 167]],
};
const BEL_FARKI: Record<Cinsiyet, number> = { erkek: 12, kadin: 16 }; // tablodaki göğüs − bel
// Kadın numaraları (34, 36, …): her birinin üst sınırı
const KADIN_GOGUS = [78, 82, 86, 90, 94, 98, 102, 107, 113, 119, 125, 131, 137, 143, 149, 155];
const KADIN_BASEN = [86, 90, 94, 98, 102, 106, 110, 115, 120, 125, 130, 135, 140, 145, 150, 155];

export interface Beden {
  beden: string;
  komsu?: string; // ölçü sınıra 1 cm'den yakınsa öbür beden
  bilinen?: boolean; // kullanıcının kendi yazdığı
}

/** Sınırın altında kaldığı ilk sıra; tablodan büyükse sonuncu. */
function sira(sinirlar: number[], x: number): number {
  const i = sinirlar.findIndex((s) => x < s);
  return i < 0 ? sinirlar.length - 1 : i;
}
function harf(c: Cinsiyet, gogus: number): Beden {
  const l = HARF[c];
  const i = sira(l.map(([, s]) => s), gogus);
  const komsu = l[i][1] - gogus <= 1 ? l[i + 1]?.[0] : i > 0 && gogus - l[i - 1][1] < 1 ? l[i - 1][0] : undefined;
  return { beden: l[i][0], komsu };
}
const kadinNo = (sinirlar: number[], x?: number) => (x === undefined ? 0 : 32 + 2 * sira(sinirlar, x));
const cift = (x: number) => 2 * Math.round(x / 2);

type Tur = 'harfUst' | 'harfAlt' | 'no' | 'altNo' | 'jean' | 'ayakkabi';
/** Parçanın hangi ölçüyle seçildiği; bedeni olmayan parça (çanta, takı…) için null. */
export function bedenTuru(p: { kategori: string; altKategori: string }): Tur | null {
  if (p.kategori === 'ayakkabi') return 'ayakkabi';
  if (p.kategori === 'takim' || p.kategori === 'tek' || p.altKategori === 'blazer') return 'no';
  if (p.kategori === 'ust' || p.kategori === 'dis' || ['tunik', 'ferace', 'kap', 'abaya'].includes(p.altKategori)) return 'harfUst';
  if (p.altKategori === 'jean') return 'jean';
  if (p.altKategori === 'pantolon' || p.altKategori === 'etek') return 'altNo';
  return p.kategori === 'alt' ? 'harfAlt' : null;
}

/** Eşofman ve şort harfle, jean inçle satılır: yazılan beden o türe uymuyorsa ölçüden hesaplanır. */
function altBilinen(tur: Tur, b?: string): string | undefined {
  if (!b) return undefined;
  const no = parseInt(b, 10);
  if (tur === 'harfAlt') return /^\d*X*[SML]$/.test(b) ? b : undefined;
  return tur === 'jean' && no >= 44 ? undefined : b;
}

export function bedenBul(p: { kategori: string; altKategori: string }, o: Olculer, c: Cinsiyet | null): Beden | null {
  const tur = bedenTuru(p);
  if (!tur) return null;
  const bilinen = tur === 'ayakkabi' ? o.ayakkabiNo : tur === 'harfUst' || (tur === 'no' && !o.gogus) ? o.ustBeden : tur === 'no' ? undefined : altBilinen(tur, o.altBeden);
  if (bilinen) return { beden: bilinen, bilinen: true };
  // Ayak + 2 Paris noktası (1 nokta = 2/3 cm)
  if (tur === 'ayakkabi') return o.ayak ? { beden: String(Math.round(o.ayak * 1.5 + 2)) } : null;
  if (tur === 'jean' && o.bel) {
    // Etikette bel ve boy inç yazar; 34'ten sonra çift sayılar satılır
    const w = o.bel / 2.54;
    const boy = o.icBacak && Math.min(36, Math.max(28, cift(o.icBacak / 2.54)));
    return { beden: `${w > 34.5 ? cift(w) : Math.round(w)}${boy ? `/${boy}` : ''}` };
  }
  if (!c) return null;
  if (tur === 'harfUst') return o.gogus ? harf(c, o.gogus) : null;
  if (tur === 'harfAlt') return o.bel ? harf(c, o.bel + BEL_FARKI[c]) : null;
  if (c === 'erkek') {
    const gogus = tur === 'no' ? o.gogus : o.bel && o.bel + BEL_FARKI.erkek;
    return gogus ? { beden: String(cift(gogus / 2)) } : null;
  }
  // Kadın: dar gelmesin diye en büyük ölçü belirler
  const no = Math.max(tur === 'no' ? kadinNo(KADIN_GOGUS, o.gogus) : 0, kadinNo(KADIN_GOGUS, o.bel && o.bel + BEL_FARKI.kadin), kadinNo(KADIN_BASEN, o.basen));
  return no && (tur !== 'no' || o.gogus) ? { beden: String(no) } : null;
}

/** "M" ya da sınırdaysa "M / L" */
export const bedenYazisi = (b: Beden) => (b.komsu ? `${b.beden} / ${b.komsu}` : b.beden);
