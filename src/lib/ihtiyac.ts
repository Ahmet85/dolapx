// "Gardırobunun şuna ihtiyacı var": dolapta olmayan aday parçaları kombin motorunda dener, en çok işe yarayanları önerir.
// Yalnız tür, renk ve kumaş önerir; belirli ürün, fiyat ya da stok söylemez (elde doğrulanmış mağaza verisi yok).
import { KUMASLAR, RENKLER, secenekAdi } from './etiketler';
import type { Parca } from './gardirop';
import { altKategoriBul, type Cinsiyet } from './kategoriler';
import type { TarzTercihi } from './profil';
import { adayEtkisi, ANA_ROLLER, rolu, tarzYap, type EtkinlikId, type HavaId, type KombinOgesi, type Rol } from './tarz';
import { suankiSezon, trendeUyarMi, TRENDLER, type Sezon, type Trend } from './trendler';
import { VARSAYILANLAR } from './varsayilanlar';

type Kim = 'kadin' | 'erkek' | 'herkes';
/** kategori, tür, renk, kumaş (adında söylenir), kime, sezon (yoksa her ikisi) */
export type Aday = [kategori: string, tur: string, renk: string, kumas?: string, kim?: Kim, sezon?: Sezon];

const ADAYLAR: Aday[] = [
  ['dis', 'kaban', 'deve-tuyu', 'yun', 'herkes', 'kis'], ['dis', 'kaban', 'siyah', 'yun', 'herkes', 'kis'], ['dis', 'kaban', 'lacivert', 'yun', 'herkes', 'kis'], ['dis', 'kaban', 'gri', 'yun', 'herkes', 'kis'],
  ['dis', 'mont', 'siyah', undefined, 'herkes', 'kis'], ['dis', 'mont', 'haki', undefined, 'herkes', 'kis'], ['dis', 'mont', 'kirmizi', undefined, 'herkes', 'kis'],
  ['dis', 'trenckot', 'bej'], ['dis', 'trenckot', 'siyah'],
  ['dis', 'blazer', 'lacivert'], ['dis', 'blazer', 'gri'], ['dis', 'blazer', 'kahve'], ['dis', 'blazer', 'bej', 'keten', 'herkes', 'yaz'],
  ['dis', 'ceket', 'siyah', 'deri'], ['dis', 'ceket', 'kahve', 'suet'], ['dis', 'ceket', 'mavi', 'denim'],
  ['ust', 'gomlek', 'beyaz'], ['ust', 'gomlek', 'acik-mavi'], ['ust', 'gomlek', 'mavi', 'denim'], ['ust', 'gomlek', 'beyaz', 'keten', 'herkes', 'yaz'], ['ust', 'gomlek', 'haki', 'keten', 'herkes', 'yaz'],
  ['ust', 'bluz', 'krem', undefined, 'kadin'], ['ust', 'bluz', 'siyah', undefined, 'kadin'],
  ['ust', 'tisort', 'beyaz', undefined, 'herkes', 'yaz'], ['ust', 'tisort', 'siyah', undefined, 'herkes', 'yaz'], ['ust', 'tisort', 'lacivert', undefined, 'herkes', 'yaz'],
  ['ust', 'kazak', 'krem', undefined, 'herkes', 'kis'], ['ust', 'kazak', 'lacivert', undefined, 'herkes', 'kis'], ['ust', 'kazak', 'gri', undefined, 'herkes', 'kis'], ['ust', 'kazak', 'kahve', undefined, 'herkes', 'kis'], ['ust', 'kazak', 'kirmizi', undefined, 'herkes', 'kis'],
  ['ust', 'hirka', 'lacivert', undefined, 'herkes', 'kis'], ['ust', 'hirka', 'bej', undefined, 'herkes', 'kis'], ['ust', 'sweatshirt', 'gri'],
  ['alt', 'pantolon', 'siyah'], ['alt', 'pantolon', 'lacivert'], ['alt', 'pantolon', 'gri'], ['alt', 'pantolon', 'bej'], ['alt', 'pantolon', 'kahve'], ['alt', 'pantolon', 'krem', 'keten', 'herkes', 'yaz'],
  ['alt', 'jean', 'lacivert'], ['alt', 'jean', 'siyah'], ['alt', 'jean', 'mavi'], ['alt', 'jean', 'gri'],
  ['alt', 'sort', 'bej', undefined, 'herkes', 'yaz'], ['alt', 'sort', 'lacivert', undefined, 'herkes', 'yaz'],
  ['alt', 'etek', 'siyah', undefined, 'kadin'], ['alt', 'etek', 'bej', undefined, 'kadin'], ['tek', 'elbise', 'siyah', undefined, 'kadin'],
  ['takim', 'takim-elbise', 'lacivert', undefined, 'erkek'], ['takim', 'takim-elbise', 'antrasit', undefined, 'erkek'],
  ['ayakkabi', 'klasik', 'siyah', 'deri', 'erkek'], ['ayakkabi', 'klasik', 'kahve', 'deri', 'erkek'],
  ['ayakkabi', 'loafer', 'siyah', 'deri'], ['ayakkabi', 'loafer', 'kahve', 'suet'],
  ['ayakkabi', 'bot', 'siyah', 'deri', 'herkes', 'kis'], ['ayakkabi', 'bot', 'kahve', 'deri', 'herkes', 'kis'], ['ayakkabi', 'bot', 'taba', 'suet', 'herkes', 'kis'],
  ['ayakkabi', 'spor-ayakkabi', 'beyaz'], ['ayakkabi', 'spor-ayakkabi', 'siyah'], ['ayakkabi', 'topuklu', 'siyah', undefined, 'kadin'], ['ayakkabi', 'babet', 'siyah', undefined, 'kadin'], ['ayakkabi', 'sandalet', 'kahve', 'deri', 'herkes', 'yaz'],
  ['aksesuar', 'kemer', 'siyah', 'deri'], ['aksesuar', 'kemer', 'kahve', 'deri'], ['aksesuar', 'saat', 'gumus'], ['aksesuar', 'gozluk', 'siyah', undefined, 'herkes', 'yaz'], ['aksesuar', 'eldiven', 'siyah', 'deri', 'herkes', 'kis'],
  ['atki', 'atki', 'gri', 'yun', 'herkes', 'kis'], ['atki', 'atki', 'lacivert', 'yun', 'herkes', 'kis'], ['sapka', 'bere', 'siyah', undefined, 'herkes', 'kis'], ['sapka', 'kasket', 'gri', 'yun', 'herkes', 'kis'],
  ['canta', 'evrak', 'siyah', 'deri', 'erkek'], ['canta', 'omuz', 'siyah', 'deri'], ['canta', 'el', 'siyah', 'deri', 'kadin'], ['canta', 'sirt', 'siyah'],
  ['tesettur', 'tunik', 'krem', undefined, 'kadin'], ['tesettur', 'ferace', 'siyah', undefined, 'kadin'], ['tesettur', 'esarp', 'bej', undefined, 'kadin'],
];

