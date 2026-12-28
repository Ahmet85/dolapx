// Ekran görüntüsünden tür ve renk tahmini: şimdilik yalnız web (goruntu.web.ts).
export interface GoruntuTahmini {
  turler: { kategori: string; altKategori: string }[]; // en olasıdan başlayarak
  renk?: string;
}
export const goruntuDestekleniyor = false;
export function goruntuHazirla(_ilerleme?: (oran: number) => void) {}
export async function goruntudenTahmin(_uri: string, _nokta: { x: number; y: number }, _uygunMu: (kategori: string, altKategori: string) => boolean): Promise<GoruntuTahmini> {
  return { turler: [] };
}

export async function goruntudenRenk(_uri: string, _nokta: { x: number; y: number }): Promise<string> {
  throw new Error('yalnız web');
}
