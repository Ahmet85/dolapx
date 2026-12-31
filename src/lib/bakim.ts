// Bakım ürünleri ve alışveriş listesi: ürün türleri ve kurallar (ekrandan bağımsız, saf işlevler).
// Süre kendiliğinden uydurulmaz: kullanıcı seçer ya da ürün bitince açılış gününden öğrenilir.
import { adresGuvenli } from './baglanti';
import { fiyatlarOku, type FiyatKaydi } from './indirim';
import type { Dil } from '@/i18n';
import type { Cinsiyet } from './kategoriler';

type Ad = Record<Dil, string>;
const a = (tr: string, en: string): Ad => ({ tr, en });

export interface BakimTuru {
  id: string;
  ad: Ad;
  cinsiyet?: Cinsiyet; // yalnız bu profilde görünür
  kimli?: boolean; // mağazada kadın ve erkek için ayrı satılır: aramaya cinsiyet eklenir
}
export interface BakimGrubu {
  id: string;
  ad: Ad;
  cinsiyet?: Cinsiyet; // yalnız bu profilde (profil seçilmemişse hepsi) görünür
  turler: BakimTuru[];
}

export const BAKIM_GRUPLARI: BakimGrubu[] = [
  { id: 'cilt', ad: a('Cilt', 'Skin'), turler: [
    { id: 'yuz-temizleyici', ad: a('Yüz temizleyici', 'Face wash'), kimli: true }, { id: 'nemlendirici', ad: a('Yüz nemlendirici', 'Moisturiser'), kimli: true }, { id: 'gunes-kremi', ad: a('Güneş kremi', 'Sunscreen') },
    { id: 'serum', ad: a('Serum', 'Serum') }, { id: 'tonik', ad: a('Tonik', 'Toner') }, { id: 'goz-kremi', ad: a('Göz kremi', 'Eye cream'), kimli: true },
    { id: 'peeling', ad: a('Yüz peelingi', 'Face scrub') }, { id: 'yuz-maskesi', ad: a('Yüz maskesi', 'Face mask') }, { id: 'dudak-balmi', ad: a('Dudak balmı', 'Lip balm') },
    { id: 'misel-su', ad: a('Misel su', 'Micellar water'), cinsiyet: 'kadin' },
  ] },
  { id: 'sakal', ad: a('Sakal ve tıraş', 'Beard & shave'), cinsiyet: 'erkek', turler: [
    { id: 'tiras-kopugu', ad: a('Tıraş köpüğü', 'Shaving foam') }, { id: 'tiras-jeli', ad: a('Tıraş jeli', 'Shaving gel') }, { id: 'tiras-bicagi', ad: a('Tıraş bıçağı', 'Razor blades') },
    { id: 'tiras-sonrasi', ad: a('Tıraş losyonu', 'Aftershave') }, { id: 'sakal-yagi', ad: a('Sakal yağı', 'Beard oil') }, { id: 'sakal-balmi', ad: a('Sakal balmı', 'Beard balm') },
    { id: 'sakal-sampuani', ad: a('Sakal şampuanı', 'Beard wash') },
  ] },
  { id: 'makyaj', ad: a('Makyaj', 'Make-up'), cinsiyet: 'kadin', turler: [
    { id: 'makyaj-bazi', ad: a('Makyaj bazı', 'Primer') }, { id: 'fondoten', ad: a('Fondöten', 'Foundation') }, { id: 'kapatici', ad: a('Kapatıcı', 'Concealer') },
    { id: 'pudra', ad: a('Pudra', 'Powder') }, { id: 'allik', ad: a('Allık', 'Blush') }, { id: 'aydinlatici', ad: a('Aydınlatıcı', 'Highlighter') },
    { id: 'maskara', ad: a('Maskara', 'Mascara') }, { id: 'eyeliner', ad: a('Eyeliner', 'Eyeliner') }, { id: 'far', ad: a('Göz farı', 'Eyeshadow') },
    { id: 'kas-kalemi', ad: a('Kaş kalemi', 'Brow pencil') }, { id: 'ruj', ad: a('Ruj', 'Lipstick') }, { id: 'dudak-kalemi', ad: a('Dudak kalemi', 'Lip liner') },
    { id: 'dudak-parlaticisi', ad: a('Dudak parlatıcısı', 'Lip gloss') }, { id: 'makyaj-temizleyici', ad: a('Makyaj temizleyici', 'Make-up remover') }, { id: 'makyaj-sungeri', ad: a('Makyaj süngeri', 'Make-up sponge') },
  ] },
  { id: 'tirnak', ad: a('Tırnak', 'Nails'), cinsiyet: 'kadin', turler: [
    { id: 'oje', ad: a('Oje', 'Nail polish') }, { id: 'aseton', ad: a('Aseton', 'Nail polish remover') }, { id: 'tirnak-bakim', ad: a('Tırnak bakım yağı', 'Cuticle oil') },
    { id: 'tirnak-torpusu', ad: a('Tırnak törpüsü', 'Nail file') },
  ] },
  { id: 'sac', ad: a('Saç', 'Hair'), turler: [
    { id: 'sampuan', ad: a('Şampuan', 'Shampoo'), kimli: true }, { id: 'sac-kremi', ad: a('Saç kremi', 'Conditioner') }, { id: 'sac-maskesi', ad: a('Saç maskesi', 'Hair mask'), cinsiyet: 'kadin' },
    { id: 'sac-yagi', ad: a('Saç bakım yağı', 'Hair oil') }, { id: 'sac-waxi', ad: a('Saç waxı', 'Hair wax'), cinsiyet: 'erkek' }, { id: 'sac-jolesi', ad: a('Saç jölesi', 'Hair gel'), cinsiyet: 'erkek' },
    { id: 'sac-spreyi', ad: a('Saç spreyi', 'Hair spray'), cinsiyet: 'kadin' }, { id: 'isi-koruyucu', ad: a('Isı koruyucu', 'Heat protectant'), cinsiyet: 'kadin' }, { id: 'sac-sekillendirici', ad: a('Saç şekillendirici', 'Styling product') },
    { id: 'kuru-sampuan', ad: a('Kuru şampuan', 'Dry shampoo') }, { id: 'sac-boyasi', ad: a('Saç boyası', 'Hair colour'), kimli: true },
  ] },
  { id: 'vucut', ad: a('Vücut', 'Body'), turler: [
    { id: 'dus-jeli', ad: a('Duş jeli', 'Shower gel'), kimli: true }, { id: 'sabun', ad: a('Sabun', 'Soap') }, { id: 'deodorant', ad: a('Deodorant', 'Deodorant'), kimli: true },
    { id: 'vucut-losyonu', ad: a('Vücut losyonu', 'Body lotion') }, { id: 'vucut-spreyi', ad: a('Vücut spreyi', 'Body mist'), cinsiyet: 'kadin' }, { id: 'el-kremi', ad: a('El kremi', 'Hand cream') },
    { id: 'tuy-dokucu', ad: a('Tüy dökücü', 'Hair removal'), kimli: true }, { id: 'agda', ad: a('Ağda bandı', 'Wax strips'), cinsiyet: 'kadin' }, { id: 'kadin-jileti', ad: a('Kadın tıraş bıçağı', 'Women’s razor'), cinsiyet: 'kadin' },
    { id: 'pamuk', ad: a('Pamuk', 'Cotton pads') },
  ] },
  { id: 'hijyen', ad: a('Kadın hijyeni', 'Feminine care'), cinsiyet: 'kadin', turler: [
    { id: 'ped', ad: a('Hijyenik ped', 'Pads') }, { id: 'gunluk-ped', ad: a('Günlük ped', 'Panty liners') }, { id: 'tampon', ad: a('Tampon', 'Tampons') },
    { id: 'intim', ad: a('İntim yıkama jeli', 'Intimate wash') },
  ] },
  { id: 'agiz', ad: a('Ağız', 'Oral care'), turler: [
    { id: 'dis-macunu', ad: a('Diş macunu', 'Toothpaste') }, { id: 'dis-fircasi', ad: a('Diş fırçası', 'Toothbrush') }, { id: 'agiz-suyu', ad: a('Ağız bakım suyu', 'Mouthwash') },
    { id: 'dis-ipi', ad: a('Diş ipi', 'Dental floss') },
  ] },
];
export const DIGER_GRUP = 'diger';

