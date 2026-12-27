// Parfüm bilgisi ve kombine parfüm önerisi. Notalar kaynaktan alınır, ezberden yazılmaz; kaynağı bulunamayan parfüm
// öneriye girmez (kullanıcının kendi tarif ettiği koku girer, notası yazılmaz). Hava / ortam uygunluğu stil yargısıdır (narenciye sıcakta, odunsu-baharatlı soğukta ve akşam).
import type { Dil } from '@/i18n';
import type { Parca } from './gardirop';
import { ANA_ROLLER, etkinlikBul, type HavaId, type KombinOgesi, type TarzIstegi } from './tarz';

type Metin = Record<Dil, string>;

export interface ParfumBilgisi {
  id: string;
  eslesme: RegExp; // sadeleştirilmiş "marka ad" üzerinde aranır
  parcaIdler?: string[]; // adı tek başına yetmeyen şişeler
  aile: Metin;
  ust?: Metin; // notası bilinmeyende boş kalır, uydurulmaz
  orta?: Metin;
  alt?: Metin;
  karakter: Metin; // yerel önerinin cümlesi
  hava: Record<HavaId, number>; // 0 uygun değil … 3 tam yeri
  resmiyet: [number, number]; // etkinliğin hedef resmiyeti bu aralıktaysa uygun
  koyu?: boolean; // koyu tonlu kombinlerle öne çıkar
  kaynak?: string; // yoksa bilgi kullanıcının kendi tarifidir
}

const m = (tr: string, en: string): Metin => ({ tr, en });

export const PARFUMLER: ParfumBilgisi[] = [
  {
    id: 'black-orchid', eslesme: /black orchid/,
    aile: m('Baharatlı çiçeksi', 'Spiced floral'),
    ust: m('siyah trüf, bergamot', 'black truffle, bergamot'),
    orta: m('siyah orkide, siyah erik', 'black orchid, black plum'),
    alt: m('paçuli, gurme akor', 'patchouli, noir gourmand accord'),
    karakter: m('Yoğun ve karanlık; koyu tonlara derinlik katar, az sık.', 'Dense and dark; adds depth to dark tones, go light.'),
    hava: { sicak: 0, ilik: 1, serin: 3, soguk: 3, yagmur: 3 }, resmiyet: [3, 5], koyu: true,
    kaynak: 'Lookfantastic',
  },
  {
    id: 'ck-one', eslesme: /\bck ?one\b/,
    aile: m('Narenciyeli aromatik', 'Citrus aromatic'),
    ust: m('bergamot, limon, mandalina, ananas', 'bergamot, lemon, mandarin, pineapple'),
    orta: m('yasemin, menekşe, muskat', 'jasmine, violet, nutmeg'),
    alt: m('misk, amber, sandal ağacı', 'musk, amber, sandalwood'),
    karakter: m('Temiz ve hafif; kıyafetin önüne geçmez.', 'Clean and light; never upstages the outfit.'),
    hava: { sicak: 3, ilik: 3, serin: 1, soguk: 1, yagmur: 1 }, resmiyet: [1, 4],
    kaynak: 'Wikipedia',
  },
  {
    id: '212-heroes', eslesme: /212 heroes/, parcaIdler: ['aks-271226-p5-212'],
    aile: m('Aromatik, meyveli odunsu', 'Aromatic fruity woody'),
    ust: m('zencefil, armut', 'ginger, pear'),
    orta: m('adaçayı, sardunya', 'sage, geranium'),
    alt: m('deri, misk', 'leather, musk'),
    karakter: m('Genç ve rahat; alttaki deri notası sokak stiline yakışır.', 'Young and relaxed; its leather base suits street style.'),
    hava: { sicak: 1, ilik: 3, serin: 3, soguk: 2, yagmur: 2 }, resmiyet: [1, 3],
    kaynak: 'Carolina Herrera',
  },
  {
    id: 'big-pony-mavi', eslesme: /big pony.*(mavi|blue|\b1\b)/,
    aile: m('Narenciyeli', 'Citrus'),
    ust: m('misket limonu, greyfurt', 'lime, grapefruit'),
    alt: m('odunsu notalar', 'woody notes'),
    karakter: m('Ferah ve sportif; hafta sonu havası verir.', 'Fresh and sporty, with a weekend feel.'),
    hava: { sicak: 3, ilik: 3, serin: 1, soguk: 0, yagmur: 1 }, resmiyet: [1, 2],
    kaynak: 'Osmoz',
  },
  {
    // Kaynağı yok; kullanıcı "günlük bir koku" dedi. Havaya göre öne çıkarılmaz, yalnız günlük ve seyahatte önerilir.
    id: 'defacto-navy', eslesme: /defacto.*navy/,
    aile: m('Günlük koku', 'Everyday scent'),
    karakter: m('Günlük kullandığın koku.', 'Your everyday scent.'),
    hava: { sicak: 2, ilik: 2, serin: 2, soguk: 2, yagmur: 2 }, resmiyet: [2, 2],
  },
];

