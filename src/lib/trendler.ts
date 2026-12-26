// Sezon trendleri: tek kaynak. Uygulama ("Bu sezonun notları", kombinlerdeki İlham satırı) ve Worker (stilistin trend
// raporu) aynı listeyi kullanır; değişince hem `./yayinla.sh` hem `worker/` içinde `npm run deploy` gerekir.
// Kural: her trend, okunup doğrulanmış en az bir yazıya dayanır (26 Aralık 2026). Yazılar özetlenir, metni kopyalanmaz.
// Bu dosya Worker'da da derlenir: React ya da uygulama modülü içe aktarma.

export type Sezon = 'kis' | 'yaz';
type Metin = { tr: string; en: string };

export interface Kaynak {
  yayin: string;
  baslik: string;
  tarih: Metin;
  adres: string;
}

export const KAYNAKLAR = {
  numero: {
    yayin: 'Numéro', baslik: '11 trends spotted at the Fall/Winter 2026-2027 Men’s Fashion Week', tarih: { tr: 'Şubat 2026', en: 'February 2026' },
    adres: 'https://numero.com/en/fashion/fashion-week-en/11-trends-spotted-at-the-fall-winter-2026-2027-mens-fashion-week/',
  },
  hypebeastKis: {
    yayin: 'Hypebeast', baslik: 'RIP Quiet Luxury: FW26 Wants to Be Seen', tarih: { tr: 'Mart 2026', en: 'March 2026' },
    adres: 'https://hypebeast.com/2026/3/rip-quiet-luxury-fw26-runway-fall-2026-trends',
  },
  out: {
    yayin: 'Out', baslik: 'See the runway menswear trends for fall/winter 2026', tarih: { tr: 'Mart 2026', en: 'March 2026' },
    adres: 'https://www.out.com/fashion/menswear-trends-fall-winter-2026',
  },
  rmrs: {
    yayin: 'Real Men Real Style', baslik: 'Men’s Fall 2026 Trend Forecast', tarih: { tr: 'Kasım 2026', en: 'November 2026' },
    adres: 'https://www.realmenrealstyle.com/mens-fall-2026-trend-forecast/',
  },
  hypebeastYaz: {
    yayin: 'Hypebeast', baslik: 'The SS27 Trends: What Comes After Fashion’s Hottest Season Ever?', tarih: { tr: 'Temmuz 2026', en: 'July 2026' },
    adres: 'https://hypebeast.com/2026/7/ss27-mens-trends-runway-spring-summer-2027-menswear-info',
  },
  marangoni: {
    yayin: 'Istituto Marangoni', baslik: 'Slim menswear is back: The 5 trends that defined Milan Fashion Week SS27', tarih: { tr: 'Haziran 2026', en: 'June 2026' },
    adres: 'https://www.istitutomarangoni.com/en/maze35/community/milan-fashion-week-ss27-menswear-trends',
  },
  outlook: {
    yayin: 'Outlook Luxe', baslik: 'Why the Colorful Preppy Look Is SS27’s Biggest Menswear Trend', tarih: { tr: 'Temmuz 2026', en: 'July 2026' },
    adres: 'https://luxe.outlookindia.com/amp/story/fashion-beauty/couture/why-the-colorful-preppy-look-is-ss27s-biggest-menswear-trend',
  },
  wwwPodyum: {
    yayin: 'Who What Wear', baslik: '9 Trends Set to Define Spring 2027 Fashion', tarih: { tr: 'Ekim 2026', en: 'October 2026' },
    adres: 'https://www.whowhatwear.com/fashion/runway/fashion-week-trends-spring-summer-2027',
  },
  wwwRapor: {
    yayin: 'Who What Wear', baslik: 'The Spring/Summer 2027 Report: 12 Major Trends', tarih: { tr: 'Aralık 2026', en: 'December 2026' },
    adres: 'https://www.whowhatwear.com/fashion/trends/spring-summer-2027-fashion-trends',
  },
  impression: {
    yayin: 'The Impression', baslik: 'The Spring 2027 Trend Report: Fashion’s New Directions', tarih: { tr: 'İlkbahar 2027 raporu', en: 'Spring 2027 report' },
    adres: 'https://theimpression.com/the-spring-2027-collections-trend-forecast/',
  },
} satisfies Record<string, Kaynak>;

/** Bir parçanın trendi gerçekten taşıması için etiketlerinin uyması gereken alanlar (alanlar arası VE, alan içi VEYA). */
interface Kosul {
  renk?: string[];
  desen?: string[];
  kumas?: string[];
  tur?: string[]; // alt kategori
  kalip?: string[];
  enAzKalinlik?: number;
}

export interface Trend {
  id: string;
  sezon: Sezon;
  ad: Metin;
  metin: Metin;
  kaynaklar: (keyof typeof KAYNAKLAR)[];
  yalnizKadin?: boolean;
  /** Yoksa etiketlerden anlaşılamaz: yalnız sezon notlarında görünür, stiliste gönderilmez. */
  kosul?: Kosul;
}

