// Kırışıklık azaltma: telefonda şimdilik yok (web sürümünde utu.web.ts).
export const utuDestekleniyor = false;
export type UtuGucu = 'hafif' | 'orta' | 'guclu';
export async function kirisikligiAzalt(_uri: string, _guc: UtuGucu): Promise<string | null> {
  return null;
}
