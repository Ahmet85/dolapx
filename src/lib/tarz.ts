// "Tarz Yap" kural motoru: DEVIR.md bölüm 6'daki kurallarla gardıroptan kombin kurar.
// Yapay zekâ bağlanınca seçim ve açıklama ona bırakılabilir; bu motor yine ön eleme yapar.
import { NOTR_RENKLER } from './etiketler';
import type { Parca } from './gardirop';
import type { TarzTercihi } from './profil';
import type { ParfumOnerisi } from './parfum';
import { EN_COK_IDDIALI, iddiali, renklerKavgali, tekRengeBogulmus, turlerCatisir } from './uyumKurallari';

// Bir parçanın kombindeki yeri
export type Rol = 'ust' | 'alt' | 'tek' | 'takim' | 'dis' | 'ayakkabi' | 'canta' | 'bas' | 'atki' | 'taki' | 'aksesuar';
const GOVDE: Rol[] = ['ust', 'alt', 'tek', 'takim'];
export const ANA_ROLLER: Rol[] = [...GOVDE, 'dis', 'ayakkabi'];
export const AKSESUAR_ROLLERI: Rol[] = ['canta', 'bas', 'atki', 'taki', 'aksesuar'];

export function rolu(p: Pick<Parca, 'kategori' | 'altKategori'>): Rol {
  switch (p.kategori) {
    case 'ust':
    case 'alt':
    case 'tek':
    case 'takim':
    case 'dis':
    case 'ayakkabi':
    case 'canta':
    case 'atki':
    case 'taki':
      return p.kategori;
    case 'sapka':
      return 'bas';
    case 'spor':
      return p.altKategori === 'spor-ustu' ? 'ust' : 'alt';
    case 'ev':
      if (p.altKategori === 'ev-ustu') return 'ust';
      if (p.altKategori === 'ev-alti') return 'alt';
      if (p.altKategori === 'sabahlik') return 'dis';
      return 'tek'; // pijama takımı
    case 'tesettur':
      if (ORTULER.includes(p.altKategori)) return 'bas';
      if (p.altKategori === 'tunik') return 'ust';
      if (p.altKategori === 'abaya') return 'tek';
      if (p.altKategori === 'ferace' || p.altKategori === 'kap') return 'dis';
      return 'aksesuar'; // bone
    default:
      return 'aksesuar';
  }
}

// Kombin sırası: kolajda ve listelerde bu sırayla görünür
const ROL_SIRASI: Rol[] = ['dis', 'takim', 'tek', 'ust', 'alt', 'ayakkabi', 'canta', 'bas', 'atki', 'taki', 'aksesuar'];
export function roleGoreSirala<T extends { rol: Rol }>(liste: T[]): T[] {
  return [...liste].sort((a, b) => ROL_SIRASI.indexOf(a.rol) - ROL_SIRASI.indexOf(b.rol));
}

/** Başörtüsü olarak sayılan parçalar (tesettür modunda her kombine biri eklenir). */
export const ORTULER = ['esarp', 'sal-ortu'];

export type EtkinlikId =
  | 'gunluk' | 'is' | 'aksam' | 'randevu' | 'dugun' | 'spor' | 'seyahat' | 'ev'
  | 'kina' | 'nisan' | 'bayram' | 'taziye' | 'mulakat' | 'mezuniyet' | 'sunnet';

export interface Etkinlik {
  id: EtkinlikId;
  resmiyet: number; // hedef resmiyet (1 spor … 5 resmi)
  ozel?: boolean; // "Özel günler" grubunda görünür
  koyu?: boolean; // yalnız koyu renkler, sade desenler, takı yok (taziye / mevlit)
  sade?: boolean; // en fazla bir vurgu rengi, gösterişli desen yok (iş görüşmesi)
  beyazYok?: boolean; // beyaz/krem elbise gelinin rengi: önerilmez
  renkli?: string[]; // bu renkler öne çıkar (kınada kırmızı tonlar)
  yeniOnde?: boolean; // az giyilenler öne çıkar (bayramlık)
  ev?: boolean; // evde: pijama / ev giyimi yalnız burada önerilir; valiz ve eksik önerisine girmez
}
export const ETKINLIKLER: Etkinlik[] = [
  { id: 'gunluk', resmiyet: 2 },
  { id: 'is', resmiyet: 4 },
  { id: 'aksam', resmiyet: 4 },
  { id: 'randevu', resmiyet: 3 },
  { id: 'dugun', resmiyet: 5, beyazYok: true },
  { id: 'spor', resmiyet: 1 },
  { id: 'seyahat', resmiyet: 2 },
  { id: 'ev', resmiyet: 1, ev: true },
  { id: 'kina', resmiyet: 4, ozel: true, beyazYok: true, renkli: ['kirmizi', 'bordo', 'mor', 'pembe', 'altin'] },
  { id: 'nisan', resmiyet: 4, ozel: true, beyazYok: true },
  { id: 'bayram', resmiyet: 3, ozel: true, yeniOnde: true },
  { id: 'taziye', resmiyet: 3, ozel: true, koyu: true },
  { id: 'mulakat', resmiyet: 4, ozel: true, sade: true },
  { id: 'mezuniyet', resmiyet: 4, ozel: true },
  { id: 'sunnet', resmiyet: 3, ozel: true },
];
export const etkinlikBul = (id: EtkinlikId): Etkinlik => ETKINLIKLER.find((e) => e.id === id) ?? ETKINLIKLER[0];

// Taziyede uygun koyu tonlar; gösterişli desenler
const KOYU_RENKLER = new Set(['siyah', 'lacivert', 'antrasit', 'gri', 'kahve']);
const GOSTERISLI_DESEN = ['cicekli', 'hayvan', 'kamuflaj', 'puantiyeli', 'desenli'];
// Tesettürde önerilmeyen parçalar
const TESETTURE_UYMAZ = ['sort', 'atlet', 'spor-sortu', 'terlik', 'tayt'];