export type BakimDurumu = 'var' | 'azaldi' | 'bitti';
export const BAKIM_DURUMLARI: BakimDurumu[] = ['var', 'azaldi', 'bitti'];

export interface BakimUrunu {
  id: string;
  tur?: string; // BAKIM_GRUPLARI'ndaki tür; yoksa kullanıcının yazdığı ürün
  ad?: string; // marka / ürün adı; tür yoksa zorunlu
  durum: BakimDurumu;
  acilis?: string; // 'YYYY-AA-GG'
  sure?: number; // gün: bir ürün ne kadar dayanıyor
}

export interface ListeOgesi {
  id: string;
  bakimId?: string; // bakım ürünü: adı üründen okunur
  parca?: { kategori: string; altKategori: string; renk?: string; kumas?: string }; // önerilen kıyafet
  ad?: string; // elle yazılan ya da bağlantıdan okunan ürün adı
  adres?: string; // yapıştırılan ürün bağlantısı
  magaza?: string;
  fiyatlar?: FiyatKaydi[]; // kullanıcının mağazada görüp yazdığı fiyatlar, eskiden yeniye
  foto?: string; // kıyafetin görseli (ekran görüntüsünden kırpılmış); fotoDepo ref, yedekte data: adresi
}

export interface BakimVerisi {
  urunler: BakimUrunu[];
  liste: ListeOgesi[];
}
export const BOS_BAKIM: BakimVerisi = { urunler: [], liste: [] };

