// İkinci el satış ilanı: parçanın etiketlerinden başlık, açıklama ve fiyat önerisi (Dolap, Gardrops, Letgo'ya yapıştırmak için).
import type { Dil } from '@/i18n';
import type { Metinler } from '@/i18n/metinler';
import { DESENLER, KALIPLAR, KUMASLAR, RENKLER, secenekAdi } from './etiketler';
import type { Parca } from './gardirop';
import { altKategoriBul } from './kategoriler';
import { mevsimMetni } from './ozet';

export type IlanDurumu = 'etiketli' | 'az' | 'iyi';
export const ILAN_DURUMLARI: IlanDurumu[] = ['etiketli', 'az', 'iyi'];

// Alış fiyatına göre ikinci el oranı
const ORAN: Record<IlanDurumu, number> = { etiketli: 0.7, az: 0.5, iyi: 0.35 };

/** Kullanım sayısına göre varsayılan durum. */
export function varsayilanDurum(p: Parca): IlanDurumu {
  if (p.giyilmeSayisi === 0) return 'etiketli';
  return p.giyilmeSayisi <= 5 ? 'az' : 'iyi';
}

/** Alış fiyatından ikinci el fiyat önerisi; 10 TL'ye yuvarlanır. Fiyat yoksa undefined. */
export function fiyatOner(p: Parca, durum: IlanDurumu): number | undefined {
  if (!p.fiyat) return undefined;
  return Math.max(10, Math.round((p.fiyat * ORAN[durum]) / 10) * 10);
}

export function ilanBasligi(p: Parca, dil: Dil): string {
  const tur = altKategoriBul(p.kategori, p.altKategori)?.ad[dil] ?? '';
  const renkAd = secenekAdi(RENKLER, p.renk, dil);
  return [p.marka, renkAd, tur].filter(Boolean).join(' ');
}

export function ilanMetni(p: Parca, o: { dil: Dil; t: Metinler; durum: IlanDurumu; beden: string; fiyat?: number; not: string }): string {
  const { dil, t } = o;
  const satirlar: string[] = [ilanBasligi(p, dil), ''];
  satirlar.push(`${t.ilan.alan.durum}: ${t.ilan.durumAd[o.durum]}`);
  if (o.beden.trim()) satirlar.push(`${t.ilan.alan.beden}: ${o.beden.trim()}`);
  if (p.marka) satirlar.push(`${t.alan.marka}: ${p.marka}`);
  const renkler = [p.renk, p.ikinciRenk].filter(Boolean).map((r) => secenekAdi(RENKLER, r, dil));
  if (renkler.length) satirlar.push(`${t.alan.renk}: ${renkler.join(', ')}`);
  if (p.kumas) satirlar.push(`${t.alan.kumas}: ${secenekAdi(KUMASLAR, p.kumas, dil)}`);
  if (p.desen && p.desen !== 'duz') satirlar.push(`${t.alan.desen}: ${secenekAdi(DESENLER, p.desen, dil)}`);
  if (p.kalip) satirlar.push(`${t.alan.kalip}: ${secenekAdi(KALIPLAR, p.kalip, dil)}`);
  satirlar.push(`${t.alan.mevsim}: ${mevsimMetni(p.mevsimler, dil, t)}`);
  if (o.not.trim()) satirlar.push('', o.not.trim());
  if (o.fiyat) satirlar.push('', `${t.ilan.alan.fiyat}: ${o.fiyat} TL`);
  satirlar.push('', t.ilan.kapanis);
  return satirlar.join('\n');
}
