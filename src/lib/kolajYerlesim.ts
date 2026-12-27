// Kolajda hangi parça nerede durur (yüzde). Ekrandaki kolaj (KombinKolaj) ve Akış'a giden resim aynı düzeni kullanır.
import type { Parca } from './gardirop';
import { AKSESUAR_ROLLERI, type KombinOgesi, type Rol } from './tarz';

export type Kutu = [sol: number, ust: number, genislik: number, yukseklik: number]; // yüzde

const YERLESIM: Record<'duz' | 'disli', Partial<Record<Rol, Kutu>> & { ekler: Kutu[]; parfum: Kutu }> = {
  duz: {
    ust: [14, 2, 50, 46],
    alt: [7, 42, 64, 50], // geniş kutu: kare fotoğraftaki pantolon da boyunu korusun
    tek: [12, 2, 54, 96],
    takim: [12, 2, 54, 96],
    ayakkabi: [64, 72, 32, 24],
    parfum: [3, 74, 15, 22],
    ekler: [
      [68, 4, 28, 20],
      [68, 26, 28, 20],
      [68, 48, 28, 20],
    ],
  },
  disli: {
    dis: [2, 4, 40, 62],
    ust: [34, 2, 40, 42],
    alt: [22, 42, 64, 50],
    tek: [30, 2, 46, 96],
    takim: [30, 2, 46, 96],
    ayakkabi: [70, 74, 28, 22],
    parfum: [8, 72, 18, 24],
    ekler: [
      [76, 4, 22, 20],
      [76, 26, 22, 20],
      [76, 48, 22, 20],
    ],
  },
};

// Çizim sırası: arkadakiler önce
const KATMAN: Rol[] = ['dis', 'alt', 'tek', 'takim', 'ust', 'ayakkabi', 'canta', 'bas', 'atki', 'taki', 'aksesuar'];

/** Çizim sırasıyla (arkadakiler önce) parçalar ve yerleri. */
export function kolajYerlesimi(ogeler: KombinOgesi[], parfum?: Parca): { parca: Parca; kutu: Kutu }[] {
  const plan = YERLESIM[ogeler.some((o) => o.rol === 'dis') ? 'disli' : 'duz'];
  let aksesuarNo = 0;
  const yerli = [...ogeler]
    .sort((a, b) => KATMAN.indexOf(a.rol) - KATMAN.indexOf(b.rol))
    .map((o) => {
      const kutu = AKSESUAR_ROLLERI.includes(o.rol) ? plan.ekler[aksesuarNo++] : plan[o.rol];
      return kutu ? { o, kutu } : null;
    })
    .filter((x) => !!x);

  // Önerilen parfüm kombinin parçası değildir; sol alttaki boşlukta küçük durur
  return [...yerli.map(({ o, kutu }) => ({ parca: o.parca, kutu })), ...(parfum ? [{ parca: parfum, kutu: plan.parfum }] : [])];
}
