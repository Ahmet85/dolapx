// Parfüm modası (Sezon notları > Parfüm). Kural trendler.ts ile aynı: her madde okunmuş en az bir yazıya dayanır
// (27 Aralık 2026), kendi cümlemizle özetlenir. Yazı mevsim söylemiyorsa "yil" altında durur, mevsime yazılmaz.
import type { Dil } from '@/i18n';
import type { Parca } from './gardirop';
import { parfumBilgisi } from './parfum';
import type { Kaynak, Sezon } from './trendler';

type Metin = Record<Dil, string>;
export type ParfumDonemi = Sezon | 'yil';

export const PARFUM_KAYNAKLARI = {
  indigo: {
    dil: 'tr', yayin: 'İndigo Dergisi', baslik: 'Parfüm trendleri 2027: Daha az şeker, daha fazla duman, tuz ve kontrast', tarih: { tr: 'Aralık 2026', en: 'December 2026' },
    adres: 'https://indigodergisi.com/2026/12/parfum-trendleri-2027/',
  },
  zoe: {
    yayin: 'The Zoe Report', baslik: 'The Top Fragrance Trends For Winter 2027, According To Experts', tarih: { tr: 'Kasım 2026', en: 'November 2026' },
    adres: 'https://www.thezoereport.com/beauty/winter-2027-fragrance-trends',
  },
  www: {
    yayin: 'Who What Wear', baslik: 'Frost-Covered Fragrances Are Winter 2027’s Top Trend', tarih: { tr: 'Aralık 2026', en: 'December 2026' },
    adres: 'https://www.whowhatwear.com/beauty/fragrance/frost-fragrance-trend',
  },
  wmag: {
    yayin: 'W Magazine', baslik: 'The Biggest Perfume Trends of 2027 Will Buck the Gourmand', tarih: { tr: 'Aralık 2026', en: 'December 2026' },
    adres: 'https://www.wmagazine.com/beauty/fragrance-trends-2027-perfume',
  },
  evoke: {
    yayin: 'Evoke', baslik: 'Five fragrance trends that will be everywhere in 2027', tarih: { tr: 'Aralık 2026', en: 'December 2026' },
    adres: 'https://evoke.ie/2026/12/09/style/beauty/fragrance-trends-to-know-in-2027',
  },
  ayerhs: {
    yayin: 'Ayerhs', baslik: 'Fragrance Trends 2027', tarih: { tr: 'Kasım 2026', en: 'November 2026' },
    adres: 'https://ayerhsmagazine.com/2026/11/19/fragrance-trends-2027/',
  },
  noterie: {
    yayin: 'The Noterie', baslik: 'The Fragrance Trends To Come in 2027', tarih: { tr: 'Aralık 2026', en: 'December 2026' },
    adres: 'https://thenoterie.substack.com/p/the-fragrance-trends-to-come-in-2027',
  },
} satisfies Record<string, Kaynak>;

export interface ParfumTrendi {
  id: string;
  donem: ParfumDonemi;
  ad: Metin;
  metin: Metin;
  kaynaklar: (keyof typeof PARFUM_KAYNAKLARI)[];
  /** Bilinen notalarıyla bu akıma yakın duran parfümler (lib/parfum.ts kimliği) ve ortak notaları. */
  yakin?: Record<string, Metin>;
}

