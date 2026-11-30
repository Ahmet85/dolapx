// Telefon uygulamasında aynı fotoğraf kontrolü henüz yok. Web: benzerlik.web.ts.
export const benzerlikDestekleniyor = false;
export type Iz = Uint8ClampedArray;
export async function izCikar(_uri: string): Promise<Iz | null> {
  return null;
}
export function izFarki(_a: Iz, _b: Iz): number {
  return Infinity;
}
export const AYNI_ESIK = 8;