// Gözle yakın duran renkler: aynı türden yakın renkte parça varsa bir tane daha önerilmez
const RENK_AILESI = [['siyah', 'antrasit', 'lacivert'], ['beyaz', 'krem'], ['krem', 'bej', 'deve-tuyu'], ['taba', 'kahve'], ['gri', 'gumus'], ['mavi', 'acik-mavi'], ['yesil', 'haki'], ['bordo', 'kirmizi']];
const yakinRenk = (a?: string, b?: string) => a === b || (!!a && !!b && RENK_AILESI.some((x) => x.includes(a) && x.includes(b)));
// Sık karıştırılan türler: biri varsa öteki "yok" sayılmaz (loafer çoğu zaman klasik diye kayıtlı)
const TUR_AILESI = [['klasik', 'loafer'], ['sapka', 'kasket']];
const ayniTur = (a: string, b: string) => a === b || TUR_AILESI.some((x) => x.includes(a) && x.includes(b));
const AYIRAN_KUMAS = ['deri', 'suet', 'denim', 'keten']; // bu kumaşlar parçayı başka bir parça yapar

export const HAVALAR: Record<Sezon, HavaId[]> = { kis: ['soguk', 'yagmur', 'serin'], yaz: ['sicak', 'ilik'] };
const ETKINLIKLER: EtkinlikId[] = ['gunluk', 'is', 'aksam', 'randevu'];
export const EN_AZ_GOVDE = 4;

export interface Ihtiyac {
  id: string; // 'trenckot-bej'
  parca: Parca; // sanal parça: fotoğrafı yok
  uyanlar: Parca[]; // birlikte giyilebilen dolap parçaları
  /** En dar durum: bu havada bu etkinliğe aynı işi gören kaç parça var */
  dar: { etkinlik: EtkinlikId; hava: HavaId; rol: Rol; secenek: number };
  turYok: boolean; // dolapta bu türden hiç yok
  trend?: Trend;
}

