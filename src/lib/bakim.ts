// Bakım ürünleri ve alışveriş listesi: ürün türleri ve kurallar (ekrandan bağımsız, saf işlevler).
// Süre kendiliğinden uydurulmaz: kullanıcı seçer ya da ürün bitince açılış gününden öğrenilir.
import { adresGuvenli } from './baglanti';
import type { Dil } from '@/i18n';
import type { Cinsiyet } from './kategoriler';

type Ad = Record<Dil, string>;
const a = (tr: string, en: string): Ad => ({ tr, en });

export interface BakimTuru {
  id: string;
  ad: Ad;
}
export interface BakimGrubu {
  id: string;
  ad: Ad;
  cinsiyet?: Cinsiyet; // yalnız bu profilde (profil seçilmemişse hepsi) görünür
  turler: BakimTuru[];
}

export const BAKIM_GRUPLARI: BakimGrubu[] = [
  { id: 'cilt', ad: a('Cilt', 'Skin'), turler: [
    { id: 'yuz-temizleyici', ad: a('Yüz temizleyici', 'Face wash') }, { id: 'nemlendirici', ad: a('Yüz nemlendirici', 'Moisturiser') },
    { id: 'gunes-kremi', ad: a('Güneş kremi', 'Sunscreen') }, { id: 'serum', ad: a('Serum', 'Serum') }, { id: 'tonik', ad: a('Tonik', 'Toner') },
    { id: 'goz-kremi', ad: a('Göz kremi', 'Eye cream') }, { id: 'yuz-maskesi', ad: a('Yüz maskesi', 'Face mask') }, { id: 'dudak-balmi', ad: a('Dudak balmı', 'Lip balm') },
  ] },
  { id: 'sakal', ad: a('Sakal ve tıraş', 'Beard & shave'), cinsiyet: 'erkek', turler: [
    { id: 'tiras-kopugu', ad: a('Tıraş köpüğü', 'Shaving foam') }, { id: 'tiras-bicagi', ad: a('Tıraş bıçağı', 'Razor blades') },
    { id: 'tiras-sonrasi', ad: a('Tıraş losyonu', 'Aftershave') }, { id: 'sakal-yagi', ad: a('Sakal yağı', 'Beard oil') }, { id: 'sakal-sampuani', ad: a('Sakal şampuanı', 'Beard wash') },
  ] },
  { id: 'makyaj', ad: a('Makyaj', 'Make-up'), cinsiyet: 'kadin', turler: [
    { id: 'fondoten', ad: a('Fondöten', 'Foundation') }, { id: 'kapatici', ad: a('Kapatıcı', 'Concealer') }, { id: 'maskara', ad: a('Maskara', 'Mascara') },
    { id: 'eyeliner', ad: a('Eyeliner', 'Eyeliner') }, { id: 'allik', ad: a('Allık', 'Blush') }, { id: 'ruj', ad: a('Ruj', 'Lipstick') },
    { id: 'makyaj-temizleyici', ad: a('Makyaj temizleyici', 'Make-up remover') }, { id: 'oje', ad: a('Oje', 'Nail polish') }, { id: 'aseton', ad: a('Aseton', 'Nail polish remover') },
  ] },
  { id: 'sac', ad: a('Saç', 'Hair'), turler: [
    { id: 'sampuan', ad: a('Şampuan', 'Shampoo') }, { id: 'sac-kremi', ad: a('Saç kremi', 'Conditioner') }, { id: 'sac-maskesi', ad: a('Saç maskesi', 'Hair mask') },
    { id: 'sac-yagi', ad: a('Saç bakım yağı', 'Hair oil') }, { id: 'sac-sekillendirici', ad: a('Saç şekillendirici', 'Styling product') },
    { id: 'kuru-sampuan', ad: a('Kuru şampuan', 'Dry shampoo') }, { id: 'sac-boyasi', ad: a('Saç boyası', 'Hair colour') },
  ] },
  { id: 'vucut', ad: a('Vücut', 'Body'), turler: [
    { id: 'dus-jeli', ad: a('Duş jeli', 'Shower gel') }, { id: 'sabun', ad: a('Sabun', 'Soap') }, { id: 'deodorant', ad: a('Deodorant', 'Deodorant') },
    { id: 'vucut-losyonu', ad: a('Vücut losyonu', 'Body lotion') }, { id: 'el-kremi', ad: a('El kremi', 'Hand cream') },
    { id: 'tuy-dokucu', ad: a('Tüy dökücü', 'Hair removal') }, { id: 'pamuk', ad: a('Pamuk', 'Cotton pads') },
  ] },
  { id: 'agiz', ad: a('Ağız', 'Oral care'), turler: [
    { id: 'dis-macunu', ad: a('Diş macunu', 'Toothpaste') }, { id: 'dis-fircasi', ad: a('Diş fırçası', 'Toothbrush') },
    { id: 'agiz-suyu', ad: a('Ağız bakım suyu', 'Mouthwash') }, { id: 'dis-ipi', ad: a('Diş ipi', 'Dental floss') },
  ] },
];
export const DIGER_GRUP = 'diger';

