// Gardırop sekmelerinde mevsime göre sıra: yazın tişörtler üstte kazaklar altta, kışın tersi. Aynı gruptakiler kendi sırasını korur.
import type { Parca } from './gardirop';
import type { Sezon } from './trendler';

const YAZLIK = ['tisort', 'atlet', 'sort', 'sandalet', 'terlik', 'spor-sortu'];
const KISLIK = ['kazak', 'hirka', 'sweatshirt', 'kaban', 'mont', 'bot', 'bere', 'eldiven', 'atki'];

type Alanlar = Pick<Parca, 'altKategori' | 'mevsimler' | 'sicaklik'>;

/** 0: mevsimin parçası (yazın tişört, kışın kazak), 1: o mevsime uygun, 2: ara mevsim ya da her mevsim, 3: mevsimi değil. */
export function sezonGrubu(p: Alanlar, sezon: Sezon): 0 | 1 | 2 | 3 {
  if (YAZLIK.includes(p.altKategori)) return sezon === 'yaz' ? 0 : 3;
  if (KISLIK.includes(p.altKategori)) return sezon === 'kis' ? 0 : 3;
  if (p.mevsimler.length > 0 && p.mevsimler.length < 4) {
    if (p.mevsimler.includes(sezon)) return 1;
    return p.mevsimler.includes(sezon === 'yaz' ? 'ilkbahar' : 'sonbahar') ? 2 : 3;
  }
  if (p.sicaklik === 3) return 2;
  return p.sicaklik < 3 === (sezon === 'yaz') ? 1 : 3;
}

/** Eşofman altları her mevsim en altta (kullanıcının isteği), diğerleri mevsim grubuna göre. */
export function sezonaGoreSirala<T extends Alanlar>(liste: T[], sezon: Sezon): T[] {
  const deger = (p: T) => (p.altKategori === 'esofman' ? 10 : 0) + sezonGrubu(p, sezon);
  return [...liste].sort((a, b) => deger(a) - deger(b));
}

/** Yazın dış giyim ve atkı sekmeleri listenin sonuna kayar, kışın yerlerine döner. */
export function sekmeleriSirala<T extends { id: string }>(kategoriler: T[], sezon: Sezon): T[] {
  if (sezon === 'kis') return kategoriler;
  const sonda = ['atki', 'dis'];
  return [...kategoriler].sort((a, b) => sonda.indexOf(a.id) - sonda.indexOf(b.id));
}