export function sanalParca([kategori, altKategori, renk, kumas]: Aday): Parca {
  const v = VARSAYILANLAR[altKategori] ?? {};
  return {
    id: `ihtiyac-${altKategori}-${renk}${kumas && AYIRAN_KUMAS.includes(kumas) ? `-${kumas}` : ''}`,
    foto: '', ad: '', kategori, altKategori, renk, desen: 'duz', kumas: kumas ?? v.kumas, mevsimler: v.mevsimler ?? [],
    resmiyet: v.resmiyet ?? 3, sicaklik: v.sicaklik ?? 3, durum: 'dolapta', giyilmeSayisi: 0, eklenme: new Date(0).toISOString(),
  };
}

export const varMi = (aday: Parca, adayKumasi: string | undefined, p: Parca) =>
  ayniTur(p.altKategori, aday.altKategori) && yakinRenk(p.renk, aday.renk) &&
  (!adayKumasi || !AYIRAN_KUMAS.includes(adayKumasi) || p.kumas === adayKumasi);

/** Hesap parça parça yapılır (arada ekrana yer verilir); iptal true dönerse yarıda kalır. */
export async function ihtiyaclariBul(tumu: Parca[], profil: { cinsiyet: Cinsiyet | null; tarzlar: TarzTercihi[]; tesettur: boolean }, sezon: Sezon = suankiSezon(), iptal: () => boolean = () => false): Promise<Ihtiyac[]> {
  // Temizlemedeki parça da dolabın parçası: ihtiyaç hesabında var sayılır
  const parcalar = tumu.filter((p) => p.kategori !== 'parfum' && p.kategori !== 'ev').map((p) => (p.durum === 'dolapta' ? p : { ...p, durum: 'dolapta' as const }));
  if (parcalar.filter((p) => ['ust', 'alt', 'tek', 'takim'].includes(rolu(p))).length < EN_AZ_GOVDE) return [];
  const asil = new Map(tumu.map((p) => [p.id, p]));

  const sonuc: (Ihtiyac & { puan: number })[] = [];
  for (const a of ADAYLAR) {
    const [kategori, , , kumas, kim = 'herkes', adaySezonu] = a;
    if (kim !== 'herkes' && profil.cinsiyet && profil.cinsiyet !== kim) continue;
    if (kategori === 'tesettur' && !profil.tesettur) continue;
    if (adaySezonu && adaySezonu !== sezon) continue;
    const parca = sanalParca(a);
    if (parcalar.some((p) => varMi(parca, kumas, p))) continue;

    await new Promise((r) => setTimeout(r, 0));
    if (iptal()) return [];
    const uyanlar = new Set<string>();
    let dar: Ihtiyac['dar'] | null = null;
    let puan = 0;
    for (const hava of HAVALAR[sezon])
      for (const etkinlik of ETKINLIKLER) {
        const e = adayEtkisi(parca, parcalar, { etkinlik, hava, tarzlar: profil.tarzlar, tesettur: profil.tesettur, reddedilen: new Set() });
        if (!e || !e.uyanlar.length) continue;
        e.uyanlar.forEach((id) => uyanlar.add(id));
        puan += (1 + e.puan * 0.15) * Math.min(1, e.uyanlar.length / 12) / (1 + e.secenek);
        if (!dar || e.secenek < dar.secenek) dar = { etkinlik, hava, rol: rolu(parca), secenek: e.secenek };
      }
    if (!dar) continue;
    puan /= HAVALAR[sezon].length * ETKINLIKLER.length;
    const turYok = !parcalar.some((p) => ayniTur(p.altKategori, parca.altKategori));
    // Trend yalnız giyside söylenir: rengi tutan bir kemer trendi taşımaz
    const trend = !ANA_ROLLER.includes(rolu(parca)) || rolu(parca) === 'ayakkabi' ? undefined : TRENDLER.find((t) => t.sezon === sezon && !(t.yalnizKadin && profil.cinsiyet === 'erkek') && trendeUyarMi(t, parca));
    if (!ANA_ROLLER.includes(rolu(parca))) puan *= 0.35; // aksesuar kombinin iskeletini kurmaz
    puan += (turYok ? 0.12 : 0) + (trend ? 0.05 : 0);
    sonuc.push({ id: parca.id, parca, uyanlar: [...uyanlar].map((id) => asil.get(id)!), dar, turYok, trend, puan });
  }
  sonuc.sort((x, y) => y.puan - x.puan);

  // Aynı türden yalnız en iyisi; önce farklı rollerden birer tane, sonra kalanlar
  const turler = new Set<string>();
  const tekil = sonuc.filter((x) => !turler.has(x.parca.altKategori) && turler.add(x.parca.altKategori));
  const roller = new Set<Rol>();
  const once = tekil.filter((x) => !roller.has(x.dar.rol) && roller.add(x.dar.rol));
  const sira = [...once, ...tekil.filter((x) => !once.includes(x))];
  // İlk iki öneri giysi ya da ayakkabı, üçüncüsü aksesuar; sonra kalanlar
  const ana = sira.filter((x) => ANA_ROLLER.includes(x.dar.rol));
  const ek = sira.filter((x) => !ANA_ROLLER.includes(x.dar.rol));
  return [...ana.slice(0, 2), ...ek.slice(0, 1), ...ana.slice(2), ...ek.slice(1)];
}

