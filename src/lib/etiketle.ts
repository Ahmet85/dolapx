// Telefon uygulamasında cihaz içi etiketleme henüz yok (Expo Go'da model çalıştırılamıyor). Web sürümü: etiketle.web.ts.
export const etiketlemeDestekleniyor = false;

export interface TurAdayi {
  kategori: string;
  altKategori: string;
  olasilik: number;
}

export interface EtiketTahmini {
  turler: TurAdayi[];
  desen?: string;
  renk?: string;
  ikinciRenk?: string;
}

export function etiketlemeHazirla(_ilerleme?: (oran: number) => void): Promise<unknown> {
  return Promise.resolve();
}

export async function etiketTahmin(_o: { kesik?: string; orijinal: string; paylar?: Record<string, number> | null }, _uygunMu?: (kategori: string, altKategori: string) => boolean): Promise<EtiketTahmini> {
  return { turler: [] };
}
