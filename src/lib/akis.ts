// Akış: davetli grubun kombin paylaşımları. Sunucu worker/src/akis.ts. Bu cihazda üyelik anahtarı, kaydedilen
// paylaşımlar ve son görülen zaman durur. Paylaşımda yalnız seçilen resim, ad, not ve parçaların etiketleri gider.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NOTR_RENKLER, RENKLER } from './etiketler';
import type { Parca } from './gardirop';
import { stilistAyariOku } from './stilist';
import { ANA_ROLLER, roleGoreSirala, rolu, type KombinOgesi } from './tarz';

const ADRES = process.env.EXPO_PUBLIC_AKIS ?? 'https://dolapx-stilist.dolapx-stilist.workers.dev';
/** Akış sunucusu buluta açılana kadar sekme ve paylaş düğmeleri gizli durur; açılınca `true` yapılır. Yerel denemede (EXPO_PUBLIC_AKIS) hep açıktır. */
export const AKIS_ACIK = !!process.env.EXPO_PUBLIC_AKIS || false;
const UYELIK = 'dolapx.akis';
const KAYITLI = 'dolapx.akisKayitli';
const GORULEN = 'dolapx.akisGorulen';
const DAVET = 'dolapx.akisDavet';
const HAREKET = 'dolapx.akisHareket'; // son görülen beğeni / yorum zamanı
const KISI = 'dolapx.akisKisi'; // kişi başına son görülen paylaşım zamanı

export interface AkisUyesi { id: string; ad: string; sahip: boolean; engelli?: boolean }
/** Kişi şeridi ve kişi sayfası: son paylaşımı yuvarlak resim olur. */
export interface UyeOzeti extends AkisUyesi { adet: number; begeni: number; son: string | null; sonZaman: number | null }
export interface AkisHareketi { tur: 'begeni' | 'yorum'; uye: string; uyeAd: string; gonderi: string; ad: string; metin: string; zaman: number }
export type AkisParcasi = Pick<Parca, 'ad' | 'kategori' | 'altKategori'> & Partial<Pick<Parca, 'renk' | 'desen' | 'kumas'>>;
export interface Gonderi {
  id: string;
  uye: string;
  uyeAd: string;
  ad: string;
  nota: string;
  parcalar: AkisParcasi[];
  oran: number;
  zaman: number;
  begeni: number;
  begendim: boolean;
  begenenler: string[]; // ben dışında son iki kişi
  yorum: number;
  sonYorum: { uyeAd: string; metin: string } | null;
  benim: boolean;
  sikayet: number; // yalnız grubun sahibine gelir
}
export interface AkisYorumu { id: string; uye: string; uyeAd: string; metin: string; zaman: number; silebilir: boolean }

export type AkisHatasi = 'uye' | 'davet' | 'ad' | 'adVar' | 'dolu' | 'sinir' | 'kapali' | 'baglanti';
type Cevap<T> = (T & { hata?: undefined }) | { hata: AkisHatasi };

