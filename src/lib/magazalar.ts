// Mağazaların kendi arama sayfaları (adresler 27 Aralık 2026'da tek tek denendi). Ürün, fiyat ve stok orada; veri çekilmez.
// Kullanıcının favorileri Profil'de durur. Listede olmayan marka Google'da adıyla aranır (ilk sonuç genelde kendi sitesi).

interface Arama {
  q: string; // "erkek lacivert gömlek"
  sade: string; // cinsiyet sözü olmadan: "lacivert gömlek"
  erkek: boolean;
  kadin: boolean;
  enCok?: number; // TL
  beden?: string;
}

/** Bedeni bağlantıdan alabilen mağazalar (29 Aralık 2026'da denendi). Öbürlerinde beden, mağazanın sayfasında seçilir. */
export const BEDENLI_MAGAZALAR = ['Trendyol', 'Koton'];
function trendyolBeden(b?: string): string {
  const s = b?.split('/')[0].toLowerCase().replace(/^x{2,}l$/, (m) => `${m.length - 1}xl`); // XXL → 2xl
  if (!s || !/^(\d{2}|xxs|xs|s|m|l|xl|\dxl)$/.test(s)) return '';
  return `&vr=size%7C${/^\d{2}$/.test(s) ? s : `group-${s}`}`;
}
// Koton'da jean bedeni bel/boy ikilisi: her ikili satılmadığı için yalnız harfler ve ceket/pantolon numarası gönderilir
const kotonBeden = (b?: string) => (b && /^(XS|S|M|L|XL|XXL|3XL|[45]\d)$/.test(b.replace('2XL', 'XXL')) ? `&attributes_integration_beden=${b.replace('2XL', 'XXL')}` : '');

// Zara, Mango, Levi's ve İpekyol'da cinsiyet sözü aramayı boşa çıkarıyor: sade söz gider
const ADRESLER: Record<string, (a: Arama) => string> = {
  Akakçe: (a) => `https://www.akakce.com/arama/?q=${a.q}${a.enCok ? `&p2=${a.enCok}` : ''}`,
  Trendyol: (a) => `https://www.trendyol.com/sr?q=${a.q}${a.enCok ? `&prc=0-${a.enCok}` : ''}${trendyolBeden(a.beden)}`,
  Hepsiburada: (a) => `https://www.hepsiburada.com/ara?q=${a.q}`,
  Zara: (a) => `https://www.zara.com/tr/tr/search?searchTerm=${a.sade}${a.erkek ? '&section=MAN' : a.kadin ? '&section=WOMAN' : ''}`,
  Mango: (a) => `https://shop.mango.com/tr/tr/search/${a.erkek ? 'erkek' : 'kadin'}?q=${a.sade}`,
  'H&M': (a) => `https://www2.hm.com/tr_tr/search-results.html?q=${a.q}`,
  Bershka: (a) => `https://www.bershka.com/tr/q/${a.q}`,
  "Levi's": (a) => `https://www.levis.com.tr/Ara?k=${a.sade}`,
  Mavi: (a) => `https://www.mavi.com/search?text=${a.q}`,
  "Colin's": (a) => `https://www.colins.com.tr/search?q=${a.q}`,
  LCW: (a) => `https://www.lcw.com/arama?q=${a.q}`,
  DeFacto: (a) => `https://www.defacto.com.tr/arama?q=${a.q}`,
  Koton: (a) => `https://www.koton.com/list/?search_text=${a.q}${kotonBeden(a.beden)}`,
  GAP: (a) => `https://www.gap.com.tr/list/?search_text=${a.q}`,
  'Tommy Hilfiger': (a) => `https://tr.tommy.com/Ara?k=${a.q}`,
  'U.S. Polo Assn.': (a) => `https://tr.uspoloassn.com/list/?search_text=${a.q}`,
  Kiğılı: (a) => `https://www.kigili.com/search?q=${a.q}`,
  Network: (a) => `https://www.network.com.tr/search?q=${a.q}`,
  İpekyol: (a) => `https://www.ipekyol.com.tr/arama?q=${a.sade}`,
  Beymen: (a) => `https://www.beymen.com/tr/search?q=${a.q}`,
  Penti: (a) => `https://www.penti.com/tr/arama/?text=${a.q}`,
  Nike: (a) => `https://www.nike.com/tr/w?q=${a.q}`,
  Adidas: (a) => `https://www.adidas.com.tr/tr/search?q=${a.q}`,
  Puma: (a) => `https://tr.puma.com/search?q=${a.q}`,
  FLO: (a) => `https://www.flo.com.tr/search?q=${a.q}`,
};

export const MAGAZALAR = Object.keys(ADRESLER);
/** Mağazanın giriş sayfası; adresi bilinmeyen marka Google'da aranır. */
export const magazaAnaSayfasi = (ad: string): string =>
  Object.hasOwn(ADRESLER, ad) ? ADRESLER[ad]({ q: '', sade: '', erkek: false, kadin: false }).match(/^https:\/\/[^/]+/)![0] : `https://www.google.com/search?q=${encodeURIComponent(ad)}`;
/** Favori seçilmemişken gösterilenler */
export const ONERI_MAGAZALARI = ['Zara', 'Mango', 'H&M', 'Trendyol'];
export const BENZER_MAGAZALARI = ['Akakçe', 'Trendyol', 'LCW', 'DeFacto', 'Koton', 'Google'];
export const EN_COK_FAVORI = 12;

const sadelestir = (s: string) => s.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const ESADLAR: Record<string, string> = { lewis: "Levi's", levis: "Levi's", mavijeans: 'Mavi', mavijean: 'Mavi', lcwaikiki: 'LCW', waikiki: 'LCW', tommy: 'Tommy Hilfiger', uspolo: 'U.S. Polo Assn.', hm: 'H&M' };

/** Elle yazılan ad: listedeki bir mağazaysa onun adı ("lewis" → Levi's), değilse yazıldığı gibi. */
export function magazaAdi(yazilan: string): string {
  const ad = yazilan.replace(/\s+/g, ' ').trim().slice(0, 30);
  const s = sadelestir(ad);
  return ESADLAR[s] ?? MAGAZALAR.find((m) => sadelestir(m) === s) ?? ad;
}
export const ayniMagaza = (a: string, b: string) => a.toLocaleLowerCase('tr') === b.toLocaleLowerCase('tr');

export interface MagazaBaglantisi {
  ad: string;
  adres: string;
}

/** soz: "erkek lacivert gömlek"; başındaki cinsiyet sözü mağazanın erkek/kadın bölümünü de seçer. */
export function magazaBaglantilari(adlar: string[], soz: string, enCok?: number, beden?: string): MagazaBaglantisi[] {
  const s = soz.trim();
  const kim = s.match(/^(erkek|kadın)\s+/i)?.[1].toLocaleLowerCase('tr');
  const a: Arama = { q: encodeURIComponent(s), sade: encodeURIComponent(s.replace(/^(erkek|kadın)\s+/i, '')), erkek: kim === 'erkek', kadin: kim === 'kadın', enCok, beden };
  return adlar.map((ad) => ({
    ad,
    adres:
      ad === 'Google' ? `https://www.google.com/search?udm=28&q=${a.q}` // alışveriş sekmesi
      : Object.hasOwn(ADRESLER, ad) ? ADRESLER[ad](a)
      : `https://www.google.com/search?q=${encodeURIComponent(`${ad} ${s}`)}`,
  }));
}
