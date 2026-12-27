// "Dolabıma yakışır mı?": almayı düşündüğün parça dolaptakilerle kombin motorunda denenir (lib/ihtiyac.ts ile aynı motor).
// Motor üç canlı renge kadar izin verir; burada en çok bir canlı renk sayılır, yoksa her parça "yakışır" çıkardı.
import { NOTR_RENKLER } from './etiketler';
import type { Parca } from './gardirop';
import { HAVALAR, sanalParca, varMi, type Ihtiyac } from './ihtiyac';
import type { TarzTercihi } from './profil';
import { adayEtkisi, ANA_ROLLER, rolu, type EtkinlikId, type HavaId } from './tarz';
import { suankiSezon } from './trendler';

const ETKINLIKLER: EtkinlikId[] = ['gunluk', 'is', 'aksam', 'randevu', 'spor'];

export interface YakisirSonucu {
  karar: 'yakisir' | 'kismen' | 'uymuyor';
  uyan: number; // birlikte giyilebilen dolap parçası
  toplam: number; // bu parçanın yanına gelebilecek türden kaç parça var
  turSayisi: number; // dolapta aynı türden kaç parça var
  canli: boolean; // canlı renk ya da desen: sade parçalarla durur
  benzerler: Parca[]; // dolapta aynı tür ve yakın renkte olanlar
  havalar: HavaId[]; // iş gördüğü havalar
  etkinlikler: EtkinlikId[];
  ihtiyac: Ihtiyac | null; // örnek kombinleri kurmak için
}

export interface DenenenParca {
  kategori: string;
  altKategori: string;
  renk: string;
  kumas?: string;
  desen?: string;
}

/** Hesap adım adım yapılır (arada ekrana yer verilir); iptal true dönerse null. */
export async function yakisirMi(d: DenenenParca, tumu: Parca[], profil: { tarzlar: TarzTercihi[]; tesettur: boolean }, iptal: () => boolean = () => false): Promise<YakisirSonucu | null> {
  const parca: Parca = { ...sanalParca([d.kategori, d.altKategori, d.renk, d.kumas]), desen: d.desen ?? 'duz' };
  const parcalar = tumu.filter((p) => p.kategori !== 'parfum' && p.kategori !== 'ev').map((p) => (p.durum === 'dolapta' ? p : { ...p, durum: 'dolapta' as const }));
  const asil = new Map(tumu.map((p) => [p.id, p]));
  const rol = rolu(parca);
  const govde = rol === 'tek' || rol === 'takim';
  const yanina = parcalar.filter((p) => {
    const r = rolu(p);
    if (!ANA_ROLLER.includes(r) || r === rol) return false;
    if (govde) return r === 'ayakkabi' || r === 'dis';
    return !((rol === 'ust' || rol === 'alt') && (r === 'tek' || r === 'takim'));
  });

  const suan = suankiSezon();
  const havalar = new Set<HavaId>();
  const uyanlar = new Set<string>();
  const etkinlikSayisi = new Map<EtkinlikId, number>();
  let en: { hava: HavaId; etkinlik: EtkinlikId; n: number; secenek: number } | null = null;
  for (const hava of [...HAVALAR[suan], ...HAVALAR[suan === 'kis' ? 'yaz' : 'kis']])
    for (const etkinlik of ETKINLIKLER) {
      await new Promise((r) => setTimeout(r, 0));
      if (iptal()) return null;
      const e = adayEtkisi(parca, parcalar, { etkinlik, hava, tarzlar: profil.tarzlar, tesettur: profil.tesettur, reddedilen: new Set() }, 1);
      if (!e || !e.uyanlar.length) continue;
      e.uyanlar.forEach((id) => uyanlar.add(id));
      havalar.add(hava);
      etkinlikSayisi.set(etkinlik, Math.max(etkinlikSayisi.get(etkinlik) ?? 0, e.uyanlar.length));
      if (!en || e.uyanlar.length > en.n) en = { hava, etkinlik, n: e.uyanlar.length, secenek: e.secenek };
    }

  const uyan = uyanlar.size;
  const oran = yanina.length ? uyan / yanina.length : 0;
  return {
    karar: !uyan ? 'uymuyor' : oran >= (govde ? 0.2 : 0.4) ? 'yakisir' : 'kismen',
    uyan,
    toplam: Math.max(uyan, yanina.length),
    turSayisi: parcalar.filter((p) => p.altKategori === d.altKategori).length,
    canli: (d.altKategori !== 'jean' && ![...NOTR_RENKLER, 'altin', 'gumus'].includes(d.renk)) || (!!d.desen && d.desen !== 'duz'),
    benzerler: parcalar.filter((p) => varMi(parca, d.kumas, p)).map((p) => asil.get(p.id)!),
    havalar: [...havalar],
    etkinlikler: [...etkinlikSayisi].sort((a, b) => b[1] - a[1]).map(([id]) => id).slice(0, 3),
    ihtiyac: en && { id: parca.id, parca, uyanlar: [...uyanlar].map((id) => asil.get(id)!), dar: { etkinlik: en.etkinlik, hava: en.hava, rol, secenek: en.secenek }, turYok: false },
  };
}
