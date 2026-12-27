// Sezon trendleri: tek kaynak. Uygulama ("Bu sezonun notları", kombinlerdeki İlham satırı) ve Worker (stilistin trend
// raporu) aynı listeyi kullanır; değişince hem `./yayinla.sh` hem `worker/` içinde `npm run deploy` gerekir.
// Kural: her trend, okunup doğrulanmış en az bir yazıya dayanır (27 Aralık 2026). Yazılar özetlenir, metni kopyalanmaz.
// Bu dosya Worker'da da derlenir: React ya da uygulama modülü içe aktarma.

export type Sezon = 'kis' | 'yaz';
type Metin = { tr: string; en: string };
export type Kime = 'erkek' | 'kadin';

export interface Kaynak {
  yayin: string;
  baslik: string;
  tarih: Metin;
  adres: string;
  dil?: 'tr'; // yoksa İngilizce
  kime?: Kime; // yalnız kadın ya da erkek modası yazan kaynak
}

export const KAYNAKLAR = {
  vogueTr: {
    dil: 'tr', kime: 'kadin', yayin: 'Vogue Türkiye', baslik: '2026-27 Kış Sezonunun Öne Çıkan 6 Palto Trendi', tarih: { tr: 'Kasım 2026', en: 'November 2026' },
    adres: 'https://vogue.com.tr/trend/2026-27-kis-sezonunun-one-cikan-6-palto-trendi',
  },
  gqKaban: {
    dil: 'tr', kime: 'erkek', yayin: 'GQ Türkiye', baslik: 'Bu Kış Giymeniz Gereken 5 Kaban ve Mont Modeli', tarih: { tr: 'Aralık 2026', en: 'December 2026' },
    adres: 'https://gq.com.tr/2026-2027-kis-erkek-kaban-ve-mont-trendleri',
  },
  oggustoErkek: {
    dil: 'tr', kime: 'erkek', yayin: 'Oggusto', baslik: '2026/27 Sonbahar-Kış Erkek Modasında Öne Çıkan Trendler', tarih: { tr: 'Eylül 2026', en: 'September 2026' },
    adres: 'https://www.oggusto.com/gentlemen/erkek-modasi/sonbahar-erkek-modasi',
  },
  hurriyet: {
    dil: 'tr', kime: 'erkek', yayin: 'Hürriyet Cumartesi', baslik: 'Pantolonlar bol, ceketler omuzdan düşüyor', tarih: { tr: 'Ocak 2026', en: 'January 2026' },
    adres: 'https://www.hurriyet.com.tr/kelebek/hurriyet-cumartesi/pantolonlar-bol-ceketler-omuzdan-dusuyor-43096733',
  },
  esquire: {
    dil: 'tr', kime: 'erkek', yayin: 'Esquire Türkiye', baslik: 'İlkbahar Yaz 2027 Sezonu Trend Raporu', tarih: { tr: 'Temmuz 2026', en: 'July 2026' },
    adres: 'https://esquire.com.tr/ilkbahar-yaz-2027-sezonu-trend-raporu/',
  },
  oggustoKis: {
    dil: 'tr', kime: 'kadin', yayin: 'Oggusto', baslik: 'Sonbahar/Kış 2026-27 Sezonundan Bilmeniz Gereken 7 Moda Trendi', tarih: { tr: 'Ağustos 2026', en: 'August 2026' },
    adres: 'https://www.oggusto.com/moda/moda-trendleri/sonbahar-kis-moda-trendleri-2',
  },
  oggustoYaz: {
    dil: 'tr', kime: 'kadin', yayin: 'Oggusto', baslik: 'İlkbahar/Yaz 2027 Moda Trendleri: Dört Moda Haftasından Aklımızda Kalan 10 Trend', tarih: { tr: 'Ekim 2026', en: 'October 2026' },
    adres: 'https://www.oggusto.com/moda/2027-ilkbahar-yaz-moda-trendleri',
  },
  numero: {
    kime: 'erkek', yayin: 'Numéro', baslik: '11 trends spotted at the Fall/Winter 2026-2027 Men’s Fashion Week', tarih: { tr: 'Şubat 2026', en: 'February 2026' },
    adres: 'https://numero.com/en/fashion/fashion-week-en/11-trends-spotted-at-the-fall-winter-2026-2027-mens-fashion-week/',
  },
  hypebeastKis: {
    kime: 'erkek', yayin: 'Hypebeast', baslik: 'RIP Quiet Luxury: FW26 Wants to Be Seen', tarih: { tr: 'Mart 2026', en: 'March 2026' },
    adres: 'https://hypebeast.com/2026/3/rip-quiet-luxury-fw26-runway-fall-2026-trends',
  },
  out: {
    kime: 'erkek', yayin: 'Out', baslik: 'See the runway menswear trends for fall/winter 2026', tarih: { tr: 'Mart 2026', en: 'March 2026' },
    adres: 'https://www.out.com/fashion/menswear-trends-fall-winter-2026',
  },
  rmrs: {
    kime: 'erkek', yayin: 'Real Men Real Style', baslik: 'Men’s Fall 2026 Trend Forecast', tarih: { tr: 'Kasım 2026', en: 'November 2026' },
    adres: 'https://www.realmenrealstyle.com/mens-fall-2026-trend-forecast/',
  },
  hypebeastYaz: {
    kime: 'erkek', yayin: 'Hypebeast', baslik: 'The SS27 Trends: What Comes After Fashion’s Hottest Season Ever?', tarih: { tr: 'Temmuz 2026', en: 'July 2026' },
    adres: 'https://hypebeast.com/2026/7/ss27-mens-trends-runway-spring-summer-2027-menswear-info',
  },
  marangoni: {
    kime: 'erkek', yayin: 'Istituto Marangoni', baslik: 'Slim menswear is back: The 5 trends that defined Milan Fashion Week SS27', tarih: { tr: 'Haziran 2026', en: 'June 2026' },
    adres: 'https://www.istitutomarangoni.com/en/maze35/community/milan-fashion-week-ss27-menswear-trends',
  },
  outlook: {
    kime: 'erkek', yayin: 'Outlook Luxe', baslik: 'Why the Colorful Preppy Look Is SS27’s Biggest Menswear Trend', tarih: { tr: 'Temmuz 2026', en: 'July 2026' },
    adres: 'https://luxe.outlookindia.com/amp/story/fashion-beauty/couture/why-the-colorful-preppy-look-is-ss27s-biggest-menswear-trend',
  },
  wwwPodyum: {
    kime: 'kadin', yayin: 'Who What Wear', baslik: '9 Trends Set to Define Spring 2027 Fashion', tarih: { tr: 'Ekim 2026', en: 'October 2026' },
    adres: 'https://www.whowhatwear.com/fashion/runway/fashion-week-trends-spring-summer-2027',
  },
  wwwRapor: {
    kime: 'kadin', yayin: 'Who What Wear', baslik: 'The Spring/Summer 2027 Report: 12 Major Trends', tarih: { tr: 'Aralık 2026', en: 'December 2026' },
    adres: 'https://www.whowhatwear.com/fashion/trends/spring-summer-2027-fashion-trends',
  },
  impression: {
    kime: 'kadin', yayin: 'The Impression', baslik: 'The Spring 2027 Trend Report: Fashion’s New Directions', tarih: { tr: 'İlkbahar 2027 raporu', en: 'Spring 2027 report' },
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
  /** Yazının bu trendi anlatan bölümü: '#kimlik' ya da bölüm başlığı. Bağlantı doğrudan oraya iner; başlık değişirse sayfanın başı açılır. */
  bolumler?: Partial<Record<keyof typeof KAYNAKLAR, string>>;
  kime?: Kime; // yoksa ikisi de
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
    id: 'kirmizi', sezon: 'kis', kaynaklar: ['oggustoErkek', 'gqKaban', 'hurriyet', 'oggustoKis', 'numero', 'hypebeastKis', 'out'], kosul: { renk: ['kirmizi'] },
    bolumler: { oggustoErkek: '#Aci_Biber_Kirmizisi', gqKaban: 'Sıcak Tonlardaki Kaban ve Montlar' },
    ad: { tr: 'Tek kırmızı vurgu', en: 'One red accent' },
    metin: {
      tr: 'Kahve ve bordo döneminin ardından sezonun rengi kırmızı. Çoğu zaman tek parçada: mont, blazer ya da kaban.',
      en: 'After the brown and burgundy era, red is the colour of the season, usually in a single piece: a puffer, blazer or coat.',
    },
  },
  {
    id: 'ekose', sezon: 'kis', kaynaklar: ['oggustoErkek', 'oggustoKis', 'numero'], kosul: { desen: ['kareli'], tur: ['kaban', 'mont', 'ceket', 'blazer', 'trenckot', 'takim-elbise'] },
    bolumler: { oggustoErkek: '#Koklu_Bir_Klasik:_Ekose' },
    ad: { tr: 'Büyük ekose', en: 'Oversized checks' },
    metin: {
      tr: 'Kareler büyüdü, kontrast arttı; en çok kaban ve takımlarda.',
      en: 'Checks are larger and higher in contrast, mostly on coats and suits.',
    },
  },
  {
    id: 'duz-palto', sezon: 'kis', kaynaklar: ['gqKaban', 'vogueTr', 'numero'], kosul: { tur: ['kaban'], desen: ['duz'] },
    bolumler: { gqKaban: 'Yün Paltolar' },
    ad: { tr: 'Sade uzun palto', en: 'The plain long coat' },
    metin: {
      tr: 'Klasiğe dönüş: düz uzun palto, sakin renkte gömlek, ince siluet.',
      en: 'A return to the classics: plain long coats, understated shirts, a slim line.',
    },
  },
  {
    id: 'deri', sezon: 'kis', kaynaklar: ['oggustoErkek', 'gqKaban', 'vogueTr', 'oggustoKis', 'numero', 'hypebeastKis'],
    bolumler: { oggustoErkek: '#Uc_Boyutlu_Etki:_Kabartmali_Deriler', gqKaban: 'Deri Blouson Ceketler' },
    kosul: { kumas: ['deri'], tur: ['ceket', 'blazer', 'mont', 'kaban', 'trenckot', 'yelek', 'pantolon', 'etek', 'elbise', 'gomlek'] },
    ad: { tr: 'Deri giysiler', en: 'Leather clothing' },
    metin: {
      tr: 'Baştan aşağı deri görünümler ve yaşanmış, eskitilmiş deri paltolar.',
      en: 'Head-to-toe leather looks and worn-in, patinated leather coats.',
    },
  },
  {
    id: 'kahve', sezon: 'kis', kaynaklar: ['oggustoErkek', 'hurriyet', 'rmrs'], kime: 'erkek', kosul: { renk: ['kahve'] },
    ad: { tr: 'Çikolata kahvesi', en: 'Chocolate brown' },
    metin: {
      tr: 'Günlük giyimde lacivertin yerine derin, sıcak kahverengi.',
      en: 'Deep, warm brown in place of navy for everyday dressing.',
    },
  },
  {
    id: 'kalin-triko', sezon: 'kis', kaynaklar: ['oggustoErkek', 'rmrs'], kime: 'erkek', kosul: { tur: ['kazak', 'hirka'], enAzKalinlik: 4 },
    bolumler: { oggustoErkek: '#Zamani_Sasirtan_Retro_Trikolar' },
    ad: { tr: 'Kalın, dokulu triko', en: 'Chunky knits' },
    metin: {
      tr: 'Triko artık ara katman değil, kombinin baş parçası; şal yaka hırkalar öne çıkıyor.',
      en: 'Knitwear is the statement rather than the layer; shawl-collar cardigans lead.',
    },
  },
  {
    id: 'kasket', sezon: 'kis', kaynaklar: ['hurriyet', 'out'], kime: 'erkek', kosul: { tur: ['kasket'] },
    ad: { tr: 'Kasket', en: 'Newsboy caps' },
    metin: { tr: 'Podyumda şapka geri döndü; kasket de aralarında.', en: 'Hats returned to the runway; the newsboy cap is among them.' },
  },
  {
    id: 'pelus', sezon: 'kis', kaynaklar: ['gqKaban', 'vogueTr', 'hurriyet', 'oggustoKis', 'numero', 'out'],
    bolumler: { gqKaban: 'Hacimli (Suni) Kürkler' },
    ad: { tr: 'Peluş ve suni kürk', en: 'Faux fur' },
    metin: {
      tr: 'Bol paltolarda, geniş yakalarda, atkı ve eldiven kenarlarında.',
      en: 'On oversized coats, generous collars, stoles and glove cuffs.',
    },
  },
  {
    id: 'bol-kesim', sezon: 'kis', kaynaklar: ['hurriyet'], kime: 'erkek', kosul: { kalip: ['bol'], tur: ['pantolon', 'jean', 'ceket', 'blazer', 'takim-elbise'] },
    ad: { tr: 'Bol pantolon, düşük omuz', en: 'Wide trousers, dropped shoulders' },
    metin: {
      tr: 'Paçalar yere kadar iniyor, ceketin omzu düşüyor; altına spor ayakkabı ya da loafer.',
      en: 'Hems reach the floor and jacket shoulders drop, worn with trainers or loafers.',
    },
  },
  {
    id: 'dag-stili', sezon: 'kis', kaynaklar: ['oggustoErkek'], kime: 'erkek',
    bolumler: { oggustoErkek: '#Yuksek_Irtifa:_Dag_Stili' },
    ad: { tr: 'Dağ stili', en: 'Mountain style' },
    metin: { tr: 'Kayak kazağı, büyük atkı ve kar botu şehre indi.', en: 'Ski sweaters, big scarves and snow boots come to town.' },
  },
  {
    id: 'kadife', sezon: 'kis', kaynaklar: ['oggustoKis'], kime: 'kadin', kosul: { kumas: ['kadife'] },
    ad: { tr: 'Kadife', en: 'Velvet' },
    metin: { tr: 'Gece elbisesinde ve takımda; bordo, siyah, yeşil ve mor.', en: 'On evening dresses and suits, in burgundy, black, green and purple.' },
  },
  {
    id: 'etek-takim', sezon: 'kis', kaynaklar: ['oggustoKis'], kime: 'kadin',
    ad: { tr: 'Etek takım', en: 'The skirt suit' },
    metin: { tr: 'Yakasız ceket ve kalem etek; kareli yünden süete.', en: 'Collarless jackets with pencil skirts, from checked wool to suede.' },
  },
  {
    id: 'smokin', sezon: 'kis', kaynaklar: ['oggustoKis'], kime: 'kadin',
    ad: { tr: 'Smokin', en: 'The tuxedo' },
    metin: { tr: 'Saten yakalı ceket ve ipek pantolon; siyah beyaz ya da tek bir cesur renk.', en: 'Satin lapels and silk trousers, in black and white or one bold colour.' },
  },
  {
    id: 'guclu-omuz', sezon: 'kis', kaynaklar: ['oggustoKis'], kime: 'kadin',
    ad: { tr: 'Güçlü omuz, belirgin bel', en: 'Strong shoulders, defined waist' },
    metin: { tr: 'Heykelsi omuzlar ve belden açılan peplum kesim.', en: 'Sculpted shoulders and peplum cuts that flare from the waist.' },
  },
  {
    id: 'renkli-preppy', sezon: 'yaz', kaynaklar: ['esquire', 'outlook'], kime: 'erkek', kosul: { renk: ['pembe', 'mor', 'sari', 'acik-mavi'], tur: GIYSI },
    bolumler: { esquire: 'Soluk Pembe' },
    ad: { tr: 'Renkli preppy', en: 'Colourful prep' },
    metin: {
      tr: 'Şerbet tonlarında polo yakalar, hafif blazerlar, omuza atılan kazaklar; pembe, lavanta, limon sarısı.',
      en: 'Polos in sorbet shades, light blazers, sweaters over the shoulders; pink, lavender and lemon.',
    },
  },
  {
    id: 'mavi', sezon: 'yaz', kaynaklar: ['oggustoYaz', 'hypebeastYaz', 'outlook'], kosul: { renk: ['mavi', 'acik-mavi'], tur: GIYSI },
    ad: { tr: 'Su mavileri', en: 'Aquatic blues' },
    metin: { tr: 'Turkuazdan gök mavisine, elektrik maviye kadar mavinin her tonu.', en: 'Every blue from turquoise to sky to electric.' },
  },
  {
    id: 'keten', sezon: 'yaz', kaynaklar: ['esquire', 'marangoni', 'hypebeastYaz'], kime: 'erkek', kosul: { kumas: ['keten'] },
    ad: { tr: 'Keten ve solmuş tonlar', en: 'Linen and sun-faded tones' },
    metin: {
      tr: 'Sahil havasında rahat lüks: hafif gömlekler, keten dokular, güneşte solmuş renkler.',
      en: 'Easy coastal luxury: light shirts, linen textures, sun-faded colour.',
    },
  },
  {
    id: 'ince-siluet', sezon: 'yaz', kaynaklar: ['esquire', 'marangoni'], kime: 'erkek', kosul: { kalip: ['dar'], tur: GIYSI.concat('jean') },
    bolumler: { esquire: 'Dar Silüet Geri Dönüyor' },
    ad: { tr: 'İnce siluet', en: 'The slim line' },
    metin: { tr: 'Bol kesimlerden sonra dar jean ve vücuda yakın ceketler geri geldi.', en: 'Skinny jeans and closer-fitting jackets are back.' },
  },
  {
    id: 'turuncu', sezon: 'yaz', kaynaklar: ['hypebeastYaz'], kime: 'erkek', kosul: { renk: ['turuncu'] },
    ad: { tr: 'Turuncu', en: 'Orange' },
    metin: { tr: 'Kan portakalı, mandalina ve pas tonları.', en: 'Blood orange, tangerine and rust.' },
  },
  {
    id: 'yesil', sezon: 'yaz', kaynaklar: ['esquire', 'wwwRapor'], kosul: { renk: ['yesil', 'haki'] },
    bolumler: { esquire: 'Adaçayı Yeşili' },
    ad: { tr: 'Toprağa yakın yeşiller', en: 'Grounded greens' },
    metin: { tr: 'Haki, yosun ve zeytin; araya limon yeşili.', en: 'Khaki, moss and olive, with lime accents.' },
  },
  {
    id: 'cizgi', sezon: 'yaz', kaynaklar: ['esquire', 'oggustoYaz', 'impression', 'outlook'], kosul: { desen: ['cizgili'] },
    bolumler: { esquire: 'Çizgiler Ofisten Çıkıyor' },
    ad: { tr: 'Çizgiler', en: 'Stripes' },
    metin: { tr: 'Siyah beyaz, canlı renkli ya da trikoda; başka desenle karıştırılabiliyor.', en: 'Black and white, in brights or on knits, sometimes mixed with other prints.' },
  },
  {
    id: 'cicek', sezon: 'yaz', kaynaklar: ['oggustoYaz', 'wwwPodyum', 'wwwRapor'], kime: 'kadin', kosul: { desen: ['cicekli'] },
    ad: { tr: 'Çiçekler', en: 'Florals' },
    metin: { tr: 'Gösterişli çiçek baskıları ve işlemeleri.', en: 'Loud floral prints and flower embellishment.' },
  },
  {
    id: 'etek', sezon: 'yaz', kaynaklar: ['oggustoYaz', 'wwwPodyum', 'impression'], kime: 'kadin', kosul: { tur: ['etek'] },
    ad: { tr: 'Etek sezonu', en: 'Season of the skirt' },
    metin: { tr: 'Etek, kombinin temel parçası; miniden kalem kesime.', en: 'The skirt as the base of the look, from mini to pencil.' },
  },
  {
    id: 'el-isi', sezon: 'yaz', kaynaklar: ['oggustoYaz', 'wwwPodyum', 'impression'], kime: 'kadin',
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

/** Trend bu kişiye mi? Seçim yapılmamışsa (null) hepsi. */
export const trendUygunMu = (t: Trend, kime: Kime | null) => !t.kime || !kime || t.kime === kime;

/**
 * Gösterilecek yazılar: kişinin modasını yazanlar; Türkçe ekranda Türkçe yazı varsa yalnız onlar.
 * Hiçbiri kalmazsa liste daraltılmaz (kaynaksız trend gösterilmez).
 */
export function gosterilecekKaynaklar(liste: Kaynak[], kime: Kime | null, dil: 'tr' | 'en'): Kaynak[] {
  const benim = liste.filter((k) => !k.kime || !kime || k.kime === kime);
  const uygun = benim.length ? benim : liste;
  const turkce = dil === 'tr' ? uygun.filter((k) => k.dil === 'tr') : [];
  return turkce.length ? turkce : uygun;
}

const bolumEki = (b: string | undefined) => (!b ? '' : b.startsWith('#') ? b : `#:~:text=${encodeURIComponent(b).replace(/-/g, '%2D')}`);

export const trendKaynaklari = (t: Trend, kime: Kime | null, dil: 'tr' | 'en') =>
  gosterilecekKaynaklar(t.kaynaklar.map((k) => ({ ...KAYNAKLAR[k], adres: KAYNAKLAR[k].adres + bolumEki(t.bolumler?.[k]) })), kime, dil);
