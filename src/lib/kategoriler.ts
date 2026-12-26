// Ana ve alt kategoriler. "cinsiyet" işaretli olanlar o profilde öne çıkar,
// diğer profilde listenin sonuna düşer (gizlenmez; herkes hepsini seçebilir).
import type { Dil } from '@/i18n';

export type Cinsiyet = 'kadin' | 'erkek';
type Ad = Record<Dil, string>;

export interface AltKategori {
  id: string;
  ad: Ad;
  cinsiyet?: Cinsiyet;
}

export interface Kategori {
  id: string;
  ad: Ad;
  kisa: Ad; // sekmelerde görünen kısa ad
  cinsiyet?: Cinsiyet;
  tesettur?: boolean; // tesettür modunda öne çıkar, kapalıyken sona düşer
  alt: AltKategori[];
}

const a = (tr: string, en: string): Ad => ({ tr, en });

export const KATEGORILER: Kategori[] = [
  {
    id: 'ust', ad: a('Üst Giyim', 'Tops'), kisa: a('Üst', 'Tops'),
    alt: [
      { id: 'tisort', ad: a('Tişört', 'T-shirt') },
      { id: 'gomlek', ad: a('Gömlek', 'Shirt') },
      { id: 'bluz', ad: a('Bluz', 'Blouse'), cinsiyet: 'kadin' },
      { id: 'kazak', ad: a('Kazak', 'Sweater') },
      { id: 'hirka', ad: a('Hırka', 'Cardigan') },
      { id: 'sweatshirt', ad: a('Sweatshirt', 'Sweatshirt') },
      { id: 'atlet', ad: a('Atlet / Crop', 'Tank / Crop'), cinsiyet: 'kadin' },
    ],
  },
  {
    id: 'alt', ad: a('Alt Giyim', 'Bottoms'), kisa: a('Alt', 'Bottoms'),
    alt: [
      { id: 'pantolon', ad: a('Pantolon', 'Trousers') },
      { id: 'jean', ad: a('Jean', 'Jeans') },
      { id: 'sort', ad: a('Şort', 'Shorts') },
      { id: 'etek', ad: a('Etek', 'Skirt'), cinsiyet: 'kadin' },
      { id: 'esofman', ad: a('Eşofman altı', 'Joggers') },
    ],
  },
  {
    id: 'tek', ad: a('Tek Parça', 'One-piece'), kisa: a('Elbise', 'Dresses'), cinsiyet: 'kadin',
    alt: [
      { id: 'elbise', ad: a('Elbise', 'Dress'), cinsiyet: 'kadin' },
      { id: 'tulum', ad: a('Tulum', 'Jumpsuit') },
    ],
  },
  {
    id: 'takim', ad: a('Takım', 'Suits'), kisa: a('Takım', 'Suits'),
    alt: [
      { id: 'takim-elbise', ad: a('Takım elbise', 'Suit'), cinsiyet: 'erkek' },
      { id: 'dopiyes', ad: a('Döpiyes', 'Two-piece'), cinsiyet: 'kadin' },
    ],
  },
  {
    id: 'tesettur', ad: a('Tesettür', 'Modest wear'), kisa: a('Tesettür', 'Modest'), tesettur: true,
    alt: [
      { id: 'esarp', ad: a('Eşarp', 'Headscarf') },
      { id: 'sal-ortu', ad: a('Şal (başörtüsü)', 'Hijab shawl') },
      { id: 'bone', ad: a('Bone', 'Underscarf') },
      { id: 'tunik', ad: a('Tunik', 'Tunic') },
      { id: 'ferace', ad: a('Ferace', 'Ferace coat') },
      { id: 'kap', ad: a('Kap', 'Cape coat') },
      { id: 'abaya', ad: a('Abaya', 'Abaya') },
    ],
  },
  {
    id: 'dis', ad: a('Dış Giyim', 'Outerwear'), kisa: a('Dış Giyim', 'Outerwear'),
    alt: [
      { id: 'ceket', ad: a('Ceket', 'Jacket') },
      { id: 'blazer', ad: a('Blazer', 'Blazer') },
      { id: 'mont', ad: a('Mont', 'Puffer / Parka') },
      { id: 'kaban', ad: a('Kaban', 'Coat') },
      { id: 'trenckot', ad: a('Trençkot', 'Trench coat') },
      { id: 'yelek', ad: a('Yelek', 'Vest') },
    ],
  },
  {
    id: 'ayakkabi', ad: a('Ayakkabı', 'Shoes'), kisa: a('Ayakkabı', 'Shoes'),
    alt: [
      { id: 'spor-ayakkabi', ad: a('Spor ayakkabı', 'Sneakers') },
      { id: 'bot', ad: a('Bot', 'Boots') },
      { id: 'klasik', ad: a('Klasik', 'Dress shoes'), cinsiyet: 'erkek' },
      { id: 'loafer', ad: a('Loafer', 'Loafers') },
      { id: 'topuklu', ad: a('Topuklu', 'Heels'), cinsiyet: 'kadin' },
      { id: 'babet', ad: a('Babet', 'Flats'), cinsiyet: 'kadin' },
      { id: 'sandalet', ad: a('Sandalet', 'Sandals') },
      { id: 'terlik', ad: a('Terlik', 'Slides') },
    ],
  },
  {
    id: 'canta', ad: a('Çanta', 'Bags'), kisa: a('Çanta', 'Bags'),
    alt: [
      { id: 'sirt', ad: a('Sırt çantası', 'Backpack') },
      { id: 'omuz', ad: a('Omuz çantası', 'Shoulder bag') },
      { id: 'el', ad: a('El çantası', 'Handbag'), cinsiyet: 'kadin' },
      { id: 'clutch', ad: a('Clutch', 'Clutch'), cinsiyet: 'kadin' },
      { id: 'evrak', ad: a('Evrak çantası', 'Briefcase') },
    ],
  },
  {
    id: 'sapka', ad: a('Şapka & Bere', 'Hats'), kisa: a('Şapka', 'Hats'),
    alt: [
      { id: 'sapka', ad: a('Şapka', 'Hat') },
      { id: 'bere', ad: a('Bere', 'Beanie') },
      { id: 'kasket', ad: a('Kasket', 'Flat cap') },
    ],
  },
  {
    id: 'atki', ad: a('Atkı & Şal', 'Scarves'), kisa: a('Atkı', 'Scarves'),
    alt: [
      { id: 'atki', ad: a('Atkı', 'Scarf') },
      { id: 'sal', ad: a('Şal', 'Shawl') },
      { id: 'fular', ad: a('Fular', 'Neckerchief'), cinsiyet: 'kadin' },
    ],
  },
  {
    id: 'taki', ad: a('Takı', 'Jewelry'), kisa: a('Takı', 'Jewelry'),
    alt: [
      { id: 'kolye', ad: a('Kolye', 'Necklace') },
      { id: 'kupe', ad: a('Küpe', 'Earrings'), cinsiyet: 'kadin' },
      { id: 'bileklik', ad: a('Bileklik', 'Bracelet') },
      { id: 'yuzuk', ad: a('Yüzük', 'Ring') },
      { id: 'bros', ad: a('Broş', 'Brooch') },
    ],
  },
  {
    id: 'aksesuar', ad: a('Aksesuar', 'Accessories'), kisa: a('Aksesuar', 'Accessories'),
    alt: [
      { id: 'kemer', ad: a('Kemer', 'Belt') },
      { id: 'gozluk', ad: a('Gözlük', 'Sunglasses') },
      { id: 'saat', ad: a('Saat', 'Watch') },
      { id: 'kravat', ad: a('Kravat', 'Tie'), cinsiyet: 'erkek' },
      { id: 'papyon', ad: a('Papyon', 'Bow tie'), cinsiyet: 'erkek' },
      { id: 'eldiven', ad: a('Eldiven', 'Gloves') },
    ],
  },
  {
    // Kombine parça olarak girmez (lib/tarz.ts uygunluk); koku önerisi ayrıca kurulacak.
    id: 'parfum', ad: a('Parfüm', 'Fragrance'), kisa: a('Parfüm', 'Fragrance'),
    alt: [
      { id: 'parfum', ad: a('Parfüm', 'Fragrance') },
      { id: 'kolonya', ad: a('Kolonya', 'Cologne') },
    ],
  },
  {
    id: 'spor', ad: a('Spor', 'Activewear'), kisa: a('Spor', 'Active'),
    alt: [
      { id: 'tayt', ad: a('Tayt', 'Leggings') },
      { id: 'spor-ustu', ad: a('Spor üstü', 'Sports top') },
      { id: 'spor-sortu', ad: a('Spor şortu', 'Sports shorts') },
    ],
  },
  {
    // Yalnız "Ev" etkinliğinde önerilir (Tarz Yap kuralı); dışarı kombinlerine girmez.
    id: 'ev', ad: a('Ev & Pijama', 'Loungewear'), kisa: a('Ev', 'Lounge'),
    alt: [
      { id: 'pijama-takimi', ad: a('Pijama takımı', 'Pyjama set') },
      { id: 'ev-ustu', ad: a('Ev üstü', 'Lounge top') },
      { id: 'ev-alti', ad: a('Ev altı', 'Lounge pants') },
      { id: 'sabahlik', ad: a('Sabahlık', 'Robe') },
    ],
  },
];