export const bakimTuru = (id?: string) => BAKIM_GRUPLARI.flatMap((g) => g.turler).find((t) => t.id === id);
export const bakimGrubu = (u: Pick<BakimUrunu, 'tur'>) => BAKIM_GRUPLARI.find((g) => g.turler.some((t) => t.id === u.tur))?.id ?? DIGER_GRUP;
const gorunur = (x: { cinsiyet?: Cinsiyet } | undefined, c: Cinsiyet | null) => !x?.cinsiyet || !c || x.cinsiyet === c;
export const profilinGruplari = (c: Cinsiyet | null) => BAKIM_GRUPLARI.filter((g) => gorunur(g, c)).map((g) => ({ ...g, turler: g.turler.filter((t) => gorunur(t, c)) }));
/** Öteki cinsiyetin ürünü ekranda gösterilmez; kayıt silinmez, profil değişirse geri gelir. */
export const profilinUrunu = (u: Pick<BakimUrunu, 'tur'>, c: Cinsiyet | null) => gorunur(bakimTuru(u.tur), c) && gorunur(BAKIM_GRUPLARI.find((g) => g.turler.some((t) => t.id === u.tur)), c);
export const profilinListesi = (v: BakimVerisi, c: Cinsiyet | null) => {
  const gizli = new Set(v.urunler.filter((u) => !profilinUrunu(u, c)).map((u) => u.id));
  return v.liste.filter((o) => !o.bakimId || !gizli.has(o.bakimId));
};
/** Mağazada aranacak söz: "erkek deodorant"; marka yazılmışsa marka yeter. */
export function bakimAramaSozu(u: BakimUrunu, c: Cinsiyet | null): string {
  const tur = bakimTuru(u.tur);
  if (!tur) return u.ad ?? '';
  return [u.ad ?? (tur.kimli && c ? (c === 'kadin' ? 'kadın' : 'erkek') : ''), tur.ad.tr].filter(Boolean).join(' ');
}
export const urunAdi = (u: BakimUrunu, dil: Dil) => bakimTuru(u.tur)?.ad[dil] ?? u.ad ?? '';

const GUN = 86400000;
const gunNo = (g: string) => {
  const [y, a2, d] = g.split('-').map(Number);
  return Math.round(Date.UTC(y, a2 - 1, d) / GUN);
};
/** Tahmini kalan gün; açılış ya da süre bilinmiyorsa null. */
export function kalanGun(u: BakimUrunu, bugun: string): number | null {
  if (u.durum !== 'var' || !u.acilis || !u.sure) return null;
  return gunNo(u.acilis) + u.sure - gunNo(bugun);
}
export const UYARI_GUNU = 7;

