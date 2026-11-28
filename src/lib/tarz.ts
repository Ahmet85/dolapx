// "Tarz Yap" kural motoru: DEVIR.md bölüm 6'daki kurallarla gardıroptan kombin kurar.
// Yapay zekâ bağlanınca seçim ve açıklama ona bırakılabilir; bu motor yine ön eleme yapar.
import { NOTR_RENKLER } from './etiketler';
import type { Parca } from './gardirop';
import type { TarzTercihi } from './profil';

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
    default:
      return 'aksesuar';
  }
}

// Kombin sırası: kolajda ve listelerde bu sırayla görünür
const ROL_SIRASI: Rol[] = ['dis', 'takim', 'tek', 'ust', 'alt', 'ayakkabi', 'canta', 'bas', 'atki', 'taki', 'aksesuar'];
export function roleGoreSirala<T extends { rol: Rol }>(liste: T[]): T[] {
  return [...liste].sort((a, b) => ROL_SIRASI.indexOf(a.rol) - ROL_SIRASI.indexOf(b.rol));
}

export type EtkinlikId = 'gunluk' | 'is' | 'aksam' | 'randevu' | 'dugun' | 'spor' | 'seyahat';
// resmiyet: etkinliğin hedef resmiyeti (1 spor … 5 resmi)
export const ETKINLIKLER: { id: EtkinlikId; resmiyet: number }[] = [
  { id: 'gunluk', resmiyet: 2 },
  { id: 'is', resmiyet: 4 },
  { id: 'aksam', resmiyet: 4 },
  { id: 'randevu', resmiyet: 3 },
  { id: 'dugun', resmiyet: 5 },
  { id: 'spor', resmiyet: 1 },
  { id: 'seyahat', resmiyet: 2 },
];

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
const NOTR = new Set([...NOTR_RENKLER, 'altin', 'gumus']);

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
  | { tur: 'yeni'; ad: string };

export interface Kombin {
  anahtar: string; // ana parçalara göre; 👎 ve tekrar kontrolünde kullanılır
  ogeler: KombinOgesi[];
  nedenler: Neden[];
}

export type Uyari = 'iskeletYok' | 'ayakkabiYok' | 'disYok' | 'gevsetildi';

export interface TarzIstegi {
  etkinlik: EtkinlikId;
  hava: HavaId;
  sabitId?: string; // "bu parçayla"
  reddedilen: ReadonlySet<string>; // 👎 alan kombin anahtarları
  haric?: ReadonlySet<string>; // ekranda zaten gösterilenler (yeniden karıştırınca)
  tohum?: number; // verilmezse her çağrıda farklı öneriler
  tarzlar?: TarzTercihi[]; // profildeki tarz tercihleri: uyan parçalar öne çıkar
  adet?: number;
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
  const h = HAVALAR[istek.hava];
  const anaMi = ANA_ROLLER.includes(rol);
  let puan = 0;

  const rFark = Math.abs(p.resmiyet - hedefResmiyet);
  if (rFark > (anaMi ? tolerans : tolerans + 1)) return null;
  puan -= rFark * 0.8;

  const aralik = GOVDE.includes(rol) ? h.govde : rol === 'dis' ? h.dis : rol === 'ayakkabi' ? h.ayakkabi : null;
  if (rol === 'dis' && !h.dis) return null;
  if (aralik) {
    if (p.sicaklik < aralik[0] || p.sicaklik > aralik[1]) return null;
    puan -= Math.abs(p.sicaklik - aralik[2]) * 0.5;
  }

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

  return puan;
}

function vurguRenkleri(ogeler: KombinOgesi[]): string[] {
  const v = new Set<string>();
  for (const o of ogeler) {
    if (o.parca.altKategori === 'jean') continue; // jean her şeyle giyilir: nötr sayılır
    for (const r of [o.parca.renk, o.parca.ikinciRenk]) if (r && !NOTR.has(r)) v.add(r);
  }
  return [...v];
}

function desenliler(ogeler: KombinOgesi[]): string[] {
  return ogeler.map((o) => o.parca.desen).filter((d): d is string => !!d && d !== 'duz');
}

