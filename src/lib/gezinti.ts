import { router } from 'expo-router';

// Geri gidilecek ekran yoksa (ör. sayfa doğrudan açıldıysa) gardıroba dön.
export function geriDon() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/**
 * Detay ekranlarında sağa/sola kaydırma sırası: liste ekranı, bir öğeyi açmadan hemen önce o an
 * gördüğü sırayı (filtreli, sıralı) buraya yazar. Detay bu sırayla gezer; sıra yoksa varsayılanı kullanır.
 */
export type SiraTuru = 'parca' | 'kombin' | 'ornek';
const siralar: Partial<Record<SiraTuru, string[]>> = {};

export function siraKaydet(tur: SiraTuru, idler: string[]) {
  siralar[tur] = idler;
}

/** Kaydedilen sıra bu öğeyi içeriyorsa o, yoksa varsayılan sıra; ikisinde de yoksa yalnız öğe. */
export function siraAl(tur: SiraTuru, id: string, varsayilan: string[]): string[] {
  const s = siralar[tur];
  if (s?.includes(id)) return s.filter((x) => varsayilan.includes(x));
  return varsayilan.includes(id) ? varsayilan : [id];
}
