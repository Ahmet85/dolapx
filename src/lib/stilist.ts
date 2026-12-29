// Yapay zekâ stilist: kurallarla süzülmüş parçaların etiket satırlarını (fotoğraf değil) Cloudflare Worker ara
// sunucusuna yollar; Worker Claude'dan 3 kombin alır. Gelen her kombin burada yeniden denetlenir, uymayan atılır,
// eksik kalırsa kural motoru tamamlar. Worker yoksa, kod yoksa ya da cevap gelmezse yalnız kural motoru çalışır.
// API anahtarı uygulamada yoktur; cihazda yalnız Worker adresi ve kişisel erişim kodu saklanır.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DESENLER, KUMASLAR, MEVSIMLER, RENKLER, secenekAdi } from './etiketler';
import type { Parca } from './gardirop';
import type { HavaDurumu } from './hava';
import { hakYaz } from './hak';
import { altKategoriBul, type Cinsiyet } from './kategoriler';
import type { KayitliKombin } from './kombinler';
import { parfumOner, parfumSatiri, uygunParfumler } from './parfum';
import {
  AKSESUAR_ROLLERI,
  aksesuarTamamla,
  ANA_ROLLER,
  etkinlikBul,
  etkinResmiyet,
  kombinAnahtari,
  kombinKuralHatasi,
  parcaUygunMu,
  roleGoreSirala,
  rolu,
  tarzYap,
  type HavaId,
  type Kombin,
  type KombinOgesi,
  type TarzIstegi,
  type TarzSonucu,
} from './tarz';
import { trendBul, trendeUyarMi } from './trendler';
import { nedenMetniTr, type BegenmemeNedenleri } from './zevk';

const AYAR_ANAHTARI = 'dolapx.stilist';
const ZAMAN_ASIMI = 25_000;

export interface StilistAyari {
  adres: string; // Worker adresi, ör. https://dolapx-stilist.<ad>.workers.dev
  kod: string; // kişisel erişim kodu
}

export async function stilistAyariOku(): Promise<StilistAyari | null> {
  try {
    const v = await AsyncStorage.getItem(AYAR_ANAHTARI);
    const a = v ? (JSON.parse(v) as Partial<StilistAyari>) : null;
    return a?.adres && a.kod ? { adres: a.adres, kod: a.kod } : null;
  } catch {
    return null;
  }
}

export async function stilistAyariYaz(a: StilistAyari | null): Promise<void> {
  if (!a) await AsyncStorage.removeItem(AYAR_ANAHTARI);
  else await AsyncStorage.setItem(AYAR_ANAHTARI, JSON.stringify({ adres: a.adres.trim().replace(/\/+$/, ''), kod: a.kod.trim() }));
}

/** Kombin nereden geldi; ekranda küçük not olarak gösterilir. */
export type StilistDurumu =
  | 'stilist' // üçü de stilistten
  | 'karisik' // bir kısmı stilistten, kalanı kurallarla
  | 'bagliDegil' // Profil'de stilist ayarı yok
  | 'cevrimdisi' // ağ hatası, zaman aşımı, servis hatası ya da geçerli kombin çıkmadı
  | 'kod' // erişim kodu geçersiz
  | 'sinir'; // günlük istek sınırı doldu

export interface StilistSonucu extends TarzSonucu {
  durum: StilistDurumu;
  stilisttenGelen: number;
}

export interface StilistBaglami {
  not?: string;
  havaMetni: string; // ör. "Soğuk · İstanbul 6°, hissedilen 3–8°"
  cinsiyet: Cinsiyet | null;
  kombinler: KayitliKombin[]; // kaydedilenler (beğeni sayılır) ve giyilenler
  begenilen: string[]; // 👍 anahtarları
  nedenler: BegenmemeNedenleri; // 👎 alanların nedeni
}

const gunOnce = (iso?: string) => (iso ? Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 86400000)) : null);

/** Bir parçanın Claude'a giden etiket satırı. */
export function parcaSatiri(p: Parca): string {
  const tur = altKategoriBul(p.kategori, p.altKategori)?.ad.tr ?? p.altKategori;
  const renk = [p.renk, p.ikinciRenk].filter(Boolean).map((r) => secenekAdi(RENKLER, r, 'tr')).join('/') || '-';
  const desen = p.desen ? secenekAdi(DESENLER, p.desen, 'tr') : 'düz';
  const kumas = p.kumas ? secenekAdi(KUMASLAR, p.kumas, 'tr') : '-';
  const mevsim = p.mevsimler.length && p.mevsimler.length < 4 ? p.mevsimler.map((m) => secenekAdi(MEVSIMLER, m, 'tr')).join(', ') : 'her mevsim';
  const son = gunOnce(p.sonGiyilme);
  const giyilme = p.giyilmeSayisi ? `${p.giyilmeSayisi} kez giyildi${son !== null ? `, son ${son} gün önce` : ''}` : 'hiç giyilmedi';
  return [p.id, tur, renk, desen, kumas, `resmiyet ${etkinResmiyet(p)}`, `kalınlık ${p.sicaklik}`, mevsim, giyilme].join(' | ');
}