export type BakimDurumu = 'var' | 'azaldi' | 'bitti';
export const BAKIM_DURUMLARI: BakimDurumu[] = ['var', 'azaldi', 'bitti'];

export interface BakimUrunu {
  id: string;
  tur?: string; // BAKIM_GRUPLARI'ndaki tür; yoksa kullanıcının yazdığı ürün
  ad?: string; // marka / ürün adı; tür yoksa zorunlu
  durum: BakimDurumu;
  acilis?: string; // 'YYYY-AA-GG'
  sure?: number; // gün: bir ürün ne kadar dayanıyor
}

export interface ListeOgesi {
  id: string;
  bakimId?: string; // bakım ürünü: adı üründen okunur
  parca?: { kategori: string; altKategori: string; renk?: string; kumas?: string }; // önerilen kıyafet
  ad?: string; // elle yazılan ya da bağlantıdan okunan ürün adı
  adres?: string; // yapıştırılan ürün bağlantısı
  magaza?: string;
}

export interface BakimVerisi {
  urunler: BakimUrunu[];
  liste: ListeOgesi[];
}
export const BOS_BAKIM: BakimVerisi = { urunler: [], liste: [] };

export const bakimTuru = (id?: string) => BAKIM_GRUPLARI.flatMap((g) => g.turler).find((t) => t.id === id);
export const bakimGrubu = (u: Pick<BakimUrunu, 'tur'>) => BAKIM_GRUPLARI.find((g) => g.turler.some((t) => t.id === u.tur))?.id ?? DIGER_GRUP;
export const profilinGruplari = (c: Cinsiyet | null) => BAKIM_GRUPLARI.filter((g) => !g.cinsiyet || !c || g.cinsiyet === c);
export const urunAdi = (u: BakimUrunu, dil: Dil) => bakimTuru(u.tur)?.ad[dil] ?? u.ad ?? '';

const GUN = 86400000;
const gunNo = (g: string) => {
  const [y, a2, d] = g.split('-').map(Number);
  return Math.round(Date.UTC(y, a2 - 1, d) / GUN);
};
/** Tahmini kalan gün; açılış ya da süre bilinmiyorsa null. */
export function kalanGun(u: BakimUrunu, bugun: string): number | null {
  if (u.durum !== 'var' || !u.acilis || !u.sure) return null;
  return gunNo(u.acilis) + u.sure - gunNo(bugun);
}
export const UYARI_GUNU = 7;

