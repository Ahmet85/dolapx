// Dışa / içe aktarma: dolabı tek bir .json dosyasına (fotoğraflar içinde, data: adresi) yazar ya da o dosyadan okur.
// Yedek almak, başka cihaza taşımak ve hazır paketle (ör. etiketlenmiş ürün fotoğrafları) parça eklemek için.
import { bakimOku, type BakimVerisi } from './bakim';
import { anaIdler, ciftleriBirlestir } from './ciftGorunum';
import { ekleriOku, ekleriTopla, type Ekler } from './ekler';
import { fotoVerisi } from './fotoDepo';
import type { Parca, Puan } from './gardirop';
import { altKategoriBul } from './kategoriler';
import type { KayitliKombin } from './kombinler';
import type { Alinacak, OrnekKombin } from './ornekler';
import { ETKINLIKLER, type EtkinlikId } from './tarz';

export const PAKET_TURU = 'dolapx';

/** Paketteki parça: fotoğraf alanları ref yerine data: adresi taşır. */
export type PaketParcasi = Parca;

export interface DolapxPaketi {
  tur: typeof PAKET_TURU;
  surum: 1;
  tarih: string;
  parcalar: PaketParcasi[];
  kombinler?: KayitliKombin[];
  /** Örnek hazır kombinler; görselleri data: adresi olarak taşınır. */
  ornekler?: OrnekKombin[];
  /** Bakım ürünleri ve alışveriş listesi */
  bakim?: BakimVerisi;
  /** Profil, boydan fotoğraf, beğeniler ve ayarlar */
  ekler?: Ekler;
}

/** Yedeği sırayla `yaz`a verir; bütün dolap aynı anda bellekte durmaz (yüzlerce MB olabiliyor). */
export async function paketYaz(parcalar: Parca[], kombinler: KayitliKombin[], ornekler: OrnekKombin[], bakim: BakimVerisi, yaz: (metin: string) => void): Promise<{ tarih: string; parca: number; eksik: number }> {
  // Okunamayan tek fotoğraf bütün yedeği durdurmasın; ana fotoğrafı okunamayan parça sayılıp bildirilir
  const oku = (ref?: string) => fotoVerisi(ref).catch(() => undefined);
  const diziYaz = async <T,>(liste: T[], cevir: (x: T) => Promise<object | null>) => {
    let n = 0;
    for (const x of liste) {
      const v = await cevir(x);
      if (v) yaz((n++ ? ',' : '') + JSON.stringify(v));
    }
  };
  let eksik = 0;
  const tarih = new Date().toISOString();
  const idler = new Set<string>();
  yaz(`{"tur":"${PAKET_TURU}","surum":1,"tarih":"${tarih}","parcalar":[`);
  await diziYaz(parcalar, async (p) => {
    const foto = await oku(p.foto);
    if (!foto) {
      eksik++;
      return null;
    }
    idler.add(p.id);
    return { ...p, foto, fotoOrijinal: await oku(p.fotoOrijinal), fotoUtusuz: await oku(p.fotoUtusuz), fotoYan: await oku(p.fotoYan) };
  });
  yaz('],"ornekler":[');
  await diziYaz(ornekler, async (o) => {
    const urun = async (x: Alinacak) => ({ ...x, foto: (await oku(x.foto)) ?? '' });
    return { ...o, alinacak: o.alinacak && (await urun(o.alinacak)), digerAlinacak: o.digerAlinacak && (await Promise.all(o.digerAlinacak.map(urun))), gorsel: await oku(o.gorsel), gorsel2: await oku(o.gorsel2) };
  });
  const { ekler, eksik: ekEksik } = await ekleriTopla();
  const kalan: Pick<DolapxPaketi, 'kombinler' | 'bakim' | 'ekler'> = {
    kombinler: kombinler.filter((k) => k.parcaIdler.every((id) => idler.has(id))),
    bakim: { ...bakim, liste: await Promise.all(bakim.liste.map(async (o) => ({ ...o, foto: await oku(o.foto) }))) },
    ekler,
  };
  yaz(`],${JSON.stringify(kalan).slice(1)}`);
  return { tarih, parca: idler.size, eksik: eksik + ekEksik };
}

export function dosyaAdi(): string {
  const t = new Date();
  const iki = (n: number) => String(n).padStart(2, '0');
  return `dolapx-yedek-${iki(t.getDate())}-${iki(t.getMonth() + 1)}-${String(t.getFullYear()).slice(2)}.json`;
}

const puan = (x: unknown, varsayilan: Puan): Puan => (typeof x === 'number' && x >= 1 && x <= 5 ? (Math.round(x) as Puan) : varsayilan);
const metin = (x: unknown): string | undefined => (typeof x === 'string' && x.trim() ? x.trim() : undefined);
const veriMi = (x: unknown): x is string => typeof x === 'string' && /^(data:image\/(png|jpeg|webp);base64,|blob:)/.test(x); // blob: dosyaSec fotoğrafları önceden ayırdıysa

/**
 * Dosya içeriğini okuyup geçerli parçaları döner. Paket değilse null.
 * Eksik alanlar varsayılanla doldurulur; fotoğrafı ya da kategorisi geçersiz olan parça atlanır.
 */