export type HavaId = 'sicak' | 'ilik' | 'serin' | 'soguk' | 'yagmur';
type Aralik = [enAz: number, enCok: number, ideal: number];
interface HavaKurali {
  mevsimler: string[];
  govde: Aralik; // üst, alt, tek parça, takım için kalınlık (1 çok ince … 5 çok kalın)
  dis: Aralik | null; // null: dış giyim önerilmez
  disZorunlu: boolean;
  ayakkabi: Aralik;
}
const HAVALAR: Record<HavaId, HavaKurali> = {
  sicak: { mevsimler: ['yaz'], govde: [1, 3, 1.5], dis: null, disZorunlu: false, ayakkabi: [1, 3, 2] },
  ilik: { mevsimler: ['ilkbahar', 'sonbahar', 'yaz'], govde: [1, 4, 2.5], dis: [1, 3, 2], disZorunlu: false, ayakkabi: [1, 4, 2.5] },
  serin: { mevsimler: ['ilkbahar', 'sonbahar'], govde: [2, 5, 3], dis: [2, 5, 3.5], disZorunlu: true, ayakkabi: [2, 5, 3] },
  soguk: { mevsimler: ['kis'], govde: [2, 5, 3.5], dis: [3, 5, 4.5], disZorunlu: true, ayakkabi: [2, 5, 4] },
  yagmur: { mevsimler: ['ilkbahar', 'sonbahar', 'kis'], govde: [2, 5, 3], dis: [2, 5, 3.5], disZorunlu: true, ayakkabi: [2, 5, 3] },
};
export const HAVA_IDLERI = Object.keys(HAVALAR) as HavaId[];

/** Şehir/hava bilgisi yokken mevsime göre hava tahmini. */
export function mevsimHavasi(t: Date = new Date()): HavaId {
  const ay = t.getMonth(); // 0 = Ocak
  if (ay <= 1 || ay === 11) return 'soguk';
  if (ay <= 3 || ay >= 9) return 'serin';
  if (ay === 4 || ay === 8) return 'ilik';
  return 'sicak';
}

const ACIK_AYAKKABI = ['sandalet', 'terlik'];
const SPORCU = ['spor', 'spor-ayakkabi', 'esofman', 'sweatshirt', 'tayt', 'spor-ustu', 'spor-sortu'];
const SPORA_UYMAZ = ['jean', 'pantolon', 'etek', 'gomlek', 'bluz', 'kazak', 'elbise', 'tulum', 'bot', 'ceket', 'blazer', 'kaban', 'trenckot'];
const NOTR = new Set([...NOTR_RENKLER, 'altin', 'gumus']);

/**
 * Parça türüne göre makul resmiyet aralığı. Kullanıcının etiketi aralıktaysa aynen kullanılır, dışındaysa
 * kenara çekilir (ör. 1 girilmiş sneaker 2 sayılır, 5 girilmiş loafer 4). Kurallar bu "etkin" değerle çalışır.
 */
const RESMIYET_ARALIGI: Record<string, [number, number]> = {
  tisort: [1, 2], gomlek: [2, 5], bluz: [2, 4], kazak: [2, 4], hirka: [2, 3], sweatshirt: [1, 2], atlet: [1, 2],
  pantolon: [2, 5], jean: [2, 3], sort: [1, 2], etek: [2, 5], esofman: [1, 1],
  elbise: [2, 5], tulum: [2, 4], 'takim-elbise': [4, 5], dopiyes: [3, 5],
  ceket: [2, 4], blazer: [3, 5], mont: [1, 3], kaban: [3, 5], trenckot: [3, 4], yelek: [2, 4],
  'spor-ayakkabi': [2, 3], bot: [2, 4], klasik: [4, 5], loafer: [3, 4], topuklu: [3, 5], babet: [2, 4], sandalet: [1, 3], terlik: [1, 1],
  tayt: [1, 1], 'spor-ustu': [1, 1], 'spor-sortu': [1, 1],
  'pijama-takimi': [1, 1], 'ev-ustu': [1, 1], 'ev-alti': [1, 1], sabahlik: [1, 1],
  tunik: [2, 4], ferace: [3, 5], kap: [3, 5], abaya: [3, 5],
};
export function etkinResmiyet(p: Pick<Parca, 'altKategori' | 'resmiyet'>): number {
  const a = RESMIYET_ARALIGI[p.altKategori];
  return a ? Math.min(a[1], Math.max(a[0], p.resmiyet)) : p.resmiyet;
}

/** Spor giyim: Spor kategorisi ve eşofman altı. Yalnız Spor ve Ev etkinliğinde önerilir (sneaker ve sweatshirt serbest). */
export const sporGiyimMi = (p: Pick<Parca, 'kategori' | 'altKategori'>) => p.kategori === 'spor' || p.altKategori === 'esofman';
/** Ev giyimi / pijama: yalnız Ev etkinliğinde önerilir. */
export const evGiyimiMi = (p: Pick<Parca, 'kategori'>) => p.kategori === 'ev';

/** Gövde parçaları ve ayakkabı arasında en büyük resmiyet farkı; dış giyim bunlardan en fazla 1 uzaklaşabilir. */
export const EN_COK_RESMIYET_FARKI = 1;

export interface KombinOgesi {
  parca: Parca;
  rol: Rol;
}

export type Neden =
  | { tur: 'resmiyet' }
  | { tur: 'tarz'; tarz: TarzTercihi }
  | { tur: 'hava' }
  | { tur: 'notr' }
  | { tur: 'vurgu'; renk: string }
  | { tur: 'renkler'; sayi: number }
  | { tur: 'desen'; desen: string }
  | { tur: 'dis'; ad: string }
  | { tur: 'yeni'; ad: string }
  | { tur: 'kural' } // etkinliğin özel kuralı (taziye: koyu tonlar, kına: kırmızı…)
  | { tur: 'ortu'; ad: string };