// Profile göre sıralama: diğer cinsiyete özel olanlar sona düşer, gerisi sırasını korur.
function sirala<T extends { cinsiyet?: Cinsiyet }>(liste: T[], cinsiyet: Cinsiyet | null): T[] {
  if (!cinsiyet) return liste;
  const uygun = liste.filter((x) => !x.cinsiyet || x.cinsiyet === cinsiyet);
  const diger = liste.filter((x) => x.cinsiyet && x.cinsiyet !== cinsiyet);
  return [...uygun, ...diger];
}

export function kategorileriSirala(cinsiyet: Cinsiyet | null, tesettur = false): Kategori[] {
  let liste = sirala(KATEGORILER, cinsiyet);
  // Tesettür modunda tesettür kategorisi üst giyimden hemen sonra, kapalıyken en sonda
  const tes = liste.filter((k) => k.tesettur);
  liste = liste.filter((k) => !k.tesettur);
  if (tesettur) liste.splice(Math.min(1, liste.length), 0, ...tes);
  else liste.push(...tes);
  return liste.map((k) => ({ ...k, alt: sirala(k.alt, cinsiyet) }));
}

export function kategoriBul(id: string): Kategori | undefined {
  return KATEGORILER.find((k) => k.id === id);
}

export function altKategoriBul(kategoriId: string, altId: string): AltKategori | undefined {
  return kategoriBul(kategoriId)?.alt.find((x) => x.id === altId);
}

/** Tahminde önerilebilir mi: diğer cinsiyete özel türler ve tesettür kapalıyken tesettür kategorisi elenir. */
export function profileUygun(kategoriId: string, altId: string, cinsiyet: Cinsiyet | null, tesettur: boolean): boolean {
  const kat = kategoriBul(kategoriId);
  const alt = kat?.alt.find((x) => x.id === altId);
  if (!kat || !alt) return false;
  if (kat.tesettur && !tesettur) return false;
  if (cinsiyet && ((kat.cinsiyet && kat.cinsiyet !== cinsiyet) || (alt.cinsiyet && alt.cinsiyet !== cinsiyet))) return false;
  return true;
}
