// Dışa / içe aktarma: dolabı tek bir .json dosyasına (fotoğraflar içinde, data: adresi) yazar ya da o dosyadan okur.
// Yedek almak, başka cihaza taşımak ve hazır paketle (ör. etiketlenmiş ürün fotoğrafları) parça eklemek için.
import { fotoVerisi } from './fotoDepo';
import type { Parca, Puan } from './gardirop';
import { altKategoriBul } from './kategoriler';
import type { KayitliKombin } from './kombinler';

export const PAKET_TURU = 'dolapx';

/** Paketteki parça: fotoğraf alanları ref yerine data: adresi taşır. */
export type PaketParcasi = Parca;

export interface DolapxPaketi {
  tur: typeof PAKET_TURU;
  surum: 1;
  tarih: string;
  parcalar: PaketParcasi[];
  kombinler?: KayitliKombin[];
}

export async function paketHazirla(parcalar: Parca[], kombinler: KayitliKombin[]): Promise<DolapxPaketi> {
  const liste: PaketParcasi[] = [];
  for (const p of parcalar) {
    const foto = await fotoVerisi(p.foto);
    if (!foto) continue; // fotoğrafı okunamayan parça pakete girmez
    liste.push({ ...p, foto, fotoOrijinal: await fotoVerisi(p.fotoOrijinal), fotoUtusuz: await fotoVerisi(p.fotoUtusuz) });
  }
  const idler = new Set(liste.map((p) => p.id));
  return {
    tur: PAKET_TURU,
    surum: 1,
    tarih: new Date().toISOString(),
    parcalar: liste,
    kombinler: kombinler.filter((k) => k.parcaIdler.every((id) => idler.has(id))),
  };
}

export function dosyaAdi(): string {
  const t = new Date();
  const iki = (n: number) => String(n).padStart(2, '0');
  return `dolapx-yedek-${iki(t.getDate())}-${iki(t.getMonth() + 1)}-${String(t.getFullYear()).slice(2)}.json`;
}

const puan = (x: unknown, varsayilan: Puan): Puan => (typeof x === 'number' && x >= 1 && x <= 5 ? (Math.round(x) as Puan) : varsayilan);
const metin = (x: unknown): string | undefined => (typeof x === 'string' && x.trim() ? x.trim() : undefined);
const veriMi = (x: unknown): x is string => typeof x === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(x);

/**
 * Dosya içeriğini okuyup geçerli parçaları döner. Paket değilse null.
 * Eksik alanlar varsayılanla doldurulur; fotoğrafı ya da kategorisi geçersiz olan parça atlanır.
 */
export function paketOku(icerik: string): { parcalar: PaketParcasi[]; kombinler: KayitliKombin[]; hatali: number } | null {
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
  return { parcalar, kombinler, hatali };
}
