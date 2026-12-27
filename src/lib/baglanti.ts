// Yapıştırılan ürün bağlantısından ya da paylaşım metninden tür, renk, kumaş ve desen okur.
// Mağaza sayfası AÇILMAZ, veri çekilmez: yalnız bağlantının kendi yazısına bakılır. Bulunamayanı kullanıcı seçer.

export interface BaglantiBilgisi {
  adres?: string;
  magaza?: string;
  ad?: string; // bağlantıda ya da metinde yazan ürün adı
  kategori?: string;
  altKategori?: string;
  renk?: string;
  kumas?: string;
  desen?: string;
}

const MAGAZALAR: Record<string, string> = {
  'zara.com': 'Zara', 'mango.com': 'Mango', 'hm.com': 'H&M', 'trendyol.com': 'Trendyol', 'ty.gl': 'Trendyol', 'hepsiburada.com': 'Hepsiburada', 'boyner.com.tr': 'Boyner',
  'lcw.com': 'LC Waikiki', 'defacto.com.tr': 'DeFacto', 'koton.com': 'Koton', 'mavi.com': 'Mavi', 'massimodutti.com': 'Massimo Dutti', 'bershka.com': 'Bershka', 'pullandbear.com': 'Pull&Bear',
  'stradivarius.com': 'Stradivarius', 'beymen.com': 'Beymen', 'kigili.com': 'Kiğılı', 'n11.com': 'n11', 'amazon.com.tr': 'Amazon',
};

/** kategori, tür, yazılışlar (Türkçe harfsiz, küçük). Sonuna gelen "i, si, lar" ekleri ayrıca tanınır. */
const TURLER: [string, string, string][] = [
  ['ust', 'tisort', 'tisort|t shirt|tshirt|tee'], ['ust', 'gomlek', 'gomlek|shirt'], ['ust', 'bluz', 'bluz|blouse'], ['ust', 'kazak', 'kazak|suveter|sweater|jumper'],
  ['ust', 'hirka', 'hirka|cardigan'], ['ust', 'sweatshirt', 'sweatshirt|sweat|hoodie'], ['ust', 'atlet', 'atlet|crop top'],
  ['alt', 'pantolon', 'pantolon|chino|trousers|pants'], ['alt', 'jean', 'jean|jeans|jean pantolon|kot pantolon|denim pantolon'], ['alt', 'sort', 'sort|bermuda|shorts'], ['alt', 'etek', 'etek|etegi|skirt'], ['alt', 'esofman', 'esofman|esofman alti|jogger|joggers'],
  ['tek', 'elbise', 'elbise|dress'], ['tek', 'tulum', 'tulum|jumpsuit'], ['takim', 'takim-elbise', 'takim elbise|suit'], ['takim', 'dopiyes', 'dopiyes'],
  ['tesettur', 'esarp', 'esarp'], ['tesettur', 'tunik', 'tunik'], ['tesettur', 'ferace', 'ferace'], ['tesettur', 'abaya', 'abaya'],
  ['dis', 'ceket', 'ceket|jacket|bomber'], ['dis', 'blazer', 'blazer|blazer ceket'], ['dis', 'mont', 'mont|parka|puffer'], ['dis', 'kaban', 'kaban|palto|coat'], ['dis', 'trenckot', 'trenckot|trench|trench coat'], ['dis', 'yelek', 'yelek|yelegi|vest'],
  ['ayakkabi', 'spor-ayakkabi', 'spor ayakkabi|sneaker|sneakers|kosu ayakkabisi'], ['ayakkabi', 'bot', 'bot|cizme|boots'], ['ayakkabi', 'klasik', 'klasik ayakkabi|oxford ayakkabi|derby ayakkabi'], ['ayakkabi', 'loafer', 'loafer|loafers|loafer ayakkabi|makosen'],
  ['ayakkabi', 'topuklu', 'topuklu ayakkabi|stiletto'], ['ayakkabi', 'babet', 'babet'], ['ayakkabi', 'sandalet', 'sandalet'], ['ayakkabi', 'terlik', 'terlik'],
  ['canta', 'sirt', 'sirt cantasi|backpack'], ['canta', 'omuz', 'omuz cantasi|capraz canta|canta'], ['canta', 'el', 'el cantasi'], ['canta', 'clutch', 'clutch'], ['canta', 'evrak', 'evrak cantasi|laptop cantasi'],
  ['sapka', 'sapka', 'sapka'], ['sapka', 'bere', 'bere'], ['sapka', 'kasket', 'kasket'], ['atki', 'atki', 'atki'], ['atki', 'sal', 'sal'], ['atki', 'fular', 'fular'],
  ['taki', 'kolye', 'kolye'], ['taki', 'kupe', 'kupe'], ['taki', 'bileklik', 'bileklik'], ['taki', 'yuzuk', 'yuzuk'],
  ['aksesuar', 'kemer', 'kemer|belt'], ['aksesuar', 'gozluk', 'gozluk|gozlugu'], ['aksesuar', 'saat', 'saat|kol saati'], ['aksesuar', 'kravat', 'kravat'], ['aksesuar', 'papyon', 'papyon'], ['aksesuar', 'eldiven', 'eldiven'],
];
const RENK: [string, string][] = [
  ['acik-mavi', 'acik mavi|buz mavisi|bebe mavisi|light blue'], ['lacivert', 'lacivert|navy'], ['antrasit', 'antrasit|fume|charcoal'], ['deve-tuyu', 'deve tuyu|camel'], ['siyah', 'siyah|black'], ['beyaz', 'beyaz|white'],
  ['krem', 'krem|ekru|cream|ecru'], ['bej', 'bej|vizon|beige'], ['taba', 'taba'], ['kahve', 'kahverengi|kahve|brown'], ['gri', 'gri|grey|gray'], ['mavi', 'mavi|blue|indigo'], ['haki', 'haki|khaki'], ['yesil', 'yesil|green'],
  ['bordo', 'bordo|burgundy'], ['kirmizi', 'kirmizi|red'], ['pembe', 'pembe|pudra|pink'], ['mor', 'mor|lila|purple'], ['sari', 'sari|hardal|yellow'], ['turuncu', 'turuncu|orange'], ['altin', 'altin'], ['gumus', 'gumus'],
];
const KUMAS: [string, string][] = [
  ['kasmir', 'kasmir|cashmere'], ['yun', 'yun|yunlu|kase|wool'], ['keten', 'keten|linen'], ['suet', 'suet|suede'], ['deri', 'deri|leather'], ['denim', 'denim|jean|jeans|kot'], ['kadife', 'kadife|velvet'], ['ipek', 'ipek|silk'],
  ['triko', 'triko|orgu'], ['pamuk', 'pamuk|pamuklu|cotton'], ['viskon', 'viskon'], ['polyester', 'polyester'],
];
const DESEN: [string, string][] = [['cizgili', 'cizgili|striped'], ['kareli', 'kareli|ekose|checked'], ['puantiyeli', 'puantiyeli'], ['cicekli', 'cicekli|floral'], ['hayvan', 'leopar|zebra'], ['kamuflaj', 'kamuflaj'], ['desenli', 'desenli|baskili']];

