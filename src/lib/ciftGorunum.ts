// Aynı ürünün ikinci fotoğrafı (yandan görünüm) toplu eklemede ayrı parça olmuştu. Burada tek parçada birleşir:
// ikinci fotoğraf `fotoYan` olur, giyilme bilgisi toplanır, kombin ve örneklerdeki kimlik ana parçaya döner.
import type { Parca } from './gardirop';

/** yan görünümün kaydı → ana parça (fotoğraflara bakılarak eşleştirildi, kullanıcı doğruladı) */
const ANA: Record<string, string> = {
  mx649e3evdc6l6: 'mx649e81ugiurn', // gri kapitone eşofman altı
  mx6133gmie5hsq: 'mx613386jyjzt4', // siyah spor kasket
  mx61332yo9jv7a: 'mx613352w61sqt', // etnik desenli kasket
  mx6069oovlft66: 'mx6069ecnh7xl6', // kazayağı gri kasket
  mx6069cewvgl3u: 'mx60697p8htn80', // ekose gri kasket
  mx6069my3g8q3x: 'mx6069ktmsukfq', // siyah deri kasket
  mx3x021e7itqq7: 'mx3x025azp96nm', // "Stay Real" etnik spor ayakkabı
};

export const anaId = (id: string): string => (Object.hasOwn(ANA, id) ? ANA[id] : id);

/** Kimlik listesini ana parçalara çevirir; değişen yoksa aynı liste döner. */
export function anaIdler(idler: string[]): string[] {
  return idler.some((id) => anaId(id) !== id) ? [...new Set(idler.map(anaId))] : idler;
}

/** Kombin anahtarı ('+' ile birleşik, sıralı kimlikler). */
export function anaAnahtar(anahtar: string): string {
  const eski = anahtar.split('+');
  const yeni = anaIdler(eski);
  return yeni === eski ? anahtar : [...yeni].sort().join('+');
}

const enYeni = (a?: string, b?: string) => (a && b ? (a > b ? a : b) : (a ?? b));

/** Çiftleri birleştirir. Ana kayıt yoksa yan kayıt onun kimliğini alır. Değişen yoksa aynı liste döner. */
export function ciftleriBirlestir(liste: Parca[]): Parca[] {
  if (!liste.some((p) => anaId(p.id) !== p.id)) return liste;
  const yanlar = new Map(liste.filter((p) => anaId(p.id) !== p.id).map((p) => [anaId(p.id), p]));
  const idler = new Set(liste.map((p) => p.id));
  return liste.flatMap((p) => {
    const ana = anaId(p.id);
    if (ana !== p.id) return idler.has(ana) ? [] : [{ ...p, id: ana }];
    const yan = yanlar.get(p.id);
    if (!yan) return [p];
    const gecmis = p.giyilmeGecmisi || yan.giyilmeGecmisi ? [...new Set([...(p.giyilmeGecmisi ?? []), ...(yan.giyilmeGecmisi ?? [])])].sort() : undefined;
    return [
      {
        ...p,
        fotoYan: p.fotoYan ?? yan.foto,
        fiyat: p.fiyat ?? yan.fiyat,
        marka: p.marka ?? yan.marka,
        giyilmeSayisi: p.giyilmeSayisi + yan.giyilmeSayisi,
        sonGiyilme: enYeni(p.sonGiyilme, yan.sonGiyilme),
        giyilmeGecmisi: gecmis,
      },
    ];
  });
}