export const PARFUM_TRENDLERI: ParfumTrendi[] = [
  {
    id: 'ten', donem: 'kis', kaynaklar: ['indigo', 'zoe', 'evoke', 'ayerhs'],
    ad: { tr: 'Ten kokuları', en: 'Skin scents' },
    metin: {
      tr: 'Odayı dolduran değil, yanına gelenin fark ettiği kokular: yumuşak misk, sandal ağacı, süsen.',
      en: 'Noticed up close rather than across the room: soft musk, sandalwood, iris.',
    },
    yakin: { 'ck-one': { tr: 'misk, sandal ağacı', en: 'musk, sandalwood' } },
  },
  {
    id: 'ayaz', donem: 'kis', kaynaklar: ['www'],
    ad: { tr: 'Ayaz kokuları', en: 'Frosted scents' },
    metin: {
      tr: 'Şömine sıcaklığının tersi: nane, ardıç ve kar hissi veren soğuk, temiz kokular.',
      en: 'The opposite of fireside warmth: mint, juniper and cold, snowy accords.',
    },
  },
  {
    id: 'karanlik-cicek', donem: 'kis', kaynaklar: ['indigo', 'zoe'],
    ad: { tr: 'Karanlık çiçekler', en: 'Dark florals' },
    metin: {
      tr: 'Gül, menekşe ve yasemin bu kış ud, tütsü ya da deriyle yan yana.',
      en: 'Rose, violet and jasmine, paired this winter with oud, incense or leather.',
    },
  },
  {
    id: 'orman', donem: 'kis', kaynaklar: ['zoe', 'ayerhs'],
    ad: { tr: 'Kış ormanı', en: 'Into the woods' },
    metin: { tr: 'Çam, köknar, sedir ve servi; reçineli ve hafif dumanlı.', en: 'Pine, fir, cedar and cypress; resinous and a little smoky.' },
  },
  {
    id: 'koyu-meyve', donem: 'yil', kaynaklar: ['indigo', 'evoke'],
    ad: { tr: 'Dumanlı koyu meyveler', en: 'Smoky dark fruits' },
    metin: {
      tr: 'Vişne, erik ve nar; duman, çay, deri ya da paçuliyle ağırlaşıyor.',
      en: 'Black cherry, plum and pomegranate deepened with smoke, tea, leather or patchouli.',
    },
    yakin: { 'black-orchid': { tr: 'siyah erik, paçuli', en: 'black plum, patchouli' } },
  },
  {
    id: 'az-sekerli', donem: 'yil', kaynaklar: ['indigo', 'ayerhs', 'evoke', 'wmag'],
    ad: { tr: 'Şekeri az tatlılar', en: 'Grown-up gourmands' },
    metin: {
      tr: 'Pasta kokusu geri çekiliyor; yerine bitter çikolata, kavrulmuş kahve, pirinç, susam ve tuz.',
      en: 'Cake-sweet scents step back for bitter chocolate, roasted coffee, rice, sesame and salt.',
    },
  },
  {
    id: 'mineral', donem: 'yil', kaynaklar: ['indigo', 'wmag', 'evoke'],
    ad: { tr: 'Tuz, taş, yağmur', en: 'Salt, stone, rain' },
    metin: {
      tr: 'Yağmurdan sonra toprak, sisli sahil, kuru odun: mineral ve tuzlu kokular.',
      en: 'Earth after rain, a foggy coast, dry wood: mineral and saline scents.',
    },
  },
  {
    id: 'narenciye', donem: 'yaz', kaynaklar: ['noterie'],
    ad: { tr: 'Beklenmedik narenciye', en: 'Unexpected citrus' },
    metin: {
      tr: 'Yuzu ve kalamansi, bildiğimiz bergamot ve kan portakalının yanına geliyor.',
      en: 'Yuzu and calamansi join the familiar bergamot and blood orange.',
    },
    yakin: {
      'ck-one': { tr: 'bergamot, limon, mandalina', en: 'bergamot, lemon, mandarin' },
      'big-pony-mavi': { tr: 'misket limonu, greyfurt', en: 'lime, grapefruit' },
    },
  },
  {
    id: 'bahce', donem: 'yaz', kaynaklar: ['noterie', 'wmag'],
    ad: { tr: 'Bahçe yeşilleri', en: 'Garden greens' },
    metin: {
      tr: 'Domates yaprağı, fesleğen, yabani otlar ve yosun.',
      en: 'Tomato leaf, basil, wild herbs and moss.',
    },
  },
];

/** Dolapta bu akıma yakın duran parfümler. */
export const yakinParfumler = (t: ParfumTrendi, parcalar: Parca[]) =>
  parcalar.flatMap((parca) => {
    const id = parfumBilgisi(parca)?.id;
    const notalar = id ? t.yakin?.[id] : undefined;
    return notalar ? [{ parca, notalar }] : [];
  });