export interface Kombin {
  anahtar: string; // ana parçalara göre; 👎 ve tekrar kontrolünde kullanılır
  ogeler: KombinOgesi[];
  nedenler: Neden[];
  aciklama?: string; // yapay zekâ stilistin açıklaması (varsa nedenlerin yerine gösterilir)
  parfum?: ParfumOnerisi; // kombine önerilen parfüm (lib/parfum.ts)
  ilham?: string; // stilistin dayandığı trend (lib/trendler.ts kimliği); yoksa kişisel tarz
}

/** Beğenilmeyen kombinlerin nedenlerinden öğrenilen puanlar (lib/zevk.ts). */
export interface Zevk {
  parca: (id: string) => number;
  kombin: (ogeler: KombinOgesi[], istek: Pick<TarzIstegi, 'etkinlik' | 'hava'>) => number;
}

export type Uyari = 'iskeletYok' | 'ayakkabiYok' | 'disYok' | 'gevsetildi' | 'ortuYok';

export interface TarzIstegi {
  etkinlik: EtkinlikId;
  hava: HavaId;
  sabitId?: string; // "bu parçayla"
  reddedilen: ReadonlySet<string>; // 👎 alan kombin anahtarları
  haric?: ReadonlySet<string>; // ekranda zaten gösterilenler (yeniden karıştırınca)
  dinlenen?: ReadonlySet<string>; // son önerilerde görünen parçalar: geri düşer, seçenek varsa başkası gelir
  zevk?: Zevk;
  tohum?: number; // verilmezse her çağrıda farklı öneriler
  tarzlar?: TarzTercihi[]; // profildeki tarz tercihleri: uyan parçalar öne çıkar
  adet?: number;
  tesettur?: boolean; // profilde tesettür modu: uzun/bol parçalar, her kombine başörtüsü
}

export function kombinAnahtari(ogeler: { parca: { id: string }; rol: Rol }[]): string {
  return ogeler
    .filter((o) => ANA_ROLLER.includes(o.rol))
    .map((o) => o.parca.id)
    .sort()
    .join('+');
}