export const SEZON_ADI: Record<Sezon, Metin> = {
  kis: { tr: 'Sonbahar / Kış 2026-27', en: 'Autumn / Winter 2026-27' },
  yaz: { tr: 'İlkbahar / Yaz 2027', en: 'Spring / Summer 2027' },
};

const GIYSI = ['tisort', 'gomlek', 'bluz', 'kazak', 'hirka', 'sweatshirt', 'pantolon', 'sort', 'etek', 'elbise', 'tunik', 'takim-elbise', 'ceket', 'blazer', 'mont', 'kaban', 'trenckot', 'yelek'];

export const TRENDLER: Trend[] = [
  {
    id: 'kirmizi', sezon: 'kis', kaynaklar: ['numero', 'hypebeastKis', 'out'], kosul: { renk: ['kirmizi'] },
    ad: { tr: 'Tek kırmızı vurgu', en: 'One red accent' },
    metin: {
      tr: 'Kahve ve bordo döneminin ardından sezonun rengi kırmızı. Çoğu zaman tek parçada: mont, blazer ya da kaban.',
      en: 'After the brown and burgundy era, red is the colour of the season, usually in a single piece: a puffer, blazer or coat.',
    },
  },
  {
    id: 'ekose', sezon: 'kis', kaynaklar: ['numero'], kosul: { desen: ['kareli'], tur: ['kaban', 'mont', 'ceket', 'blazer', 'trenckot', 'takim-elbise'] },
    ad: { tr: 'Büyük ekose', en: 'Oversized checks' },
    metin: {
      tr: 'Kareler büyüdü, kontrast arttı; en çok kaban ve takımlarda.',
      en: 'Checks are larger and higher in contrast, mostly on coats and suits.',
    },
  },
  {
    id: 'duz-palto', sezon: 'kis', kaynaklar: ['numero'], kosul: { tur: ['kaban'], desen: ['duz'] },
    ad: { tr: 'Sade uzun palto', en: 'The plain long coat' },
    metin: {
      tr: 'Klasiğe dönüş: düz uzun palto, sakin renkte gömlek, ince siluet.',
      en: 'A return to the classics: plain long coats, understated shirts, a slim line.',
    },
  },
  {
    id: 'deri', sezon: 'kis', kaynaklar: ['numero', 'hypebeastKis'],
    kosul: { kumas: ['deri'], tur: ['ceket', 'blazer', 'mont', 'kaban', 'trenckot', 'yelek', 'pantolon', 'etek', 'elbise', 'gomlek'] },
    ad: { tr: 'Deri giysiler', en: 'Leather clothing' },
    metin: {
      tr: 'Baştan aşağı deri görünümler ve yaşanmış, eskitilmiş deri paltolar.',
      en: 'Head-to-toe leather looks and worn-in, patinated leather coats.',
    },
  },
  {
    id: 'kahve', sezon: 'kis', kaynaklar: ['rmrs'], kosul: { renk: ['kahve'] },
    ad: { tr: 'Çikolata kahvesi', en: 'Chocolate brown' },
    metin: {
      tr: 'Günlük giyimde lacivertin yerine derin, sıcak kahverengi.',
      en: 'Deep, warm brown in place of navy for everyday dressing.',
    },
  },
  {
    id: 'kalin-triko', sezon: 'kis', kaynaklar: ['rmrs'], kosul: { tur: ['kazak', 'hirka'], enAzKalinlik: 4 },
    ad: { tr: 'Kalın, dokulu triko', en: 'Chunky knits' },
    metin: {
      tr: 'Triko artık ara katman değil, kombinin baş parçası; şal yaka hırkalar öne çıkıyor.',
      en: 'Knitwear is the statement rather than the layer; shawl-collar cardigans lead.',
    },
  },
  {
    id: 'kasket', sezon: 'kis', kaynaklar: ['out'], kosul: { tur: ['kasket'] },
    ad: { tr: 'Kasket', en: 'Newsboy caps' },
    metin: { tr: 'Podyumda şapka geri döndü; kasket de aralarında.', en: 'Hats returned to the runway; the newsboy cap is among them.' },
  },
  {
    id: 'pelus', sezon: 'kis', kaynaklar: ['numero', 'out'],
    ad: { tr: 'Peluş ve suni kürk', en: 'Faux fur' },
    metin: {
      tr: 'Bol paltolarda, geniş yakalarda, atkı ve eldiven kenarlarında.',
      en: 'On oversized coats, generous collars, stoles and glove cuffs.',
    },
  },
  {
    id: 'renkli-preppy', sezon: 'yaz', kaynaklar: ['outlook'], kosul: { renk: ['pembe', 'mor', 'sari', 'acik-mavi'], tur: GIYSI },
    ad: { tr: 'Renkli preppy', en: 'Colourful prep' },
    metin: {
      tr: 'Şerbet tonlarında polo yakalar, hafif blazerlar, omuza atılan kazaklar; pembe, lavanta, limon sarısı.',
      en: 'Polos in sorbet shades, light blazers, sweaters over the shoulders; pink, lavender and lemon.',
    },
  },
  {
    id: 'mavi', sezon: 'yaz', kaynaklar: ['hypebeastYaz', 'outlook'], kosul: { renk: ['mavi', 'acik-mavi'], tur: GIYSI },
    ad: { tr: 'Su mavileri', en: 'Aquatic blues' },
    metin: { tr: 'Turkuazdan gök mavisine, elektrik maviye kadar mavinin her tonu.', en: 'Every blue from turquoise to sky to electric.' },
  },
  {
    id: 'keten', sezon: 'yaz', kaynaklar: ['marangoni', 'hypebeastYaz'], kosul: { kumas: ['keten'] },
    ad: { tr: 'Keten ve solmuş tonlar', en: 'Linen and sun-faded tones' },
    metin: {
      tr: 'Sahil havasında rahat lüks: hafif gömlekler, keten dokular, güneşte solmuş renkler.',
      en: 'Easy coastal luxury: light shirts, linen textures, sun-faded colour.',
    },
  },
  {
    id: 'ince-siluet', sezon: 'yaz', kaynaklar: ['marangoni'], kosul: { kalip: ['dar'], tur: GIYSI.concat('jean') },
    ad: { tr: 'İnce siluet', en: 'The slim line' },
    metin: { tr: 'Bol kesimlerden sonra dar jean ve vücuda yakın ceketler geri geldi.', en: 'Skinny jeans and closer-fitting jackets are back.' },
  },
  {
    id: 'turuncu', sezon: 'yaz', kaynaklar: ['hypebeastYaz'], kosul: { renk: ['turuncu'] },
    ad: { tr: 'Turuncu', en: 'Orange' },
    metin: { tr: 'Kan portakalı, mandalina ve pas tonları.', en: 'Blood orange, tangerine and rust.' },
  },
  {
    id: 'yesil', sezon: 'yaz', kaynaklar: ['wwwRapor'], kosul: { renk: ['yesil', 'haki'] },
    ad: { tr: 'Toprağa yakın yeşiller', en: 'Grounded greens' },
    metin: { tr: 'Haki, yosun ve zeytin; araya limon yeşili.', en: 'Khaki, moss and olive, with lime accents.' },
  },
  {
    id: 'cizgi', sezon: 'yaz', kaynaklar: ['impression', 'outlook'], kosul: { desen: ['cizgili'] },
    ad: { tr: 'Çizgiler', en: 'Stripes' },
    metin: { tr: 'Siyah beyaz, canlı renkli ya da trikoda; başka desenle karıştırılabiliyor.', en: 'Black and white, in brights or on knits, sometimes mixed with other prints.' },
  },
  {
    id: 'cicek', sezon: 'yaz', kaynaklar: ['wwwPodyum', 'wwwRapor'], yalnizKadin: true, kosul: { desen: ['cicekli'] },
    ad: { tr: 'Çiçekler', en: 'Florals' },
    metin: { tr: 'Gösterişli çiçek baskıları ve işlemeleri.', en: 'Loud floral prints and flower embellishment.' },
  },
  {
    id: 'etek', sezon: 'yaz', kaynaklar: ['wwwPodyum', 'impression'], yalnizKadin: true, kosul: { tur: ['etek'] },
    ad: { tr: 'Etek sezonu', en: 'Season of the skirt' },
    metin: { tr: 'Etek, kombinin temel parçası; miniden kalem kesime.', en: 'The skirt as the base of the look, from mini to pencil.' },
  },
  {
    id: 'el-isi', sezon: 'yaz', kaynaklar: ['wwwPodyum', 'impression'], yalnizKadin: true,
    ad: { tr: 'El işi ve tığ', en: 'Craft and crochet' },
    metin: { tr: 'Tığ etekler, ajurlu bluzlar, elde yapılmış hissi veren trikolar.', en: 'Crochet skirts, open-work blouses, knits that look handmade.' },
  },
];

