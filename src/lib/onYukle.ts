// Kaydırınca gelecek fotoğrafları önceden yükler; böylece geçişte boş kare görünmez.
import { Image } from 'expo-image';

const yuklenen = new Set<string>();

export function onYukle(adresler: (string | undefined)[]) {
  const yeni = adresler.filter((a): a is string => !!a && !yuklenen.has(a));
  if (!yeni.length) return;
  if (yuklenen.size > 400) yuklenen.clear();
  yeni.forEach((a) => yuklenen.add(a));
  Image.prefetch(yeni).catch(() => {});
}