// Tekrarlanabilir rastgelelik (aynı tohum → aynı öneriler)
function tohumlu(t: number) {
  let a = t >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Parçanın bir tarza yatkınlığı (0 nötr, artı: o tarza uygun). */
function tarzPuani(p: Parca, tarz: TarzTercihi): number {
  const notr = !p.renk || NOTR.has(p.renk);
  const duz = !p.desen || p.desen === 'duz';
  const sporcu = p.kategori === 'spor' || SPORCU.includes(p.altKategori);
  const tur = (liste: string[]) => liste.includes(p.altKategori);
  switch (tarz) {
    case 'klasik':
      return (p.resmiyet >= 3 && p.resmiyet <= 4 ? 0.4 : 0) + (notr ? 0.2 : 0) + (sporcu ? -0.3 : 0) +
        (tur(['blazer', 'kaban', 'trenckot', 'gomlek', 'loafer', 'klasik']) ? 0.3 : 0);
    case 'minimal':
      return (duz ? 0.3 : -0.3) + (notr ? 0.3 : 0);
    case 'sportif':
      return (sporcu ? 0.6 : 0) + (p.resmiyet <= 2 ? 0.2 : 0);
    case 'bohem':
      return (['cicekli', 'desenli', 'puantiyeli'].includes(p.desen ?? '') ? 0.5 : 0) +
        (['keten', 'viskon'].includes(p.kumas ?? '') ? 0.3 : 0) + (tur(['etek', 'elbise', 'sal', 'fular']) ? 0.2 : 0);
    case 'sokak':
      return (['oversize', 'bol'].includes(p.kalip ?? '') ? 0.4 : 0) + (tur(['jean', 'sweatshirt', 'spor-ayakkabi', 'bot', 'kasket', 'sirt']) ? 0.4 : 0);
    case 'sik':
      return (p.resmiyet >= 4 ? 0.4 : 0) + (tur(['loafer', 'topuklu', 'blazer', 'clutch', 'el', 'kolye', 'kupe']) ? 0.4 : 0) +
        (['ipek', 'kasmir', 'kadife'].includes(p.kumas ?? '') ? 0.3 : 0);
  }
}

function tarzOrtalamasi(p: Parca, tarzlar: TarzTercihi[]): number {
  return tarzlar.length ? tarzlar.reduce((t, x) => t + tarzPuani(p, x), 0) / tarzlar.length : 0;
}

/** Parçanın bu etkinlik ve havaya uygunluk puanı; null: önerilmez. */
function uygunluk(p: Parca, rol: Rol, hedefResmiyet: number, istek: TarzIstegi, tolerans: number): number | null {
  if (p.durum === 'temizlemede') return null;
  if (p.kategori === 'parfum') return null;
  if (evGiyimiMi(p) && istek.etkinlik !== 'ev') return null;
  if (sporGiyimMi(p) && istek.etkinlik !== 'spor' && istek.etkinlik !== 'ev') return null;
  const h = HAVALAR[istek.hava];
  const e = etkinlikBul(istek.etkinlik);
  const ortu = rol === 'bas' && ORTULER.includes(p.altKategori);
  if (ortu && !istek.tesettur) return null; // başörtüsü yalnız tesettür modunda kombine girer
  if (istek.tesettur) {
    if (TESETTURE_UYMAZ.includes(p.altKategori)) return null;
    if (rol === 'bas' && !ortu) return null; // şapka/bere başörtüsünün yerine geçmez
    if (rol === 'atki') return null;
  }
  if (e.koyu) {
    if (p.renk && !KOYU_RENKLER.has(p.renk) && rol !== 'aksesuar') return null;
    if (p.ikinciRenk && !KOYU_RENKLER.has(p.ikinciRenk) && rol !== 'aksesuar') return null;
    if (p.desen && GOSTERISLI_DESEN.includes(p.desen)) return null;
    if (rol === 'taki') return null;
  }
  if (e.sade && p.desen && GOSTERISLI_DESEN.includes(p.desen)) return null;
  if (e.beyazYok && rol === 'tek' && (p.renk === 'beyaz' || p.renk === 'krem')) return null;
  const anaMi = ANA_ROLLER.includes(rol);
  let puan = 0;

  const rFark = Math.abs(etkinResmiyet(p) - hedefResmiyet);
  // Dış giyim katmandır: hedeften 2 uzaklaşabilir (kot ve kazak üstüne kaban); kombin içi fark ayrıca denetlenir.
  if (rFark > (rol === 'dis' ? tolerans + (kisDisi(p, istek.hava) ? 2 : 1) : anaMi ? tolerans : ortu ? tolerans + 2 : tolerans + 1)) return null;
  puan -= rFark * 0.8;

  // Evde: dışarı ayakkabısı, dış giyim ve aksesuar yok; ev terliği ve sabahlık olabilir, hava kalınlığı bakılmaz
  if (e.ev) {
    if (rol === 'ayakkabi') return p.altKategori === 'terlik' ? puan : null;
    if (rol === 'dis') return p.altKategori === 'sabahlik' && istek.hava !== 'sicak' ? puan : null;
    if (!GOVDE.includes(rol)) return null;
    return puan + (evGiyimiMi(p) ? 1.5 : 0) + (p.kumas === 'pamuk' || p.kumas === 'triko' ? 0.2 : 0);
  }

  const aralik = GOVDE.includes(rol) ? h.govde : rol === 'dis' ? h.dis : rol === 'ayakkabi' ? h.ayakkabi : null;
  if (rol === 'dis' && !h.dis) return null;
  if (aralik) {
    if (p.sicaklik < aralik[0] || p.sicaklik > aralik[1]) return null;
    puan -= Math.abs(p.sicaklik - aralik[2]) * 0.5;
  }

  if (istek.etkinlik === 'spor' && ((anaMi && SPORA_UYMAZ.includes(p.altKategori)) || rol === 'canta' && p.altKategori !== 'sirt')) return null;
  if (istek.hava === 'sicak' && ['kazak', 'sweatshirt', 'hirka'].includes(p.altKategori) && p.sicaklik >= 3) return null;
  if ((istek.hava === 'soguk' || istek.hava === 'yagmur') && (p.altKategori === 'topuklu' || p.altKategori === 'babet')) {
    if (istek.etkinlik === 'gunluk' || istek.etkinlik === 'seyahat') return null;
    puan -= 2;
  }

  if (istek.hava === 'soguk' && anaMi && p.kumas === 'keten') return null;
  if (istek.hava === 'yagmur' && p.kumas === 'suet') return null;
  if (istek.hava !== 'sicak' && istek.hava !== 'ilik' && ACIK_AYAKKABI.includes(p.altKategori)) return null;
  if (istek.hava !== 'soguk' && (p.altKategori === 'bere' || p.altKategori === 'eldiven')) return null;
  if (istek.hava === 'sicak' && rol === 'atki' && p.altKategori !== 'fular') return null;
  if (istek.hava === 'soguk' && (rol === 'atki' || p.altKategori === 'bere' || p.altKategori === 'eldiven')) puan += 1;

  if (p.mevsimler.length > 0 && p.mevsimler.length < 4 && !p.mevsimler.some((m) => h.mevsimler.includes(m))) puan -= 1.5;

  if (p.sonGiyilme) {
    const gun = (Date.now() - Date.parse(p.sonGiyilme)) / 86400000;
    if (gun < 1) puan -= 2;
    else if (gun < 3) puan -= 1;
  }

  const sporcu = p.kategori === 'spor' || SPORCU.includes(p.altKategori);
  if (istek.etkinlik === 'spor' && sporcu) puan += 1.5;
  if (istek.etkinlik !== 'spor' && istek.etkinlik !== 'seyahat' && istek.etkinlik !== 'gunluk' && sporcu) puan -= 1;
  puan += tarzOrtalamasi(p, istek.tarzlar ?? []);

  if (e.renkli && (e.renkli.includes(p.renk ?? '') || e.renkli.includes(p.ikinciRenk ?? ''))) puan += 0.8;
  if (e.yeniOnde) puan += p.giyilmeSayisi === 0 ? 0.6 : p.giyilmeSayisi < 3 ? 0.3 : 0;
  if (e.sade && p.renk && NOTR.has(p.renk)) puan += 0.2;
  if (istek.tesettur) {
    if (p.kalip === 'dar') puan -= 0.6;
    else if (p.kalip === 'bol' || p.kalip === 'oversize') puan += 0.3;
    if (['tunik', 'ferace', 'kap', 'abaya'].includes(p.altKategori)) puan += 0.5;
    if (p.altKategori === 'tisort' || p.altKategori === 'spor-ustu') puan -= 0.5;
  }

  return puan;
}

/** Soğukta kalın mont/kaban: işe de montla gidilir, resmiyetçe bir basamak daha uzaklaşabilir. */
const kisDisi = (p: Parca, hava?: HavaId) => hava === 'soguk' && p.kategori === 'dis' && p.sicaklik >= 4;

/** Gövde + ayakkabı arası fark 1'i ya da dış giyimin onlardan uzaklığı 1'i (soğukta kalın dış giyimde 2'yi) aşıyor mu? */
export function resmiyetFarkiAsildi(ogeler: KombinOgesi[], hava?: HavaId): boolean {
  const govde = ogeler.filter((o) => ANA_ROLLER.includes(o.rol) && o.rol !== 'dis').map((o) => etkinResmiyet(o.parca));
  if (govde.length === 0) return false;
  const enAz = Math.min(...govde);
  const enCok = Math.max(...govde);
  if (enCok - enAz > EN_COK_RESMIYET_FARKI) return true;
  return ogeler.some((o) => o.rol === 'dis' && (etkinResmiyet(o.parca) > enCok + 1 || etkinResmiyet(o.parca) < enAz - (kisDisi(o.parca, hava) ? 2 : 1)));
}

export function vurguRenkleri(ogeler: KombinOgesi[]): string[] {
  const v = new Set<string>();
  for (const o of ogeler) {
    if (o.parca.altKategori === 'jean') continue; // jean her şeyle giyilir: nötr sayılır
    for (const r of [o.parca.renk, o.parca.ikinciRenk]) if (r && !NOTR.has(r)) v.add(r);
  }
  return [...v];
}

export function desenliler(ogeler: KombinOgesi[]): string[] {
  return ogeler.map((o) => o.parca.desen).filter((d): d is string => !!d && d !== 'duz');
}

/** Bir kombinde en çok canlı renk; iş görüşmesinde bir. */
const EN_COK_VURGU = 2;

/**
 * Renk, desen ve tür kurallarına uyuyorsa uyum puanı, uymuyorsa null.
 * gevsek: dolapta kurala uyan hiç kombin yoksa renk kuralları elemez, puan düşürür (tür kuralları hep geçerli).
 */
function uyum(ogeler: KombinOgesi[], istek: Pick<TarzIstegi, 'etkinlik' | 'hava'>, gevsek = false, enCok = EN_COK_VURGU): number | null {
  const etk = etkinlikBul(istek.etkinlik);
  const renkler = vurguRenkleri(ogeler);
  const v = renkler.length;
  const fazla = Math.max(0, v - (etk.sade ? 1 : enCok)) + (renklerKavgali(renkler) ? 1 : 0) + (tekRengeBogulmus(ogeler.map((o) => o.parca), NOTR) ? 1 : 0) + Math.max(0, ogeler.filter((o) => iddiali(o.parca)).length - EN_COK_IDDIALI);
  if (fazla && (!gevsek || v > 3)) return null;
  if (turlerCatisir(ogeler, etk, istek.hava)) return null;
  const d = desenliler(ogeler).length;
  if (d > 1) return null;
  let puan = [0.4, 0.7, 0.2, -0.4][v] + (d === 1 ? 0.3 : 0) - fazla;
  const ust = ogeler.find((o) => o.rol === 'ust')?.parca;
  const alt = ogeler.find((o) => o.rol === 'alt')?.parca;
  if (ust?.renk && ust.renk === alt?.renk && !NOTR.has(ust.renk)) puan -= 0.5; // aynı canlı renk baştan aşağı
  // Blazerın altına en çok lacivert kumaş pantolon yakışır (takım görünümü)
  if (alt?.altKategori === 'pantolon' && alt.renk === 'lacivert' && ogeler.some((o) => o.parca.altKategori === 'blazer')) puan += 0.35;
  if (resmiyetFarkiAsildi(ogeler, istek.hava)) return null;
  // Takımın kendi ceketi var: üstüne blazer ya da ceket giyilmez
  if (ogeler.some((o) => o.rol === 'takim') && ogeler.some((o) => o.rol === 'dis' && ['blazer', 'ceket'].includes(o.parca.altKategori))) return null;
  return puan;
}

/**
 * Henüz dolapta olmayan bir parça bu etkinlik ve havada ne işe yarar? (lib/ihtiyac.ts)
 * uyanlar: onunla kurallara uyan tam bir kombine girebilen dolap parçaları; secenek: aynı işi şimdiden gören parça sayısı.
 * Parça bu istekte giyilemiyorsa null. enCokVurgu: kombinde kaç canlı renge izin verilir.
 */
export function adayEtkisi(aday: Parca, parcalar: Parca[], istek: TarzIstegi, enCokVurgu = EN_COK_VURGU): { uyanlar: string[]; secenek: number; puan: number } | null {
  const etk = etkinlikBul(istek.etkinlik);
  const h = HAVALAR[istek.hava];
  const mevsimi = (p: Parca) => !p.mevsimler.length || p.mevsimler.length === 4 || p.mevsimler.some((m) => h.mevsimler.includes(m));
  const uygun = (p: Parca) => mevsimi(p) && uygunluk(p, rolu(p), etk.resmiyet, istek, 1) !== null;
  const adayRol = rolu(aday);
  const puan = mevsimi(aday) ? uygunluk(aday, adayRol, etk.resmiyet, istek, 1) : null;
  if (puan === null) return null;

  const dolap = parcalar.filter(uygun);
  const secenek = dolap.filter((p) => rolu(p) === adayRol && (ANA_ROLLER.includes(adayRol) || p.altKategori === aday.altKategori)).length;
  const al = (rol: Rol) => (rol === adayRol ? [aday] : dolap.filter((p) => rolu(p) === rol));
  const iskeletler: KombinOgesi[][] = [];
  if (adayRol !== 'tek' && adayRol !== 'takim') for (const u of al('ust')) for (const a of al('alt')) iskeletler.push([{ parca: u, rol: 'ust' }, { parca: a, rol: 'alt' }]);
  if (adayRol !== 'ust' && adayRol !== 'alt') for (const rol of ['tek', 'takim'] as Rol[]) for (const p of al(rol)) iskeletler.push([{ parca: p, rol }]);
  const bosluk = (liste: Parca[]): (Parca | null)[] => (liste.length ? liste : [null]);
  const ayakkabilar = bosluk(al('ayakkabi'));
  const disler: (Parca | null)[] = adayRol === 'dis' ? [aday] : !h.dis ? [null] : h.disZorunlu ? bosluk(al('dis')) : [null, ...al('dis')];
  const ek: KombinOgesi[] = ANA_ROLLER.includes(adayRol) ? [] : [{ parca: aday, rol: adayRol }];

  const uyanlar = new Set<string>();
  for (const i of iskeletler)
    for (const ay of ayakkabilar)
      for (const d of disler) {
        const kimler = [...i.map((o) => o.parca), ...(ay ? [ay] : []), ...(d ? [d] : [])].filter((p) => p !== aday);
        if (kimler.every((p) => uyanlar.has(p.id))) continue; // hepsi zaten sayıldı
        const ogeler = [...i, ...ek];
        if (ay) ogeler.push({ parca: ay, rol: 'ayakkabi' });
        if (d) ogeler.push({ parca: d, rol: 'dis' });
        if (uyum(ogeler, istek, false, enCokVurgu) !== null) for (const p of kimler) uyanlar.add(p.id);
      }
  return { uyanlar: [...uyanlar], secenek, puan };
}

interface Aday {
  ogeler: KombinOgesi[];
  puan: number;
  anahtar: string;
}

function benzerlik(a: Aday, b: Aday): number {
  const ia = a.ogeler.filter((o) => ANA_ROLLER.includes(o.rol)).map((o) => o.parca.id);
  const ib = new Set(b.ogeler.filter((o) => ANA_ROLLER.includes(o.rol)).map((o) => o.parca.id));
  const ortak = ia.filter((id) => ib.has(id)).length;
  return ortak / Math.max(1, Math.min(ia.length, ib.size));
}

export interface TarzSonucu {
  kombinler: Kombin[];
  uyarilar: Uyari[];
}

const RAHATLAR: EtkinlikId[] = ['is', 'aksam', 'kina', 'mezuniyet'];

export function tarzYap(parcalar: Parca[], istek: TarzIstegi): TarzSonucu {
  // Resmiyet farkı esnetilmez: uymayan kombin önermektense az kombin önermek iyidir.
  const sonuc = dene(parcalar, istek, 1);
  // Dolapta bu etkinliğe yetecek resmî parça hiç yoksa (genç dolap, "Akşam") bir basamak rahatı, notuyla önerilir
  if (sonuc.kombinler.length || !RAHATLAR.includes(istek.etkinlik)) return sonuc;
  if (istek.haric?.size && dene(parcalar, { ...istek, haric: undefined }, 1).kombinler.length) return sonuc; // hepsi gösterildi
  const rahat = dene(parcalar, istek, 1, 1);
  if (!rahat.kombinler.length) return sonuc;
  const kombinler = rahat.kombinler.map((k) => ({ ...k, nedenler: k.nedenler.filter((n) => n.tur !== 'resmiyet') }));
  return { kombinler, uyarilar: [...rahat.uyarilar, 'gevsetildi'] };
}

/** Ön eleme: parça bu istekte (etkinlik, hava, ev/spor kuralı, temizleme) kombine girebilir mi? */
export function parcaUygunMu(p: Parca, istek: TarzIstegi): boolean {
  return uygunluk(p, rolu(p), etkinlikBul(istek.etkinlik).resmiyet, istek, 1) !== null;
}

/**
 * Hazır bir kombinin (ör. yapay zekânın önerisi) kurallara uyup uymadığı: iskelet, ayakkabı, gerekirse dış giyim,
 * renk/desen sınırı ve resmiyet farkı. Uymuyorsa nedeni, uyuyorsa null.
 */
export function kombinKuralHatasi(ogeler: KombinOgesi[], istek: TarzIstegi): string | null {
  const roller = ogeler.map((o) => o.rol);
  const say = (r: Rol) => roller.filter((x) => x === r).length;
  const ustAlt = say('ust') >= 1 && say('alt') === 1;
  const tekParca = say('tek') + say('takim') === 1 && say('alt') === 0;
  if (!(ustAlt || tekParca)) return 'iskelet';
  if (say('ust') > 2 || say('ayakkabi') > 1 || say('dis') > 1) return 'fazla';
  const etk = etkinlikBul(istek.etkinlik);
  if (say('ayakkabi') === 0 && !etk.ev) return 'ayakkabi';
  const h = HAVALAR[istek.hava];
  if (!h.dis && say('dis') > 0 && !etk.ev) return 'dis';
  if (uyum(ogeler, istek) === null) return 'uyum';
  return null;
}

function dene(parcalar: Parca[], istek: TarzIstegi, tolerans: number, rahat = 0): TarzSonucu {
  const rastgele = tohumlu(istek.tohum ?? Date.now());
  const etk = etkinlikBul(istek.etkinlik);
  const hedef = etk.resmiyet - rahat;
  const h = HAVALAR[istek.hava];
  const uyarilar: Uyari[] = [];
  if (istek.tesettur && !parcalar.some((p) => rolu(p) === 'bas' && ORTULER.includes(p.altKategori))) uyarilar.push('ortuYok');
  const sabit = parcalar.find((p) => p.id === istek.sabitId);
  const sabitRol = sabit ? rolu(sabit) : null;

  // Her rol için en uygun adaylar
  const adaylar = new Map<Rol, { parca: Parca; puan: number }[]>();
  for (const p of parcalar) {
    const rol = rolu(p);
    let puan = uygunluk(p, rol, hedef, istek, tolerans);
    if (p.id === sabit?.id) puan = Math.max(puan ?? 0, 0) + 5; // kullanıcı bu parçayı istedi
    else if (sabitRol === rol && ANA_ROLLER.includes(rol)) continue; // aynı yere başka parça girmesin
    if (puan === null) continue;
    if (istek.dinlenen?.has(p.id) && p.id !== sabit?.id) puan -= 3;
    if (p.id !== sabit?.id) puan += istek.zevk?.parca(p.id) ?? 0;
    const liste = adaylar.get(rol) ?? [];
    liste.push({ parca: p, puan });
    adaylar.set(rol, liste);
  }
  for (const [rol, liste] of adaylar) adaylar.set(rol, liste.sort((a, b) => b.puan - a.puan).slice(0, AKSESUAR_ROLLERI.includes(rol) ? 20 : 8));
  const al = (rol: Rol) => adaylar.get(rol) ?? [];

  // Gövde iskeleti: (üst + alt) | tek parça | takım
  const iskeletler: { ogeler: KombinOgesi[]; puan: number }[] = [];
  for (const u of al('ust'))
    for (const a of al('alt')) iskeletler.push({ ogeler: [{ parca: u.parca, rol: 'ust' }, { parca: a.parca, rol: 'alt' }], puan: u.puan + a.puan });
  for (const rol of ['tek', 'takim'] as Rol[]) for (const x of al(rol)) iskeletler.push({ ogeler: [{ parca: x.parca, rol }], puan: x.puan + 0.3 });
  if (iskeletler.length === 0) return { kombinler: [], uyarilar: ['iskeletYok'] };

  const ayakkabilar: ({ parca: Parca; puan: number } | null)[] = al('ayakkabi').length ? al('ayakkabi') : [null];
  if (ayakkabilar[0] === null && !etk.ev) uyarilar.push('ayakkabiYok');

  let disler: ({ parca: Parca; puan: number } | null)[];
  if (sabitRol === 'dis') disler = al('dis');
  else if (etk.ev) disler = [null, ...al('dis').slice(0, 1)];
  else if (!h.dis) disler = [null];
  else if (h.disZorunlu) {
    disler = al('dis').length ? al('dis') : [null];
    if (disler[0] === null) uyarilar.push('disYok');
  } else disler = [null, ...al('dis').slice(0, 3)];

  let tumAdaylar: Aday[] = [];
  const topla = (gevsek: boolean, yalnizKalin: boolean) => {
    tumAdaylar = [];
    for (const i of iskeletler) {
      for (const ay of ayakkabilar) {
        for (const d of disler) {
          if (yalnizKalin && !(d && d.parca.sicaklik >= 4)) continue;
          const ogeler = [...i.ogeler];
          let puan = i.puan;
          if (ay) {
            ogeler.push({ parca: ay.parca, rol: 'ayakkabi' });
            puan += ay.puan;
          }
          if (d) {
            ogeler.unshift({ parca: d.parca, rol: 'dis' });
            puan += d.puan;
          }
          if (sabit && ANA_ROLLER.includes(sabitRol!) && !ogeler.some((o) => o.parca.id === sabit.id)) continue;
          const u = uyum(ogeler, istek, gevsek);
          if (u === null) continue;
          const anahtar = kombinAnahtari(ogeler);
          if (istek.reddedilen.has(anahtar) || istek.haric?.has(anahtar)) continue;
          tumAdaylar.push({ ogeler, puan: puan / ogeler.length + u + rastgele() * 0.8 + (istek.zevk?.kombin(ogeler, istek) ?? 0), anahtar });
        }
      }
    }
  };
  // Soğukta kalın dış giyim varken ince ceket önerilmez; ince olan yalnız başka seçenek kalmayınca gelir.
  const kalinVar = istek.hava === 'soguk' && !etk.ev && sabitRol !== 'dis' && disler.some((d) => d && d.parca.sicaklik >= 4);
  if (kalinVar) topla(false, true);
  if (!tumAdaylar.length) topla(false, false);
  // Kurala uyan hiç kombin yoksa (ör. baştan aşağı canlı renkli dolap) en az göze batanı öner
  if (!tumAdaylar.length && kalinVar) topla(true, true);
  if (!tumAdaylar.length) topla(true, false);
  tumAdaylar.sort((a, b) => b.puan - a.puan);

  // Birbirinden belirgin farklı olanları seç; yetmezse benzerlik sınırını gevşet
  const adet = istek.adet ?? 3;
  const secilen: Aday[] = [];
  const sec = (liste: Aday[], esikler: number[]) => {
    for (const esik of esikler) {
      for (const a of liste) {
        if (secilen.length >= adet) break;
        if (!secilen.includes(a) && secilen.every((s) => benzerlik(s, a) <= esik)) secilen.push(a);
      }
    }
  };
  // Çeşit olsun diye sevilmeyen parça araya girmesin: önce onsuz kombinler
  const { zevk } = istek;
  if (zevk) sec(tumAdaylar.filter((a) => a.ogeler.every((o) => o.parca.id === sabit?.id || !zevk.parca(o.parca.id))), [0, 0.34, 0.5, 0.67]);
  sec(tumAdaylar, [0, 0.34, 0.5, 0.67, 0.99]);

  const kullanilan = new Set<string>();
  const kombinler = secilen.map((a) => {
    const ogeler = aksesuarEkle(a.ogeler, adaylar, istek, sabit, sabitRol, rastgele, kullanilan);
    return { anahtar: a.anahtar, ogeler: roleGoreSirala(ogeler), nedenler: nedenler(ogeler, h, istek) };
  });
  return { kombinler, uyarilar };
}

function aksesuarEkle(
  temel: KombinOgesi[],
  adaylar: Map<Rol, { parca: Parca; puan: number }[]>,
  istek: TarzIstegi,
  sabit: Parca | undefined,
  sabitRol: Rol | null,
  rastgele: () => number,
  kullanilan: Set<string>, // aynı öneride daha önce kullanılan aksesuarlar: çeşit olsun
): KombinOgesi[] {
  const ogeler = [...temel];
  if (etkinlikBul(istek.etkinlik).ev) return ogeler;
  const uyar = (parca: Parca, rol: Rol) => uyum([...ogeler, { parca, rol }], istek) !== null;
  const dene = (parca: Parca, rol: Rol, zorla = false) => {
    if (zorla || uyar(parca, rol)) ogeler.push({ parca, rol });
  };
  // Tesettür: başörtüsü kombinin parçası; renk/desen uyan ilk adayı, yoksa en iyisini koy
  if (istek.tesettur && !ogeler.some((o) => o.rol === 'bas')) {
    const ortuler = (adaylar.get('bas') ?? []).filter((x) => ORTULER.includes(x.parca.altKategori));
    const sira = ortuler.length > 1 && rastgele() < 0.4 ? [ortuler[1], ortuler[0], ...ortuler.slice(2)] : ortuler;
    const uyan = sira.find((x) => uyar(x.parca, 'bas')) ?? sira[0];
    if (uyan) ogeler.push({ parca: uyan.parca, rol: 'bas' });
  }
  if (sabit && sabitRol && AKSESUAR_ROLLERI.includes(sabitRol)) dene(sabit, sabitRol, true);
  const sayi = () => ogeler.filter((o) => AKSESUAR_ROLLERI.includes(o.rol)).length;
  const sec = (rol: Rol, uyar2: (p: Parca) => boolean = () => true) => {
    if (sayi() >= 3 || ogeler.some((o) => o.rol === rol && uyar2(o.parca))) return;
    const sira = (adaylar.get(rol) ?? [])
      .filter((x) => uyar2(x.parca) && !istek.zevk?.parca(x.parca.id) && !ORTULER.includes(x.parca.altKategori) && uyar(x.parca, rol))
      .map((x) => ({ ...x, puan: x.puan + rastgele() - (kullanilan.has(x.parca.id) ? 2 : 0) }))
      .sort((a, b) => b.puan - a.puan);
    if (!sira[0]) return;
    ogeler.push({ parca: sira[0].parca, rol });
    kullanilan.add(sira[0].parca.id);
  };
  const saatMi = (p: Parca) => p.altKategori === 'saat';
  const e = etkinlikBul(istek.etkinlik);
  const soguk = istek.hava === 'soguk';
  const varMi = (rol: Rol, f: (p: Parca) => boolean = () => true) => ogeler.some((o) => o.rol === rol && f(o.parca));
  // Önce bilek / boyun: her kombinde bir saat ya da takı (sporda yok); sonra hava ve etkinliğe göre diğerleri
  if (istek.etkinlik !== 'spor' && !varMi('aksesuar', saatMi) && !varMi('taki')) {
    const once = rastgele() < 0.6;
    if (once) sec('aksesuar', saatMi);
    if (!varMi('aksesuar', saatMi)) sec('taki');
    if (!varMi('taki')) sec('aksesuar', saatMi);
  }
  if (soguk) sec('atki');
  if (soguk || (e.resmiyet <= 3 && !e.koyu && rastgele() < 0.6)) sec('bas');
  if (istek.hava === 'sicak' && !['aksam', 'dugun', 'nisan', 'kina'].includes(istek.etkinlik)) sec('aksesuar', (p) => p.altKategori === 'gozluk');
  if (istek.etkinlik !== 'spor') sec('canta');
  return ogeler;
}

/** Stilistin kombininde saat, takı ya da havanın gerektirdiği aksesuar eksikse dolaptan tamamlar. */
export function aksesuarTamamla(ogeler: KombinOgesi[], parcalar: Parca[], istek: TarzIstegi, kullanilan: Set<string>): KombinOgesi[] {
  const etk = etkinlikBul(istek.etkinlik);
  const adaylar = new Map<Rol, { parca: Parca; puan: number }[]>();
  for (const parca of parcalar) {
    const rol = rolu(parca);
    if (!AKSESUAR_ROLLERI.includes(rol)) continue;
    const puan = uygunluk(parca, rol, etk.resmiyet, istek, 1);
    if (puan !== null) adaylar.set(rol, [...(adaylar.get(rol) ?? []), { parca, puan: puan + (istek.zevk?.parca(parca.id) ?? 0) }]);
  }
  return aksesuarEkle(ogeler, adaylar, istek, undefined, null, tohumlu(istek.tohum ?? Date.now()), kullanilan);
}

function nedenler(ogeler: KombinOgesi[], h: HavaKurali, istek: TarzIstegi): Neden[] {
  const tarzlar = istek.tarzlar ?? [];
  const e = etkinlikBul(istek.etkinlik);
  const liste: Neden[] = [{ tur: 'resmiyet' }];
  const renkliVar = !!e.renkli && ogeler.some((o) => e.renkli!.includes(o.parca.renk ?? '') || e.renkli!.includes(o.parca.ikinciRenk ?? ''));
  if (e.koyu || e.sade || e.beyazYok || e.yeniOnde || renkliVar) liste.push({ tur: 'kural' });
  // Kombine en çok yakışan tercih edilen tarz
  const ana = ogeler.filter((o) => ANA_ROLLER.includes(o.rol));
  let enIyi: { tarz: TarzTercihi; puan: number } | null = null;
  for (const tarz of tarzlar) {
    const puan = ana.reduce((t, o) => t + tarzPuani(o.parca, tarz), 0) / Math.max(1, ana.length);
    if (puan > 0.25 && (!enIyi || puan > enIyi.puan)) enIyi = { tarz, puan };
  }
  if (enIyi) liste.push({ tur: 'tarz', tarz: enIyi.tarz });
  const v = vurguRenkleri(ogeler);
  if (v.length === 0) liste.push({ tur: 'notr' });
  else if (v.length === 1) liste.push({ tur: 'vurgu', renk: v[0] });
  else liste.push({ tur: 'renkler', sayi: v.length });
  const d = desenliler(ogeler);
  if (d.length === 1) liste.push({ tur: 'desen', desen: d[0] });
  const dis = ogeler.find((o) => o.rol === 'dis');
  if (dis && h.disZorunlu) liste.push({ tur: 'dis', ad: dis.parca.ad });
  else liste.push({ tur: 'hava' });
  const yeni = ogeler.find((o) => ANA_ROLLER.includes(o.rol) && o.parca.giyilmeSayisi === 0);
  if (yeni) liste.push({ tur: 'yeni', ad: yeni.parca.ad });
  const ortu = ogeler.find((o) => o.rol === 'bas' && ORTULER.includes(o.parca.altKategori));
  if (ortu) liste.push({ tur: 'ortu', ad: ortu.parca.ad });
  return liste;
}