const oku = async <T,>(anahtar: string): Promise<T | null> => {
  try {
    const v = await AsyncStorage.getItem(anahtar);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
};
const yaz = (anahtar: string, v: unknown) => AsyncStorage.setItem(anahtar, JSON.stringify(v)).catch(() => {});

interface Uyelik { anahtar: string; uye: AkisUyesi }
export const uyelikOku = () => oku<Uyelik>(UYELIK);

const BILINEN: AkisHatasi[] = ['uye', 'davet', 'ad', 'adVar', 'dolu', 'sinir', 'kapali'];
export async function akisIste<T = object>(yol: string, govde: object = {}, basliklar: Record<string, string> = {}): Promise<Cevap<T>> {
  const u = await uyelikOku();
  const kes = new AbortController();
  const sure = setTimeout(() => kes.abort(), 30_000);
  try {
    const r = await fetch(`${ADRES}/akis/${yol}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(u ? { 'x-uye': u.anahtar } : {}), ...basliklar },
      body: JSON.stringify(govde),
      signal: kes.signal,
    });
    const v = await r.json();
    if (r.ok) return v;
    if (v.hata === 'uye') await AsyncStorage.removeItem(UYELIK); // çıkarılmış üye katılma ekranına döner
    // Sunucuda Akış henüz yoksa eski sürüm "bulunamadi" der
    return { hata: BILINEN.includes(v.hata) ? v.hata : v.hata === 'bulunamadi' && yol === 'katil' ? 'kapali' : 'baglanti' };
  } catch {
    return { hata: 'baglanti' };
  } finally {
    clearTimeout(sure);
  }
}

/** Paylaşımın üzerinden geçen süre (ms). */
export const gecenSure = (zaman: number) => Date.now() - zaman;

export const akisGorselAdresi = (id: string) => `${ADRES}/akis/gorsel/${id}`;

/** Grubun sahibi mi olabilir: stilist erişim kodu yalnız uygulamanın sahibinde var. */
export const sahipKodu = async () => (await stilistAyariOku())?.kod ?? null;

export async function katil(ad: string, davet: string | null): Promise<AkisHatasi | null> {
  const kod = davet ? null : await sahipKodu();
  const r = await akisIste<Uyelik>('katil', { ad, ...(davet ? { davet } : {}) }, kod ? { 'x-erisim-kodu': kod } : {});
  if (r.hata) return r.hata;
  await yaz(UYELIK, { anahtar: r.anahtar, uye: r.uye });
  await AsyncStorage.removeItem(DAVET);
  return null;
}

export async function ayril(): Promise<boolean> {
  const r = await akisIste('ayril');
  if (r.hata && r.hata !== 'uye') return false;
  await Promise.all([UYELIK, KAYITLI, GORULEN, HAREKET, KISI].map((a) => AsyncStorage.removeItem(a)));
  return true;
}

/** Davet bağlantısı, tanışma ekranları bitene kadar cihazda bekler. */
export const davetSakla = (kod: string) => yaz(DAVET, kod);
export const davetOku = () => oku<string>(DAVET);
export const davetBaglantisi = (kod: string) => `https://ahmet85.github.io/dolapx/akis?davet=${kod}`;

export const kayitlilar = async () => (await oku<Gonderi[]>(KAYITLI)) ?? [];
export async function kayitDegis(g: Gonderi): Promise<Gonderi[]> {
  const l = await kayitlilar();
  const yeni = l.some((x) => x.id === g.id) ? l.filter((x) => x.id !== g.id) : [g, ...l].slice(0, 100);
  await yaz(KAYITLI, yeni);
  return yeni;
}
/** Kaydedilenlerin güncel hâli; silinen ya da artık görünmeyen paylaşım listeden düşer. */
export async function kayitTazele(): Promise<Gonderi[] | AkisHatasi> {
  const l = await kayitlilar();
  if (!l.length) return [];
  const r = await akisIste<{ gonderiler: Gonderi[] }>('liste', { idler: l.map((g) => g.id) });
  if (r.hata) return r.hata;
  const yeni = l.flatMap((g) => r.gonderiler.find((x) => x.id === g.id) ?? []);
  await yaz(KAYITLI, yeni);
  return yeni;
}

export type KisiGorulen = Record<string, number>;
export const kisiGorulenOku = async () => (await oku<KisiGorulen>(KISI)) ?? {};
export const kisiGoruldu = async (uye: string, zaman: number) => yaz(KISI, { ...(await kisiGorulenOku()), [uye]: zaman });

export const gorulduYaz = (zaman: number) => yaz(GORULEN, zaman);
export const hareketGoruldu = (zaman: number) => yaz(HAREKET, zaman);
/** Alt menüdeki nokta (görülmemiş paylaşım, hareket ya da bekleyen davet) ve Akış'taki kalbin noktası. */
export async function akisYenilikleri(): Promise<{ akis: boolean; hareket: boolean }> {
  if (!(await uyelikOku())) return { akis: !!(await davetOku()), hareket: false };
  const r = await akisIste<{ zaman: number; hareket: number }>('yeni');
  if (r.hata) return { akis: false, hareket: false };
  const hareket = r.hareket > ((await oku<number>(HAREKET)) ?? 0);
  return { akis: hareket || r.zaman > ((await oku<number>(GORULEN)) ?? 0), hareket };
}

const NOTR_MU = (r?: string) => !!r && NOTR_RENKLER.includes(r);
const rgb = (id?: string) => {
  const h = RENKLER.find((r) => r.id === id)?.hex;
  return h ? [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) : null;
};
/** 0 (çok farklı) … 1 (aynı renk) */
function renkYakinligi(a?: string, b?: string): number {
  if (a && a === b) return 1;
  const [x, y] = [rgb(a), rgb(b)];
  if (!x || !y) return 0.3;
  const uzak = Math.hypot(...x.map((v, i) => v - y[i])) / 441;
  return Math.max(0, 0.9 - uzak * 1.8) * (NOTR_MU(a) === NOTR_MU(b) ? 1 : 0.6);
}

/** Paylaşılan kombinin her parçası için dolaptaki en yakın parça. Aksesuarda aynı tür şart; karşılığı olmayan atlanır. */
export function kendiDolabimla(parcalar: AkisParcasi[], dolap: Parca[]): KombinOgesi[] {
  const secilen = new Set<string>();
  const ogeler: KombinOgesi[] = [];
  for (const p of parcalar) {
    if (p.kategori === 'parfum') continue;
    const rol = rolu(p);
    const uygun = dolap.filter((d) => d.kategori !== 'parfum' && d.kategori !== 'ev' && !secilen.has(d.id) && rolu(d) === rol && (ANA_ROLLER.includes(rol) || d.altKategori === p.altKategori));
    const puan = (d: Parca) =>
      (d.altKategori === p.altKategori ? 3 : 0) + renkYakinligi(p.renk, d.renk) * 3 + ((d.desen ?? 'duz') === (p.desen ?? 'duz') ? 1 : 0) + (p.kumas && d.kumas === p.kumas ? 0.5 : 0) - (d.durum === 'temizlemede' ? 1.5 : 0);
    const en = uygun.sort((a, b) => puan(b) - puan(a))[0];
    if (!en) continue;
    secilen.add(en.id);
    ogeler.push({ parca: en, rol });
  }
  return roleGoreSirala(ogeler);
}