interface Etiketli {
  altKategori: string;
  renk?: string;
  ikinciRenk?: string;
  desen?: string;
  kumas?: string;
  kalip?: string;
  sicaklik: number;
}

const icinde = (liste: string[] | undefined, ...degerler: (string | undefined)[]) => !liste || degerler.some((d) => !!d && liste.includes(d));

/** Parça bu trendi etiketleriyle gerçekten taşıyor mu? (Stilistin trend iddiası bununla denetlenir.) */
export function trendeUyarMi(t: Trend, p: Etiketli): boolean {
  const k = t.kosul;
  if (!k) return false;
  return (
    icinde(k.renk, p.renk, p.ikinciRenk) &&
    icinde(k.desen, p.desen ?? 'duz') &&
    icinde(k.kumas, p.kumas) &&
    icinde(k.tur, p.altKategori) &&
    icinde(k.kalip, p.kalip) &&
    p.sicaklik >= (k.enAzKalinlik ?? 0)
  );
}

export const trendBul = (id: string | undefined) => TRENDLER.find((t) => t.id === id);

/** Eylül–Şubat arası kış, Mart–Ağustos arası yaz sezonu. */
export const suankiSezon = (d = new Date()): Sezon => (d.getMonth() >= 8 || d.getMonth() <= 1 ? 'kis' : 'yaz');