const sade = (m: string) =>
  ` ${m.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()} `;
/** Kelimenin metindeki son yeri (bitişi) ve uzunluğu; yoksa null. */
function son(metin: string, yazilis: string): { bitis: number; uzun: number } | null {
  let r: { bitis: number; uzun: number } | null = null;
  for (const m of metin.matchAll(new RegExp(` (${yazilis})(i|u|si|su|lar|ler|lari|leri)?(?= )`, 'g'))) r = { bitis: m.index + m[0].length, uzun: m[0].length };
  return r;
}
const uzundan = (y: string) => y.split('|').sort((a, b) => b.length - a.length).join('|');
const ilk = (metin: string, liste: [string, string][]) => liste.find(([, y]) => son(metin, uzundan(y)))?.[0];

/** Türkçede asıl ad sonda gelir ("jean ceket" = ceket): en sonda biten, eşitlikte en uzun yazılış kazanır. */
function turBul(metin: string): { kategori: string; altKategori: string } | null {
  let en: { kategori: string; altKategori: string; bitis: number; uzun: number } | null = null;
  for (const [kategori, altKategori, y] of TURLER) {
    const s = son(metin, uzundan(y));
    if (s && (!en || s.bitis > en.bitis || (s.bitis === en.bitis && s.uzun > en.uzun))) en = { kategori, altKategori, ...s };
  }
  return en && { kategori: en.kategori, altKategori: en.altKategori };
}

export const adresGuvenli = (x: unknown): x is string => typeof x === 'string' && /^https?:\/\/[^\s]+$/i.test(x);
/** Adında ürün yazmayan kısa bağlantı mı (yalnız Trendyol'unki açılabiliyor). */
export const kisaBaglantiMi = (adres?: string): adres is string => !!adres && /^https:\/\/ty\.gl\//i.test(adres);
export const baglantiVarMi = (metin: string) => /https?:\/\/\S+/i.test(metin);

export function baglantiOku(metin: string): BaglantiBilgisi {
  const ham = metin.match(/https?:\/\/[^\s"'<>]+/i)?.[0];
  const yazi = metin.replace(/https?:\/\/\S+/gi, ' ').replace(/\s+/g, ' ').trim();
  let url: URL | null = null;
  try {
    url = ham ? new URL(ham) : null;
  } catch {}
  const b: BaglantiBilgisi = {};
  let yol: string[] = [];
  if (url) {
    // Takip ekleri (utm_…) atılır; ürünün rengini tutan ekler kalır
    for (const k of [...url.searchParams.keys()]) if (/^(utm_|fbclid|gclid|adjust|srsltid)/i.test(k)) url.searchParams.delete(k);
    b.adres = url.toString();
    const alan = url.hostname.toLowerCase();
    b.magaza = Object.entries(MAGAZALAR).find(([a]) => alan === a || alan.endsWith(`.${a}`))?.[1] ?? alan.replace(/^www\./, '');
    yol = url.pathname.split('/').map((p) => {
      try {
        return decodeURIComponent(p);
      } catch {
        return p;
      }
    }).map((p) => p.replace(/\.html?$/i, '').replace(/-+p-?[a-z]*\d+$/i, '').replace(/[-_]+/g, ' ').trim());
  }
  // Ürün adı: metinde yazıyorsa o, yoksa adresin en çok kelimeli bölümü
  const bolum = yol.filter((p) => /[a-zçğıöşü]{3}/i.test(p) && p.includes(' ')).sort((x, y) => y.split(' ').length - x.split(' ').length)[0];
  const ad = (yazi.length > 2 ? yazi : bolum)?.slice(0, 90);
  if (ad) b.ad = ad.charAt(0).toLocaleUpperCase('tr') + ad.slice(1);
  const hepsi = sade([...yol, yazi].join(' '));
  const tur = (ad && turBul(sade(ad))) || (bolum && turBul(sade(bolum))) || turBul(hepsi);
  if (tur) Object.assign(b, tur);
  const urun = ad ? sade(`${bolum ?? ''} ${ad}`) : hepsi; // marka bölümü ("mavi") renk sanılmasın
  b.renk = ilk(urun, RENK);
  b.kumas = ilk(urun, KUMAS);
  b.desen = ilk(urun, DESEN);
  return b;
}