/** Geçmişteki bir kombinin kısa tarifi (parçaların adları ve türleri). */
function kombinTarifi(idler: string[], parcalar: Map<string, Parca>, etiket?: string): string | null {
  const ps = idler.map((id) => parcalar.get(id)).filter((p): p is Parca => !!p);
  if (ps.length < 2) return null;
  const tarif = roleGoreSirala(ps.map((p) => ({ parca: p, rol: rolu(p) })))
    .map((o) => o.parca.ad)
    .join(' + ');
  return etiket ? `${etiket}: ${tarif}` : tarif;
}

function gecmis(parcalar: Parca[], b: StilistBaglami, reddedilen: ReadonlySet<string>) {
  const harita = new Map(parcalar.map((p) => [p.id, p]));
  const etkinlikAdi = (k: KayitliKombin) => (k.etkinlik ? etkinlikAdiTr(k.etkinlik) : undefined);
  const benzersiz = (liste: (string | null)[]) => [...new Set(liste.filter((x): x is string => !!x))].slice(0, 20);
  // Beğenilenler: 👍 (en yeni önce) ve kaydedilen kombinler
  const begenilen = benzersiz([
    ...[...b.begenilen].reverse().map((a) => kombinTarifi(a.split('+'), harita)),
    ...b.kombinler.map((k) => kombinTarifi(k.parcaIdler, harita, etkinlikAdi(k))),
  ]);
  const giyilen = benzersiz(
    b.kombinler
      .filter((k) => k.giyilmeSayisi > 0)
      .sort((x, y) => (y.sonGiyilme ?? '').localeCompare(x.sonGiyilme ?? ''))
      .map((k) => kombinTarifi(k.parcaIdler, harita, `${k.giyilmeSayisi} kez`)),
  );
  const begenilmeyen = benzersiz(
    [...reddedilen].reverse().map((a) => {
      const neden = nedenMetniTr(b.nedenler[a], (id) => harita.get(id)?.ad);
      return kombinTarifi(a.split('+'), harita, neden ? `[nedeni: ${neden}; benzerinden kaçın]` : undefined);
    }),
  );
  return { begenilen, giyilen, begenilmeyen };
}

interface GelenKombin {
  parcaIdler: string[];
  aciklama: string;
  ilham?: string;
  parfumId?: string;
  parfumNotu?: string;
}

/** Stilistin önerisini kurallarla denetler; geçerliyse Kombin, değilse null. */
function dogrula(g: GelenKombin, uygunlar: Map<string, Parca>, istek: TarzIstegi, gorulen: Set<string>): Kombin | null {
  const idler = [...new Set(g.parcaIdler)];
  if (idler.length !== g.parcaIdler.length) return null;
  let ogeler: KombinOgesi[] = [];
  for (const id of idler) {
    const p = uygunlar.get(id); // dolapta var mı ve ön elemeden geçti mi
    if (!p) return null;
    ogeler.push({ parca: p, rol: rolu(p) });
  }
  const ana = ogeler.filter((o) => ANA_ROLLER.includes(o.rol));
  if (kombinKuralHatasi(ana, istek)) return null;
  // Kombin sağlamsa uymayan aksesuar yüzünden atılmaz: yalnız kurala uyan aksesuarlar kalır
  const enCok = istek.tesettur ? 4 : 3;
  ogeler = ogeler.filter((o) => AKSESUAR_ROLLERI.includes(o.rol)).reduce((l, o) => {
    if (o.parca.id !== istek.sabitId && (l.length - ana.length >= enCok || kombinKuralHatasi([...l, o], istek))) return l;
    return [...l, o];
  }, ana);
  if (istek.sabitId && !idler.includes(istek.sabitId)) return null;
  const anahtar = kombinAnahtari(ogeler);
  if (gorulen.has(anahtar) || istek.reddedilen.has(anahtar) || istek.haric?.has(anahtar)) return null;
  gorulen.add(anahtar);
  const aciklama = g.aciklama.trim().slice(0, 300);
  // Trend iddiası yalnız kombindeki bir parça onu etiketleriyle taşıyorsa gösterilir
  const trend = trendBul(g.ilham);
  const ilham = trend && ogeler.some((o) => trendeUyarMi(trend, o.parca)) ? trend.id : undefined;
  return { anahtar, ogeler: roleGoreSirala(ogeler), nedenler: [], aciklama: aciklama || undefined, ilham };
}