/** Durum değişince liste de değişir: azalan ve biten listeye girer, "var" olan listeden düşer. */
export function durumDegistir(v: BakimVerisi, id: string, durum: BakimDurumu, bugun: string): BakimVerisi {
  const u = v.urunler.find((x) => x.id === id);
  if (!u || u.durum === durum) return v;
  const yeni: BakimUrunu = { ...u, durum };
  if (durum === 'bitti' && u.acilis) {
    // Bu ürünün gerçekte kaç gün dayandığını öğren (bir haftadan kısası yanlış basma sayılır)
    const gun = gunNo(bugun) - gunNo(u.acilis);
    if (gun >= 7) yeni.sure = gun;
  }
  const liste = v.liste.filter((x) => x.bakimId !== id);
  const vardi = v.liste.find((x) => x.bakimId === id);
  return {
    urunler: v.urunler.map((x) => (x.id === id ? yeni : x)),
    liste: durum === 'var' ? liste : vardi ? v.liste : [...v.liste, { id: `bakim-${id}`, bakimId: id }],
  };
}

/** "Aldım": listeden düşer; bakım ürünü yeniden "var" olur ve bugün açılmış sayılır. */
export function alindi(v: BakimVerisi, ogeId: string, bugun: string): BakimVerisi {
  const o = v.liste.find((x) => x.id === ogeId);
  return {
    urunler: o?.bakimId ? v.urunler.map((u) => (u.id === o.bakimId ? { ...u, durum: 'var', acilis: bugun } : u)) : v.urunler,
    liste: v.liste.filter((x) => x.id !== ogeId),
  };
}

export function urunSil(v: BakimVerisi, id: string): BakimVerisi {
  return { urunler: v.urunler.filter((u) => u.id !== id), liste: v.liste.filter((x) => x.bakimId !== id) };
}

/** Yedekten gelen ya da cihazda saklanan veriyi denetler; bozuk kayıt atlanır. */
export function bakimOku(ham: unknown): BakimVerisi {
  const v = (ham ?? {}) as Partial<BakimVerisi>;
  const metin = (x: unknown): x is string => typeof x === 'string' && !!x.trim();
  const urunler = (Array.isArray(v.urunler) ? v.urunler : []).filter(
    (u) => !!u && metin(u.id) && (metin(u.ad) || !!bakimTuru(u.tur)) && BAKIM_DURUMLARI.includes(u.durum),
  );
  const idler = new Set(urunler.map((u) => u.id));
  const liste = (Array.isArray(v.liste) ? v.liste : []).filter(
    (o) => !!o && metin(o.id) && (o.bakimId ? idler.has(o.bakimId) : metin(o.ad) || (!!o.parca && metin(o.parca.altKategori))),
  );
  // Yedekten gelen bağlantı yalnız http(s) olabilir
  return { urunler, liste: liste.map((o) => ({ ...o, adres: adresGuvenli(o.adres) ? o.adres : undefined, fiyatlar: fiyatlarOku(o.fiyatlar) })) };
}

/** Yedekteki kayıtlardan cihazda olmayanlar eklenir. */
export function bakimBirlestir(eski: BakimVerisi, gelen: BakimVerisi): BakimVerisi {
  const u = new Set(eski.urunler.map((x) => x.id));
  const l = new Set(eski.liste.map((x) => x.id));
  const adresler = new Set(eski.liste.flatMap((x) => x.adres ?? [])); // aynı ürün bağlantıdan yeniden eklenmişse ikinci kez gelmesin
  const yeniUrunler = gelen.urunler.filter((x) => !u.has(x.id));
  const yeni = new Set(yeniUrunler.map((x) => x.id));
  return {
    urunler: [...eski.urunler, ...yeniUrunler],
    // Cihazdaki ürünün listesi cihazdaki duruma göredir: yedekteki eski kaydı onu geri getirmez
    liste: [...eski.liste, ...gelen.liste.filter((x) => !l.has(x.id) && !(x.adres && adresler.has(x.adres)) && (!x.bakimId || yeni.has(x.bakimId)))],
  };
}

/** Mağazaların kendi arama sayfası (adresler 27 Aralık 2026'da denendi). Sepet, fiyat ve stok orada. */
export function bakimMagazalari(aranan: string): { ad: string; adres: string }[] {
  const q = encodeURIComponent(aranan);
  return [
    { ad: 'Gratis', adres: `https://www.gratis.com/search?q=${q}` },
    { ad: 'Watsons', adres: `https://www.watsons.com.tr/search/${q}` },
    { ad: 'Rossmann', adres: `https://www.rossmann.com.tr/catalogsearch/result/?q=${q}` },
    { ad: 'Trendyol', adres: `https://www.trendyol.com/sr?q=${q}` },
  ];
}
