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

/** Sıradaki komşular: önceki, sonraki ve ondan sonraki (önceden yüklemek için). */
export function komsular(sira: string[], id: string): string[] {
  const i = sira.indexOf(id);
  if (i < 0) return [];
  return [sira[i - 1], sira[i + 1], sira[i + 2]].filter((x): x is string => !!x);
}

/**
 * Tam ekran görselde kaydırarak başka öğeye geçilip kapatılınca, alttaki detay da o öğeye geçsin:
 * tam ekran son gösterdiğini yazar, detay ekranı odağa gelince bir kez okur.
 */
const sonGorulen: Partial<Record<SiraTuru, string>> = {};
export function sonGoruleniYaz(tur: SiraTuru, id: string) {
  sonGorulen[tur] = id;
}
export function sonGoruleniAl(tur: SiraTuru): string | undefined {
  const id = sonGorulen[tur];
  delete sonGorulen[tur];
  return id;
}