async function workeraSor(ayar: StilistAyari, govde: unknown): Promise<{ durum: number; veri: unknown }> {
  const kontrol = new AbortController();
  const zamanlayici = setTimeout(() => kontrol.abort(), ZAMAN_ASIMI);
  try {
    const r = await fetch(`${ayar.adres}/kombin`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-erisim-kodu': ayar.kod },
      body: JSON.stringify(govde),
      signal: kontrol.signal,
    });
    return { durum: r.status, veri: await r.json().catch(() => null) };
  } finally {
    clearTimeout(zamanlayici);
  }
}

/** Tarz Yap'ın sonucu: her kombinde aksesuar ve (dolapta uygunu varsa) gerekçeli bir parfüm bulunur. */
export async function stilisteSor(parcalar: Parca[], istek: TarzIstegi, b: StilistBaglami): Promise<StilistSonucu> {
  const sonuc = await onerileriAl(parcalar, istek, b);
  const uygun = uygunParfumler(parcalar, istek);
  const aksesuarlar = new Set<string>();
  const parfumler = new Set(sonuc.kombinler.flatMap((k) => (k.parfum ? [k.parfum.parca.id] : [])));
  const kombinler = sonuc.kombinler.map((k) => {
    // aciklama yalnız stilistten gelir; kural motoru aksesuarını kendi ekler
    const ogeler = k.aciklama ? roleGoreSirala(aksesuarTamamla(k.ogeler, parcalar, istek, aksesuarlar)) : k.ogeler;
    ogeler.forEach((o) => AKSESUAR_ROLLERI.includes(o.rol) && aksesuarlar.add(o.parca.id));
    const parfum = k.parfum ?? parfumOner(ogeler, uygun, parfumler);
    if (parfum) parfumler.add(parfum.parca.id);
    return { ...k, ogeler, parfum };
  });
  return { ...sonuc, kombinler };
}

/**
 * Tarz Yap: önce stilist (varsa), sonra kurallarla doğrulama ve tamamlama.
 * Stilist hiç cevap vermezse sonuç birebir eski kural motorunun sonucudur.
 */
async function onerileriAl(parcalar: Parca[], istek: TarzIstegi, b: StilistBaglami): Promise<StilistSonucu> {
  const adet = istek.adet ?? 3;
  const kurallarla = (haric: ReadonlySet<string> | undefined, kac: number) => tarzYap(parcalar, { ...istek, haric, adet: kac });
  const ayar = await stilistAyariOku();
  if (!ayar) return { ...kurallarla(istek.haric, adet), durum: 'bagliDegil', stilisttenGelen: 0 };

  // Kural ön elemesi: yalnız bu istekte kombine girebilecek parçalar gider
  const uygunListe = parcalar.filter((p) => parcaUygunMu(p, istek) || p.id === istek.sabitId);
  const uygunlar = new Map(uygunListe.map((p) => [p.id, p]));
  const harita = new Map(parcalar.map((p) => [p.id, p]));
  const etk = etkinlikBul(istek.etkinlik);
  const { begenilen, giyilen, begenilmeyen } = gecmis(parcalar, b, istek.reddedilen);
  const gosterilen = [...(istek.haric ?? [])].map((a) => kombinTarifi(a.split('+'), harita)).filter((x): x is string => !!x);

  const parfumler = uygunParfumler(parcalar, istek);

  let durum: StilistDurumu = 'cevrimdisi';
  const gecerli: Kombin[] = [];
  try {
    const r = await workeraSor(ayar, {
      etkinlik: etkinlikAdiTr(istek.etkinlik),
      resmiyet: etk.resmiyet,
      hava: b.havaMetni,
      not: b.not?.trim() || undefined,
      tarzlar: istek.tarzlar ?? [],
      tesettur: !!istek.tesettur,
      cinsiyet: b.cinsiyet ?? undefined,
      parcalar: uygunListe.map((p) => parcaSatiri(p) + (p.id !== istek.sabitId && istek.zevk?.parca(p.id) ? ' | kullanıcı bunu sevmiyor, başka seçenek varsa kullanma' : '')),
      parfumler: parfumler.map(parfumSatiri),
      sabitId: istek.sabitId,
      begenilen,
      begenilmeyen,
      giyilen,
      gosterilen,
    });
    hakYaz({ stilist: r.durum === 429 ? 0 : (r.veri as { kalan?: unknown } | null)?.kalan });
    if (r.durum === 401) durum = 'kod';
    else if (r.durum === 429) durum = 'sinir';
    else if (r.durum === 200) {
      const gelen = (r.veri as { kombinler?: GelenKombin[] } | null)?.kombinler ?? [];
      const gorulen = new Set<string>();
      for (const g of gelen) {
        if (!Array.isArray(g?.parcaIdler) || typeof g.aciklama !== 'string') continue;
        const k = dogrula(g, uygunlar, istek, gorulen);
        if (!k || gecerli.length >= adet) continue;
        const parfum = parfumler.find((x) => x.parca.id === g.parfumId);
        const parfumNotu = typeof g.parfumNotu === 'string' ? g.parfumNotu.trim().slice(0, 240) : '';
        gecerli.push(parfum && parfumNotu ? { ...k, parfum: { parca: parfum.parca, bilgi: parfum.bilgi, not: parfumNotu } } : k);
      }
    }
  } catch {
    durum = 'cevrimdisi'; // ağ hatası ya da 25 sn zaman aşımı
  }

  if (gecerli.length === 0) return { ...kurallarla(istek.haric, adet), durum, stilisttenGelen: 0 };
  if (gecerli.length >= adet) return { kombinler: gecerli, uyarilar: [], durum: 'stilist', stilisttenGelen: gecerli.length };
  // Eksik kalanı kural motoru tamamlar (stilistin seçtikleri tekrar gelmesin)
  const haric = new Set([...(istek.haric ?? []), ...gecerli.map((k) => k.anahtar)]);
  const ek = kurallarla(haric, adet - gecerli.length);
  return {
    kombinler: [...gecerli, ...ek.kombinler],
    uyarilar: ek.uyarilar.filter((u) => u !== 'iskeletYok'),
    durum: ek.kombinler.length ? 'karisik' : 'stilist',
    stilisttenGelen: gecerli.length,
  };
}

