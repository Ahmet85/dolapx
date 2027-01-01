// Paylaşım kartlarının ortak davranışı (Akış ve kişi sayfası): beğeni güncellemesi, kaydetme, silinince yenileme.
import { useCallback, useState, type Dispatch, type SetStateAction } from 'react';
import { kayitDegis, kayitlilar, type Gonderi } from './akis';

export function useAkisEylemleri(setListe: Dispatch<SetStateAction<Gonderi[] | null>>, yukle: () => void, onHata: (m: string) => void) {
  const [kayit, setKayit] = useState<Gonderi[]>([]);
  const kayitOku = useCallback(() => kayitlilar().then(setKayit), []);
  const kart = (g: Gonderi) => ({
    g,
    kayitli: kayit.some((k) => k.id === g.id),
    onDegis: (y: Gonderi) => setListe((l) => l?.map((x) => (x.id === y.id ? y : x)) ?? null),
    onKaydet: async () => setKayit(await kayitDegis(g)),
    onYenile: async () => {
      if (kayit.some((k) => k.id === g.id)) setKayit(await kayitDegis(g));
      yukle();
    },
    onHata,
  });
  return { kayitOku, kart };
}
