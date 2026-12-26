// Örnek kombinlerin hangi havaya uyduğu: örnekte hava yazmaz, giyilen parçaların türünden ve mevsiminden çıkarılır.
import type { HavaId, KombinOgesi } from './tarz';

const KALIN_DIS = ['kaban', 'mont'];
const SICAK_TUTAN = ['kazak', 'hirka', 'sweatshirt'];

export function ornekHavalari(ogeler: KombinOgesi[]): HavaId[] {
  const dislar = ogeler.filter((o) => o.rol === 'dis').map((o) => o.parca);
  const ustler = ogeler.filter((o) => o.rol === 'ust' || o.rol === 'tek' || o.rol === 'takim').map((o) => o.parca);
  const kislik = (m: string[]) => m.length === 0 || m.includes('kis');
  const sicakTutan = ustler.some((p) => SICAK_TUTAN.includes(p.altKategori));

  if (dislar.some((p) => KALIN_DIS.includes(p.altKategori) && kislik(p.mevsimler))) return ['soguk', 'yagmur'];
  if (dislar.some((p) => p.altKategori !== 'blazer' && p.altKategori !== 'yelek')) return ['serin', 'yagmur'];
  if (dislar.length) return sicakTutan ? ['serin', 'ilik'] : ['ilik'];
  if (sicakTutan) return ['ilik'];
  return ['sicak', 'ilik'];
}