/** Aday parçayla dolaptan kurulan örnek kombinler. */
export function ihtiyacKombinleri(i: Ihtiyac, parcalar: Parca[], tarzlar: TarzTercihi[], tesettur: boolean): KombinOgesi[][] {
  const r = tarzYap([i.parca, ...parcalar], { etkinlik: i.dar.etkinlik, hava: i.dar.hava, sabitId: i.parca.id, tarzlar, tesettur, reddedilen: new Set(), tohum: 7, adet: 2 });
  if (rolu(i.parca) !== 'takim') return r.kombinler.map((k) => k.ogeler);
  // Takımın içine dolaptan düz, açık renk bir gömlek
  const gomlekler = parcalar.filter((p) => p.altKategori === 'gomlek' && p.resmiyet >= 3 && (!p.desen || p.desen === 'duz') && ['beyaz', 'krem', 'acik-mavi'].includes(p.renk ?? ''));
  return r.kombinler.map((k, n) => (gomlekler.length ? [...k.ogeler, { parca: gomlekler[n % gomlekler.length], rol: 'ust' as const }] : k.ogeler));
}

/** "Bej trençkot", "Siyah deri ceket" */
export function ihtiyacAdi(p: Pick<Parca, 'kategori' | 'altKategori' | 'renk' | 'kumas'>, dil: 'tr' | 'en'): string {
  const parcalar = [secenekAdi(RENKLER, p.renk, dil)];
  if (p.kumas && AYIRAN_KUMAS.includes(p.kumas) && p.altKategori !== 'jean') parcalar.push(secenekAdi(KUMASLAR, p.kumas, dil));
  parcalar.push(altKategoriBul(p.kategori, p.altKategori)?.ad[dil] ?? p.altKategori);
  const m = parcalar.join(' ').toLocaleLowerCase(dil);
  return m.charAt(0).toLocaleUpperCase(dil) + m.slice(1);
}

/** Mağazaların kendi arama sayfası (adresler 27 Aralık 2026'da denendi). Ürün, fiyat ve stok orada. */
export function magazaAramalari(p: Pick<Parca, 'kategori' | 'altKategori' | 'renk' | 'kumas'>, cinsiyet: Cinsiyet | null): { ad: string; adres: string }[] {
  const ne = ihtiyacAdi(p, 'tr').toLocaleLowerCase('tr');
  const q = encodeURIComponent(ne);
  const kim = cinsiyet === 'kadin' ? 'kadın' : cinsiyet === 'erkek' ? 'erkek' : '';
  const kimli = encodeURIComponent(`${kim} ${ne}`.trim());
  return [
    { ad: 'Zara', adres: `https://www.zara.com/tr/tr/search?searchTerm=${q}${kim ? `&section=${kim === 'erkek' ? 'MAN' : 'WOMAN'}` : ''}` },
    { ad: 'Mango', adres: `https://shop.mango.com/tr/tr/search/${kim === 'erkek' ? 'erkek' : 'kadin'}?q=${q}` },
    { ad: 'H&M', adres: `https://www2.hm.com/tr_tr/search-results.html?q=${kimli}` },
    { ad: 'Trendyol', adres: `https://www.trendyol.com/sr?q=${kimli}` },
  ];
}