const ETKINLIK_TR: Record<string, string> = {
  gunluk: 'Günlük', is: 'İş', aksam: 'Akşam yemeği', randevu: 'Randevu', dugun: 'Düğün', spor: 'Spor', seyahat: 'Seyahat',
  ev: 'Evde', kina: 'Kına gecesi', nisan: 'Nişan / Söz', bayram: 'Bayram', taziye: 'Taziye / Mevlit', mulakat: 'İş görüşmesi',
  mezuniyet: 'Mezuniyet', sunnet: 'Sünnet düğünü',
};
const etkinlikAdiTr = (id: string) => ETKINLIK_TR[id] ?? id;

const HAVA_TR: Record<HavaId, string> = {
  sicak: 'Sıcak (25° üstü)', ilik: 'Ilık (18–25°)', serin: 'Serin (10–18°)', soguk: 'Soğuk (10° altı)', yagmur: 'Yağmurlu',
};

/** Claude'a giden hava satırı: seçilen hava ve (varsa) şehrin bugünkü değerleri. */
export function havaMetni(hava: HavaId, sehirAd?: string, d?: HavaDurumu | null): string {
  if (!sehirAd || !d) return HAVA_TR[hava];
  return `${HAVA_TR[hava]} · ${sehirAd} şu an ${Math.round(d.sicaklik)}°, önümüzdeki 12 saat hissedilen ${Math.round(d.enDusuk)}–${Math.round(d.enYuksek)}°, yağış ihtimali %${d.yagisIhtimali}${d.kar ? ', kar' : ''}`;
}

/** Trendyol'un kısa bağlantısının (ty.gl) gittiği ürün adresi; ürün adı orada yazar. Bulunamazsa null. Claude'a gitmez. */
export async function kisaBaglantiyiAc(adres: string): Promise<string | null> {
  const a = await stilistAyariOku();
  if (!a) return null;
  const kontrol = new AbortController();
  const zamanlayici = setTimeout(() => kontrol.abort(), 10_000);
  try {
    const r = await fetch(`${a.adres}/coz`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-erisim-kodu': a.kod },
      body: JSON.stringify({ adres }),
      signal: kontrol.signal,
    });
    const v = (await r.json()) as { adres?: unknown };
    return r.ok && typeof v.adres === 'string' ? v.adres : null;
  } catch {
    return null;
  } finally {
    clearTimeout(zamanlayici);
  }
}

/** Profil'deki "Kaydet ve dene": Worker'a ulaşılıyor mu, kod doğru mu? Claude'a gitmez. */
export async function stilistiDene(a: StilistAyari): Promise<'tamam' | 'kod' | 'anahtar' | 'ulasilamadi'> {
  const kontrol = new AbortController();
  const zamanlayici = setTimeout(() => kontrol.abort(), 10_000);
  try {
    const r = await fetch(`${a.adres.trim().replace(/\/+$/, '')}/saglik`, {
      headers: { 'x-erisim-kodu': a.kod.trim() },
      signal: kontrol.signal,
    });
    const v = (await r.json()) as { tamam?: boolean; kod?: boolean; anahtar?: boolean };
    if (!v.tamam) return 'ulasilamadi';
    if (!v.kod) return 'kod';
    return v.anahtar ? 'tamam' : 'anahtar';
  } catch {
    return 'ulasilamadi';
  } finally {
    clearTimeout(zamanlayici);
  }
}