const sade = (s: string) => s.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function parfumBilgisi(p: Pick<Parca, 'id' | 'ad' | 'marka' | 'kategori'>): ParfumBilgisi | undefined {
  if (p.kategori !== 'parfum') return undefined;
  const yazi = sade(`${p.marka ?? ''} ${p.ad}`);
  return PARFUMLER.find((b) => b.parcaIdler?.includes(p.id) || b.eslesme.test(yazi));
}

export const notaMetni = (b: ParfumBilgisi, dil: Dil) => [b.ust, b.orta, b.alt].flatMap((x) => (x ? [x[dil]] : [])).join(' · ');

export interface ParfumOnerisi {
  parca: Parca;
  bilgi: ParfumBilgisi;
  not?: string; // stilistin cümlesi; yoksa ekranda yerel gerekçe yazılır
}

/** Bu havaya ve etkinliğe uyan, bilgisi bilinen parfümler; en uygun önce. */
export function uygunParfumler(parcalar: Parca[], istek: Pick<TarzIstegi, 'etkinlik' | 'hava'>): (ParfumOnerisi & { puan: number })[] {
  const e = etkinlikBul(istek.etkinlik);
  if (e.ev) return [];
  const liste: (ParfumOnerisi & { puan: number })[] = [];
  for (const parca of parcalar) {
    const bilgi = parfumBilgisi(parca);
    if (!bilgi || bilgi.hava[istek.hava] === 0) continue;
    if (e.resmiyet < bilgi.resmiyet[0] || e.resmiyet > bilgi.resmiyet[1]) continue;
    if (e.koyu && bilgi.koyu) continue; // taziyede ağır koku önerilmez
    liste.push({ parca, bilgi, puan: bilgi.hava[istek.hava] });
  }
  return liste.sort((a, b) => b.puan - a.puan);
}

const KOYU = new Set(['siyah', 'antrasit', 'lacivert', 'bordo', 'mor', 'kahve']);
export function koyuKombinMi(ogeler: KombinOgesi[]): boolean {
  const ana = ogeler.filter((o) => ANA_ROLLER.includes(o.rol) && o.parca.renk);
  return ana.length > 0 && ana.filter((o) => KOYU.has(o.parca.renk!)).length * 3 >= ana.length * 2;
}

/** Kurallarla parfüm seçimi: hava + kombinin tonu; aynı öneride tekrar eden parfüm geri düşer. */
export function parfumOner(ogeler: KombinOgesi[], uygun: ReturnType<typeof uygunParfumler>, kullanilan: ReadonlySet<string> = new Set()): ParfumOnerisi | undefined {
  const koyu = koyuKombinMi(ogeler);
  const puan = (x: (typeof uygun)[number]) => x.puan + (!!x.bilgi.koyu === koyu ? 1 : 0) - (kullanilan.has(x.parca.id) ? 1.5 : 0);
  const en = [...uygun].sort((a, b) => puan(b) - puan(a))[0];
  return en && { parca: en.parca, bilgi: en.bilgi };
}

/** Stiliste giden satır (yalnız bilinen notalar). */
export const parfumSatiri = (x: ParfumOnerisi) =>
  [x.parca.id, x.parca.ad, x.bilgi.aile.tr, x.bilgi.ust ? `üst: ${x.bilgi.ust.tr}` : 'notaları bilinmiyor', x.bilgi.orta ? `orta: ${x.bilgi.orta.tr}` : '', x.bilgi.alt ? `alt: ${x.bilgi.alt.tr}` : '', x.bilgi.karakter.tr]
    .filter(Boolean).join(' | ');