export function paketOku(icerik: string): { parcalar: PaketParcasi[]; kombinler: KayitliKombin[]; ornekler: OrnekKombin[]; bakim: BakimVerisi; ekler: Ekler; tarih?: string; hatali: number } | null {
  let ham: unknown;
  try {
    ham = JSON.parse(icerik);
  } catch {
    return null;
  }
  const paket = ham as Partial<DolapxPaketi> | null;
  if (!paket || paket.tur !== PAKET_TURU || !Array.isArray(paket.parcalar)) return null;

  let hatali = 0;
  const simdi = new Date().toISOString();
  const parcalar: PaketParcasi[] = [];
  for (const x of paket.parcalar as Partial<Parca>[]) {
    const ad = metin(x?.ad);
    if (!x || !veriMi(x.foto) || !ad || !x.kategori || !x.altKategori || !altKategoriBul(x.kategori, x.altKategori)) {
      hatali++;
      continue;
    }
    parcalar.push({
      id: metin(x.id) ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
      foto: x.foto,
      fotoOrijinal: veriMi(x.fotoOrijinal) ? x.fotoOrijinal : undefined,
      fotoUtusuz: veriMi(x.fotoUtusuz) ? x.fotoUtusuz : undefined,
      fotoYan: veriMi(x.fotoYan) ? x.fotoYan : undefined,
      ad,
      kategori: x.kategori,
      altKategori: x.altKategori,
      renk: metin(x.renk),
      ikinciRenk: metin(x.ikinciRenk),
      desen: metin(x.desen),
      kumas: metin(x.kumas),
      mevsimler: Array.isArray(x.mevsimler) ? x.mevsimler.filter((m) => typeof m === 'string') : [],
      resmiyet: puan(x.resmiyet, 3),
      sicaklik: puan(x.sicaklik, 3),
      kalip: metin(x.kalip),
      marka: metin(x.marka),
      fiyat: typeof x.fiyat === 'number' && x.fiyat > 0 ? x.fiyat : undefined,
      durum: x.durum === 'temizlemede' ? 'temizlemede' : 'dolapta',
      giyilmeSayisi: typeof x.giyilmeSayisi === 'number' && x.giyilmeSayisi >= 0 ? x.giyilmeSayisi : 0,
      sonGiyilme: metin(x.sonGiyilme),
      giyilmeGecmisi: Array.isArray(x.giyilmeGecmisi) ? x.giyilmeGecmisi.filter((g) => typeof g === 'string') : undefined,
      eklenme: metin(x.eklenme) ?? simdi,
    });
  }
  const kombinler = (Array.isArray(paket.kombinler) ? paket.kombinler : []).filter(
    (k): k is KayitliKombin => !!k && typeof k.id === 'string' && Array.isArray(k.parcaIdler) && k.parcaIdler.length > 0,
  );
  // Kimlikler hemen ana parçaya döner: dolapta "eksik parça" sayılmasın
  return { parcalar: ciftleriBirlestir(parcalar), kombinler: kombinler.map((k) => ({ ...k, parcaIdler: anaIdler(k.parcaIdler) })), ornekler: ornekleriOku(paket.ornekler), bakim: bakimOku(paket.bakim), ekler: ekleriOku(paket.ekler), tarih: metin(paket.tarih), hatali };
}

const ETKINLIK_IDLERI = new Set<string>(ETKINLIKLER.map((e) => e.id));

function alinacakOku(a?: Partial<Alinacak> | null): Alinacak | undefined {
  if (!a || !metin(a.listeId) || !metin(a.ad) || !veriMi(a.foto) || !a.kategori || !a.altKategori || !altKategoriBul(a.kategori, a.altKategori)) return undefined;
  return { listeId: a.listeId!, ad: a.ad!, foto: a.foto, kategori: a.kategori, altKategori: a.altKategori, renk: metin(a.renk), kumas: metin(a.kumas), adres: metin(a.adres) && /^https?:\/\//.test(a.adres!) ? a.adres : undefined };
}

function ornekleriOku(ham: unknown): OrnekKombin[] {
  if (!Array.isArray(ham)) return [];
  const liste: OrnekKombin[] = [];
  for (const x of ham as Partial<OrnekKombin>[]) {
    const al = [x?.alinacak, ...(Array.isArray(x?.digerAlinacak) ? x.digerAlinacak : [])].flatMap((a) => alinacakOku(a) ?? []);
    const id = metin(x?.id);
    const ad = metin(x?.ad);
    if (!x || !id || !ad || !Array.isArray(x.parcaIdler) || !(x.parcaIdler.length || al.length)) continue;
    liste.push({
      id,
      ad,
      no: typeof x.no === 'number' ? x.no : liste.length + 1,
      seckin: metin(x.seckin) ?? 'Örnekler',
      bolum: metin(x.bolum) ?? '',
      etkinlik: x.etkinlik && ETKINLIK_IDLERI.has(x.etkinlik) ? (x.etkinlik as EtkinlikId) : 'gunluk',
      parcaIdler: anaIdler(x.parcaIdler.filter((p): p is string => typeof p === 'string')),
      aciklama: metin(x.aciklama),
      trend: metin(x.trend),
      gorsel: veriMi(x.gorsel) ? x.gorsel : undefined,
      gorsel2: veriMi(x.gorsel2) ? x.gorsel2 : undefined,
      alinacak: al[0],
      digerAlinacak: al.length > 1 ? al.slice(1) : undefined,
      kolaj: x.kolaj === true,
      ikinciKolaj: x.ikinciKolaj === true,
      oran: typeof x.oran === 'number' && x.oran > 0.2 && x.oran < 5 ? x.oran : undefined,
    });
  }
  return liste;
}
