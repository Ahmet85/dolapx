// Yapay zekânın dolduracağı (şimdilik kullanıcının seçtiği) etiket seçenekleri.
import type { Dil } from '@/i18n';

type Secenek = { id: string; ad: Record<Dil, string> };
const s = (id: string, tr: string, en: string): Secenek => ({ id, ad: { tr, en } });

export const RENKLER: (Secenek & { hex: string })[] = [
  { ...s('siyah', 'Siyah', 'Black'), hex: '#1C1B1D' },
  { ...s('beyaz', 'Beyaz', 'White'), hex: '#F4F1EA' },
  { ...s('krem', 'Krem', 'Cream'), hex: '#EDE3CF' },
  { ...s('bej', 'Bej', 'Beige'), hex: '#D6C3A3' },
  { ...s('deve-tuyu', 'Deve tüyü', 'Camel'), hex: '#C19A6B' },
  { ...s('taba', 'Taba', 'Tan'), hex: '#9A5B32' },
  { ...s('kahve', 'Kahverengi', 'Brown'), hex: '#6B4429' },
  { ...s('gri', 'Gri', 'Grey'), hex: '#8D8B88' },
  { ...s('antrasit', 'Antrasit', 'Charcoal'), hex: '#4A4A52' },
  { ...s('lacivert', 'Lacivert', 'Navy'), hex: '#1F2A44' },
  { ...s('mavi', 'Mavi', 'Blue'), hex: '#4A6FA5' },
  { ...s('acik-mavi', 'Açık mavi', 'Light blue'), hex: '#A9C2DE' },
  { ...s('yesil', 'Yeşil', 'Green'), hex: '#56664A' },
  { ...s('haki', 'Haki', 'Khaki'), hex: '#8A8458' },
  { ...s('bordo', 'Bordo', 'Burgundy'), hex: '#7A1F2B' },
  { ...s('kirmizi', 'Kırmızı', 'Red'), hex: '#B3322F' },
  { ...s('pembe', 'Pembe', 'Pink'), hex: '#E3A9B4' },
  { ...s('mor', 'Mor', 'Purple'), hex: '#5E4572' },
  { ...s('sari', 'Sarı', 'Yellow'), hex: '#D9B44A' },
  { ...s('turuncu', 'Turuncu', 'Orange'), hex: '#D07A3A' },
  { ...s('altin', 'Altın', 'Gold'), hex: '#C9A96E' },
  { ...s('gumus', 'Gümüş', 'Silver'), hex: '#BFC1C4' },
];

// Bu renkler "nötr" sayılır (kombin kuralı: en fazla 3 ana renk, nötrler serbest).
export const NOTR_RENKLER = ['siyah', 'beyaz', 'krem', 'bej', 'deve-tuyu', 'gri', 'antrasit', 'lacivert', 'kahve', 'taba'];

export const DESENLER: Secenek[] = [
  s('duz', 'Düz', 'Solid'),
  s('cizgili', 'Çizgili', 'Striped'),
  s('kareli', 'Kareli', 'Checked'),
  s('puantiyeli', 'Puantiyeli', 'Polka dot'),
  s('cicekli', 'Çiçekli', 'Floral'),
  s('desenli', 'Grafik / Desenli', 'Graphic'),
  s('hayvan', 'Hayvan deseni', 'Animal print'),
  s('kamuflaj', 'Kamuflaj', 'Camouflage'),
];

export const KUMASLAR: Secenek[] = [
  s('pamuk', 'Pamuk', 'Cotton'),
  s('keten', 'Keten', 'Linen'),
  s('yun', 'Yün', 'Wool'),
  s('kasmir', 'Kaşmir', 'Cashmere'),
  s('ipek', 'İpek', 'Silk'),
  s('denim', 'Denim', 'Denim'),
  s('deri', 'Deri', 'Leather'),
  s('suet', 'Süet', 'Suede'),
  s('triko', 'Triko', 'Knit'),
  s('polyester', 'Polyester', 'Polyester'),
  s('viskon', 'Viskon', 'Viscose'),
  s('kadife', 'Kadife', 'Velvet'),
  s('metal', 'Metal', 'Metal'),
  s('diger', 'Diğer', 'Other'),
];

export const MEVSIMLER: Secenek[] = [
  s('ilkbahar', 'İlkbahar', 'Spring'),
  s('yaz', 'Yaz', 'Summer'),
  s('sonbahar', 'Sonbahar', 'Autumn'),
  s('kis', 'Kış', 'Winter'),
];

export const KALIPLAR: Secenek[] = [
  s('dar', 'Dar', 'Slim'),
  s('normal', 'Normal', 'Regular'),
  s('bol', 'Bol', 'Relaxed'),
  s('oversize', 'Oversize', 'Oversized'),
];

export function secenekAdi(liste: Secenek[], id: string | undefined, dil: Dil): string {
  if (!id) return '';
  return liste.find((x) => x.id === id)?.ad[dil] ?? id;
}