/** Durum değişince liste de değişir: azalan ve biten listeye girer, "var" olan listeden düşer. */
export function durumDegistir(v: BakimVerisi, id: string, durum: BakimDurumu, bugun: string): BakimVerisi {
  const u = v.urunler.find((x) => x.id === id);
  if (!u || u.durum === durum) return v;
  const yeni: BakimUrunu = { ...u, durum };
  if (durum === 'bitti' && u.acilis) {
    // Bu ürünün gerçekte kaç gün dayandığını öğren (bir haftadan kısası yanlış basma sayılır)
    const gun = gunNo(bugun) - gunNo(u.acilis);
    if (gun >= 7) yeni.sure = gun;
  }
  const liste = v.liste.filter((x) => x.bakimId !== id);
  const vardi = v.liste.find((x) => x.bakimId === id);
  return {
    urunler: v.urunler.map((x) => (x.id === id ? yeni : x)),
    liste: durum === 'var' ? liste : vardi ? v.liste : [...v.liste, { id: `bakim-${id}`, bakimId: id }],
  };
}

/** "Aldım": listeden düşer; bakım ürünü yeniden "var" olur ve bugün açılmış sayılır. */
export function alindi(v: BakimVerisi, ogeId: string, bugun: string): BakimVerisi {
  const o = v.liste.find((x) => x.id === ogeId);
  return {
    urunler: o?.bakimId ? v.urunler.map((u) => (u.id === o.bakimId ? { ...u, durum: 'var', acilis: bugun } : u)) : v.urunler,
    liste: v.liste.filter((x) => x.id !== ogeId),
  };
}

export function urunSil(v: BakimVerisi, id: string): BakimVerisi {
  return { urunler: v.urunler.filter((u) => u.id !== id), liste: v.liste.filter((x) => x.bakimId !== id) };
}

/** Yedekten gelen ya da cihazda saklanan veriyi denetler; bozuk kayıt atlanır. */
export function bakimOku(ham: unknown): BakimVerisi {
  const v = (ham ?? {}) as Partial<BakimVerisi>;
  const metin = (x: unknown): x is string => typeof x === 'string' && !!x.trim();
  const urunler = (Array.isArray(v.urunler) ? v.urunler : []).filter(
    (u) => !!u && metin(u.id) && (metin(u.ad) || !!bakimTuru(u.tur)) && BAKIM_DURUMLARI.includes(u.durum),
  );
  const idler = new Set(urunler.map((u) => u.id));
  const liste = (Array.isArray(v.liste) ? v.liste : []).filter(
    (o) => !!o && metin(o.id) && (o.bakimId ? idler.has(o.bakimId) : metin(o.ad) || (!!o.parca && metin(o.parca.altKategori))),
  );
  // Yedekten gelen bağlantı yalnız http(s) olabilir
  return { urunler, liste: liste.map((o) => (o.adres === undefined || adresGuvenli(o.adres) ? o : { ...o, adres: undefined })) };
}

/** Yedekteki kayıtlardan cihazda olmayanlar eklenir. */
export function bakimBirlestir(eski: BakimVerisi, gelen: BakimVerisi): BakimVerisi {
  const u = new Set(eski.urunler.map((x) => x.id));
  const l = new Set(eski.liste.map((x) => x.id));
  const yeniUrunler = gelen.urunler.filter((x) => !u.has(x.id));
  const yeni = new Set(yeniUrunler.map((x) => x.id));
  return {
    urunler: [...eski.urunler, ...yeniUrunler],
    // Cihazdaki ürünün listesi cihazdaki duruma göredir: yedekteki eski kaydı onu geri getirmez
    liste: [...eski.liste, ...gelen.liste.filter((x) => !l.has(x.id) && (!x.bakimId || yeni.has(x.bakimId)))],
  };
}

/** Mağazaların kendi arama sayfası (adresler 27 Aralık 2026'da denendi). Sepet, fiyat ve stok orada. */
export function bakimMagazalari(aranan: string): { ad: string; adres: string }[] {
  const q = encodeURIComponent(aranan);
  return [
    { ad: 'Gratis', adres: `https://www.gratis.com/search?q=${q}` },
    { ad: 'Watsons', adres: `https://www.watsons.com.tr/search/${q}` },
    { ad: 'Rossmann', adres: `https://www.rossmann.com.tr/catalogsearch/result/?q=${q}` },
    { ad: 'Trendyol', adres: `https://www.trendyol.com/sr?q=${q}` },
  ];
}
