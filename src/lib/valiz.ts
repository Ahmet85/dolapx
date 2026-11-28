// Valiz modu: her gün için bir kombin; parçaları mümkün olduğunca tekrar kullanarak valizi küçük tutar.
import type { Parca } from './gardirop';
import type { TarzTercihi } from './profil';
import { ANA_ROLLER, ORTULER, roleGoreSirala, rolu, tarzYap, type EtkinlikId, type HavaId, type Rol } from './tarz';

export interface ValizIstegi {
  gun: number;
  hava: HavaId;
  etkinlikler: EtkinlikId[]; // ilki her gün; sonrakiler (düğün, iş…) birer güne yayılır
  tarzlar: TarzTercihi[];
  tohum: number;
  tesettur?: boolean;
}

export interface ValizPlani {
  gunler: { etkinlik: EtkinlikId; ids: string[] }[]; // ids boşsa o gün kombin kurulamadı
  parcaIdler: string[];
}

const GOVDE: Rol[] = ['ust', 'alt', 'tek', 'takim'];

export function valizHazirla(parcalar: Parca[], istek: ValizIstegi): ValizPlani {
  // Her etkinlik için çok sayıda aday kombin (aksesuarlar valizi şişirmesin diye çıkarılır)
  const adaylar = new Map<EtkinlikId, string[][]>();
  for (const e of new Set(istek.etkinlikler)) {
    const r = tarzYap(parcalar, { etkinlik: e, hava: istek.hava, tarzlar: istek.tarzlar, tesettur: istek.tesettur, reddedilen: new Set(), tohum: istek.tohum, adet: 30 });
    adaylar.set(
      e,
      // başörtüsü aksesuar sayılmaz, valize girer
      r.kombinler.map((k) => k.ogeler.filter((o) => ANA_ROLLER.includes(o.rol) || ORTULER.includes(o.parca.altKategori)).map((o) => o.parca.id)),
    );
  }

  const rolBul = new Map(parcalar.map((p) => [p.id, rolu(p)]));
  const secili = new Set<string>();
  const kullanim = new Map<string, number>();
  const kullanilan = new Set<string>();
  const gunler: ValizPlani['gunler'] = [];

  const takvim = gunlereDagit(istek.gun, istek.etkinlikler);
  for (let i = 0; i < istek.gun; i++) {
    const etkinlik = takvim[i];
    let enIyi: string[] | null = null;
    let enDusuk = Infinity;
    (adaylar.get(etkinlik) ?? []).forEach((ids, sira) => {
      const anahtar = [...ids].sort().join('+');
      let maliyet = sira * 0.02 + (kullanilan.has(anahtar) ? 3 : 0); // aynı kombini tekrar etme
      for (const id of ids) {
        if (!secili.has(id)) maliyet += 1; // valize yeni parça
        const n = kullanim.get(id) ?? 0;
        if (GOVDE.includes(rolBul.get(id)!) && n >= 2) maliyet += (n - 1) * 0.7; // aynı üstü/altı her gün giyme
      }
      if (maliyet < enDusuk) {
        enDusuk = maliyet;
        enIyi = ids;
      }
    });
    const ids: string[] = enIyi ?? [];
    ids.forEach((id) => {
      secili.add(id);
      kullanim.set(id, (kullanim.get(id) ?? 0) + 1);
    });
    if (ids.length) kullanilan.add([...ids].sort().join('+'));
    gunler.push({ etkinlik, ids });
  }

  const parcaIdler = roleGoreSirala([...secili].map((id) => ({ id, rol: rolBul.get(id)! }))).map((x) => x.id);
  return { gunler, parcaIdler };
}

/** İlk etkinlik her güne; diğerleri birer kez, günlere eşit aralıkla yerleşir. */
export function gunlereDagit(gun: number, etkinlikler: EtkinlikId[]): EtkinlikId[] {
  const takvim: EtkinlikId[] = Array(gun).fill(etkinlikler[0] ?? 'gunluk');
  const ekler = etkinlikler.slice(1, gun + 1);
  ekler.forEach((e, k) => {
    takvim[Math.min(gun - 1, Math.floor(((k + 1) * gun) / (ekler.length + 1)))] = e;
  });
  return takvim;
}
