// Sekme (ya da Kombinler'deki bölüm) değişince ekran en baştan görünsün.
// Bir ayrıntı sayfasından geri dönmek sekme değişimi değildir: liste kaldığı yerde durur.
import { useEffect, useRef, type RefObject } from 'react';

type Kaydirici = { scrollTo?: (o: { y: number; animated: boolean }) => void; scrollToOffset?: (o: { offset: number; animated: boolean }) => void };
const kayitli = new Map<string, Set<RefObject<unknown>>>();

/** Sekmenin kaydırılan alanına verilecek ref. */
export function useBasaDonen<T>(sekme: string) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const k = kayitli.get(sekme) ?? new Set();
    kayitli.set(sekme, k.add(ref));
    return () => {
      k.delete(ref);
    };
  }, [sekme]);
  return ref;
}

export function basaDon(sekme?: string) {
  kayitli.get(sekme ?? '')?.forEach((r) => {
    const k = r.current as Kaydirici | null;
    if (k?.scrollToOffset) k.scrollToOffset({ offset: 0, animated: false });
    else k?.scrollTo?.({ y: 0, animated: false });
  });
}
