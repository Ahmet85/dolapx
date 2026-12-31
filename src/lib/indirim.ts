// İndirim takibi (ekrandan bağımsız, saf işlevler). Mağaza sitelerinden veri ÇEKİLMEZ:
// - Mağaza kampanyaları haftada bir haber ve duyurulardan derlenir (veri/indirimler.json; her kayıtta kaynak vardır).
// - Ürün fiyatını kullanıcı mağazada görüp yazar; uygulama haftada bir hatırlatır, düşüşü hesaplar.
// tools/indirim/denetle.mjs bu dosyayı tek başına çevirir: çalışırken başka modül içe aktarılmaz.
export interface Kampanya {
  magaza: string; // lib/magazalar'daki ad
  durum: 'basladi' | 'bekleniyor';
  tr: string;
  en: string;
  oran?: number; // duyuruda yazan en yüksek indirim, %
  baslangic?: string; // 'YYYY-AA-GG'
  bitis?: string;
  kaynak: string; // https
  kaynakAd: string;
}
export interface IndirimListesi {
  guncel: string; // derlendiği gün
  bakilan: string[]; // o hafta aranan mağazalar
  kampanyalar: Kampanya[];
}
export interface FiyatKaydi {
  gun: string;
  tl: number;
}

const GUN_MS = 86400000;
export const gunMu = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x));
export const gunFarki = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / GUN_MS);

/** İnternetten gelen listeyi denetler; bozuk kayıt atlanır, liste bozuksa null. */
export function listeOku(ham: unknown): IndirimListesi | null {
  const v = ham as Partial<IndirimListesi> | null;
  if (!v || !gunMu(v.guncel) || !Array.isArray(v.kampanyalar) || !Array.isArray(v.bakilan)) return null;
  const metin = (x: unknown, en: number): x is string => typeof x === 'string' && !!x.trim() && x.length <= en;
  const kampanyalar = v.kampanyalar.filter(
    (k) =>
      !!k && metin(k.magaza, 30) && (k.durum === 'basladi' || k.durum === 'bekleniyor') && metin(k.tr, 240) && metin(k.en, 240) &&
      metin(k.kaynakAd, 40) && typeof k.kaynak === 'string' && /^https:\/\/\S+$/.test(k.kaynak) &&
      (k.oran === undefined || (Number.isInteger(k.oran) && k.oran > 0 && k.oran < 100)) &&
      (k.baslangic === undefined || gunMu(k.baslangic)) && (k.bitis === undefined || gunMu(k.bitis)),
  );
  return { guncel: v.guncel, bakilan: v.bakilan.filter((x) => metin(x, 30)), kampanyalar };
}

/** Bitiş günü yazmayan kampanya, son derlemeden bu kadar gün sonra gösterilmez. */
export const ESKI_GUN = 14;
export function gecerliKampanyalar(l: IndirimListesi, bugun: string): Kampanya[] {
  const eski = gunFarki(l.guncel, bugun) > ESKI_GUN;
  return l.kampanyalar.filter((k) => (k.bitis ? k.bitis >= bugun : !eski));
}

/** Beklenen günü gelmiş ama başladığı doğrulanmamış kampanya ayrı söylenir. */
export const kampanyaDurumu = (k: Kampanya, bugun: string): 'basladi' | 'bekleniyor' | 'belki' =>
  k.durum === 'basladi' && (!k.baslangic || k.baslangic <= bugun) ? 'basladi' : k.durum === 'bekleniyor' && k.baslangic && k.baslangic <= bugun ? 'belki' : 'bekleniyor';

const EN_COK_KAYIT = 30;
export const fiyatlarOku = (x: unknown): FiyatKaydi[] | undefined => {
  if (!Array.isArray(x)) return undefined;
  const f = x.filter((k: FiyatKaydi) => !!k && gunMu(k.gun) && typeof k.tl === 'number' && k.tl > 0 && k.tl < 1e7).sort((a, b) => a.gun.localeCompare(b.gun));
  return f.length ? f : undefined;
};
/** Aynı gün ikinci kez yazılırsa düzeltme sayılır. İlk kayıt (karşılaştırma için) hep kalır. */
export function fiyatYaz(eski: FiyatKaydi[] | undefined, tl: number, gun: string): FiyatKaydi[] {
  const f = [...(eski ?? []).filter((k) => k.gun !== gun), { gun, tl }].sort((a, b) => a.gun.localeCompare(b.gun));
  return f.length > EN_COK_KAYIT ? [f[0], ...f.slice(1 - EN_COK_KAYIT)] : f;
}

export interface FiyatOzeti {
  ilk: FiyatKaydi;
  son: FiyatKaydi;
  onceki?: FiyatKaydi;
  fark: number; // son − ilk; eksiyse ucuzladı
  yuzde: number; // ilk fiyata göre, işaretsiz
  enUcuz: boolean; // birden çok kayıtta en düşük fiyat şimdi mi
}
export function fiyatOzeti(f?: FiyatKaydi[]): FiyatOzeti | null {
  if (!f?.length) return null;
  const ilk = f[0];
  const son = f[f.length - 1];
  const fark = son.tl - ilk.tl;
  return { ilk, son, onceki: f[f.length - 2], fark, yuzde: Math.round((Math.abs(fark) / ilk.tl) * 100), enUcuz: f.length > 1 && f.slice(0, -1).every((k) => k.tl > son.tl) };
}
export const BAKMA_ARASI = 7;
/** Haftalık bakma zamanı geldi mi (hiç yazılmamışsa evet). */
export const bakmaZamani = (f: FiyatKaydi[] | undefined, bugun: string) => !f?.length || gunFarki(f[f.length - 1].gun, bugun) >= BAKMA_ARASI;
