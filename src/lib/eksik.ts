// Eksik parça önerisi: gardırobun dengesine bakan basit kurallar + hangi etkinlik için kombin kurulamadığı.
import { NOTR_RENKLER } from './etiketler';
import type { Parca } from './gardirop';
import type { TarzTercihi } from './profil';
import { ETKINLIKLER, mevsimHavasi, rolu, tarzYap, type EtkinlikId } from './tarz';

export type EksikId = 'ortu' | 'ayakkabi' | 'dis' | 'altAz' | 'ustAz' | 'sik' | 'notrAlt' | 'notrUst' | 'kalin' | 'ince';

export function eksikleriBul(parcalar: Parca[], tarzlar: TarzTercihi[], tesettur = false): { idler: EksikId[]; etkinlikler: EtkinlikId[] } {
  const rol = (r: string) => parcalar.filter((p) => rolu(p) === r);
  const ust = rol('ust');
  const alt = rol('alt');
  const dis = rol('dis');
  const govde = [...ust, ...alt, ...rol('tek'), ...rol('takim')];
  if (govde.length < 2) return { idler: [], etkinlikler: [] }; // yorum için çok az parça

  const idler: EksikId[] = [];
  if (tesettur && !parcalar.some((p) => p.kategori === 'tesettur' && ['esarp', 'sal-ortu'].includes(p.altKategori))) idler.push('ortu');
  if (rol('ayakkabi').length === 0) idler.push('ayakkabi');
  if (dis.length === 0) idler.push('dis');
  if (ust.length > alt.length * 2) idler.push('altAz');
  else if (alt.length > ust.length * 2) idler.push('ustAz');
  if (!govde.some((p) => p.resmiyet >= 4)) idler.push('sik');
  if (alt.length && !alt.some((p) => (p.renk && NOTR_RENKLER.includes(p.renk)) || p.altKategori === 'jean')) idler.push('notrAlt');
  if (ust.length && !ust.some((p) => p.renk === 'beyaz' || p.renk === 'krem')) idler.push('notrUst');
  if (dis.length && !dis.some((p) => p.sicaklik >= 4)) idler.push('kalin');
  if (!govde.some((p) => p.sicaklik <= 2 && rolu(p) !== 'alt')) idler.push('ince');

  const hava = mevsimHavasi();
  // Özel günler (kına, taziye…) her gardıropta olmayabilir; yalnız genel etkinliklere bakılır
  const etkinlikler = ETKINLIKLER.filter((e) => !e.ozel && !e.ev).map((e) => e.id).filter(
    (id) => {
      const r = tarzYap(parcalar, { etkinlik: id, hava, tarzlar, tesettur, reddedilen: new Set(), tohum: 1, adet: 1 });
      return r.kombinler.length === 0 || r.uyarilar.includes('gevsetildi');
    },
  );
  return { idler: idler.slice(0, 4), etkinlikler };
}