/** Renk ve desen kurallarına uyuyorsa uyum puanı, uymuyorsa null. */
function uyum(ogeler: KombinOgesi[]): number | null {
  const v = vurguRenkleri(ogeler).length;
  if (v > 3) return null;
  const d = desenliler(ogeler).length;
  if (d > 1) return null;
  let puan = [0.4, 0.7, 0.2, -0.4][v] + (d === 1 ? 0.3 : 0);
  const ust = ogeler.find((o) => o.rol === 'ust')?.parca;
  const alt = ogeler.find((o) => o.rol === 'alt')?.parca;
  if (ust?.renk && ust.renk === alt?.renk && !NOTR.has(ust.renk)) puan -= 0.5; // aynı canlı renk baştan aşağı
  const resmiyetler = ogeler.filter((o) => ANA_ROLLER.includes(o.rol)).map((o) => o.parca.resmiyet);
  if (Math.max(...resmiyetler) - Math.min(...resmiyetler) > 2) puan -= 1;
  return puan;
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

export function tarzYap(parcalar: Parca[], istek: TarzIstegi): TarzSonucu {
  for (const tolerans of [1, 2]) {
    const sonuc = dene(parcalar, istek, tolerans);
    if (sonuc.kombinler.length > 0 || tolerans === 2) {
      if (tolerans === 2 && sonuc.kombinler.length > 0) sonuc.uyarilar.push('gevsetildi');
      return sonuc;
    }
  }
  return { kombinler: [], uyarilar: ['iskeletYok'] };
}

function dene(parcalar: Parca[], istek: TarzIstegi, tolerans: number): TarzSonucu {
  const rastgele = tohumlu(istek.tohum ?? Date.now());
  const hedef = ETKINLIKLER.find((e) => e.id === istek.etkinlik)?.resmiyet ?? 3;
  const h = HAVALAR[istek.hava];
  const uyarilar: Uyari[] = [];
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
    const liste = adaylar.get(rol) ?? [];
    liste.push({ parca: p, puan });
    adaylar.set(rol, liste);
  }
  for (const [rol, liste] of adaylar) adaylar.set(rol, liste.sort((a, b) => b.puan - a.puan).slice(0, 6));
  const al = (rol: Rol) => adaylar.get(rol) ?? [];

  // Gövde iskeleti: (üst + alt) | tek parça | takım
  const iskeletler: { ogeler: KombinOgesi[]; puan: number }[] = [];
  for (const u of al('ust'))
    for (const a of al('alt')) iskeletler.push({ ogeler: [{ parca: u.parca, rol: 'ust' }, { parca: a.parca, rol: 'alt' }], puan: u.puan + a.puan });
  for (const rol of ['tek', 'takim'] as Rol[]) for (const x of al(rol)) iskeletler.push({ ogeler: [{ parca: x.parca, rol }], puan: x.puan + 0.3 });
  if (iskeletler.length === 0) return { kombinler: [], uyarilar: ['iskeletYok'] };

  const ayakkabilar: ({ parca: Parca; puan: number } | null)[] = al('ayakkabi').length ? al('ayakkabi') : [null];
  if (ayakkabilar[0] === null) uyarilar.push('ayakkabiYok');

  let disler: ({ parca: Parca; puan: number } | null)[];
  if (sabitRol === 'dis') disler = al('dis');
  else if (!h.dis) disler = [null];
  else if (h.disZorunlu) {
    disler = al('dis').length ? al('dis') : [null];
    if (disler[0] === null) uyarilar.push('disYok');
  } else disler = [null, ...al('dis').slice(0, 3)];

  const tumAdaylar: Aday[] = [];
  for (const i of iskeletler) {
    for (const ay of ayakkabilar) {
      for (const d of disler) {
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
        const u = uyum(ogeler);
        if (u === null) continue;
        const anahtar = kombinAnahtari(ogeler);
        if (istek.reddedilen.has(anahtar) || istek.haric?.has(anahtar)) continue;
        tumAdaylar.push({ ogeler, puan: puan / ogeler.length + u + rastgele() * 0.8, anahtar });
      }
    }
  }
  tumAdaylar.sort((a, b) => b.puan - a.puan);

  // Birbirinden belirgin farklı olanları seç; yetmezse benzerlik sınırını gevşet
  const adet = istek.adet ?? 3;
  const secilen: Aday[] = [];
  for (const esik of [0, 0.34, 0.5, 0.67, 0.99]) {
    for (const a of tumAdaylar) {
      if (secilen.length >= adet) break;
      if (!secilen.includes(a) && secilen.every((s) => benzerlik(s, a) <= esik)) secilen.push(a);
    }
  }

  const kombinler = secilen.map((a) => {
    const ogeler = aksesuarEkle(a.ogeler, adaylar, istek, sabit, sabitRol, rastgele);
    return { anahtar: a.anahtar, ogeler: roleGoreSirala(ogeler), nedenler: nedenler(ogeler, h, istek.tarzlar ?? []) };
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
): KombinOgesi[] {
  const ogeler = [...temel];
  const dene = (parca: Parca, rol: Rol, zorla = false) => {
    const yeni = [...ogeler, { parca, rol }];
    if (zorla || uyum(yeni) !== null) ogeler.push({ parca, rol });
  };
  if (sabit && sabitRol && AKSESUAR_ROLLERI.includes(sabitRol)) dene(sabit, sabitRol, true);
  const sayi = () => ogeler.filter((o) => AKSESUAR_ROLLERI.includes(o.rol)).length;
  const sec = (rol: Rol) => {
    if (ogeler.some((o) => o.rol === rol)) return;
    const liste = adaylar.get(rol) ?? [];
    if (liste.length === 0) return;
    // En iyi iki adaydan biri: her seferinde aynı çanta gelmesin
    const aday = liste[liste.length > 1 && rastgele() < 0.4 ? 1 : 0];
    dene(aday.parca, rol);
  };
  if (istek.hava === 'soguk') {
    sec('atki');
    sec('bas');
  }
  if (istek.etkinlik !== 'spor' && sayi() < 3) sec('canta');
  if (sayi() < 3) sec(rastgele() < 0.5 ? 'taki' : 'aksesuar');
  return ogeler;
}

function nedenler(ogeler: KombinOgesi[], h: HavaKurali, tarzlar: TarzTercihi[]): Neden[] {
  const liste: Neden[] = [{ tur: 'resmiyet' }];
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
  return liste;
}
