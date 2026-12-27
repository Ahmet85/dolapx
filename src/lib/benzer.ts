// Beğenilen ürünün benzerini arama: tür, renk, desen ve kalıptan arama yazısı kurar, mağazaların kendi arama sayfasını açar.
// Mağazadan veri çekilmez. Adresler 27 Aralık 2026'da denendi; en yüksek fiyat yalnız Akakçe ve Trendyol'da adrese yazılabiliyor.
import { DESENLER, KUMASLAR, RENKLER, secenekAdi } from './etiketler';
import { altKategoriBul, type Cinsiyet } from './kategoriler';

/** Ürün adından benzerini bulmaya yarayan kesim sözleri: yazılışı (Türkçe harfsiz) → aranacak söz. */
const KESIMLER: [RegExp, string][] = [
  [/\bkruvaze\b/, 'kruvaze'], [/\bslim\b/, 'slim fit'], [/\boversize\b/, 'oversize'], [/\b(wide leg|genis paca\w*)\b/, 'geniş paça'], [/\bstraight\b/, 'straight'], [/\bmom\b/, 'mom fit'],
  [/\bkapusonlu\b/, 'kapüşonlu'], [/\bbalikci yaka\w*\b/, 'balıkçı yaka'], [/\bv yaka\w*\b/, 'v yaka'], [/\bpolo yaka\w*\b/, 'polo yaka'], [/\bhakim yaka\w*\b/, 'hakim yaka'], [/\bsisme\b/, 'şişme'],
  [/\bkapitone\b/, 'kapitone'], [/\bbomber\b/, 'bomber'], [/\bkargo\b/, 'kargo'], [/\bpileli\b/, 'pileli'], [/\bmidi\b/, 'midi'], [/\bmini\b/, 'mini'], [/\bkisa kollu\b/, 'kısa kollu'],
];
const AYIRAN_KUMAS = ['deri', 'suet', 'keten', 'kadife']; // yün, pamuk gibi sözler aramayı gereksiz daraltıyor
const OZEL_AD: Record<string, string> = { 'ayakkabi/klasik': 'klasik ayakkabı', 'ayakkabi/topuklu': 'topuklu ayakkabı', 'ust/atlet': 'atlet', 'tesettur/sal-ortu': 'şal' };

export interface BenzerIstegi {
  kategori: string;
  altKategori: string;
  renk?: string;
  kumas?: string;
  desen?: string;
  ad?: string; // bağlantıdan okunan ürün adı
}

export function benzerSozu(p: BenzerIstegi, cinsiyet: Cinsiyet | null): string {
  const ad = ` ${(p.ad ?? '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ')} `;
  const tur = OZEL_AD[`${p.kategori}/${p.altKategori}`] ?? altKategoriBul(p.kategori, p.altKategori)?.ad.tr ?? '';
  return [
    cinsiyet === 'kadin' ? 'kadın' : cinsiyet === 'erkek' ? 'erkek' : '',
    secenekAdi(RENKLER, p.renk, 'tr'),
    ...KESIMLER.filter(([k]) => k.test(ad)).slice(0, 2).map(([, s]) => s),
    p.desen && !['duz', 'desenli'].includes(p.desen) ? secenekAdi(DESENLER, p.desen, 'tr') : '',
    p.kumas && AYIRAN_KUMAS.includes(p.kumas) ? secenekAdi(KUMASLAR, p.kumas, 'tr') : '',
    tur,
  ].filter(Boolean).join(' ').toLocaleLowerCase('tr');
}

export function benzerMagazalari(soz: string, enCok?: number): { ad: string; adres: string }[] {
  const q = encodeURIComponent(soz.trim());
  return [
    { ad: 'Akakçe', adres: `https://www.akakce.com/arama/?q=${q}${enCok ? `&p2=${enCok}` : ''}` },
    { ad: 'Trendyol', adres: `https://www.trendyol.com/sr?q=${q}${enCok ? `&prc=0-${enCok}` : ''}` },
    { ad: 'LCW', adres: `https://www.lcw.com/arama?q=${q}` },
    { ad: 'DeFacto', adres: `https://www.defacto.com.tr/arama?q=${q}` },
    { ad: 'Koton', adres: `https://www.koton.com/list/?search_text=${q}` },
    { ad: 'Google', adres: `https://www.google.com/search?udm=28&q=${q}` },
  ];
}
