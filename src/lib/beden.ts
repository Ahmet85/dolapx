// Telefon uygulamasında vücut noktası bulma henüz yok (Expo Go'da model çalıştırılamıyor). Web: beden.web.ts.
export const bedenDestekleniyor = false;

export interface Nokta {
  x: number;
  y: number;
  g: number;
}

export function bedenHazirla() {}

export async function noktalariBul(_uri: string): Promise<{ noktalar: Nokta[]; en: number; boy: number } | null> {
  return null;
}

export async function kirp(uri: string): Promise<{ uri: string; oran: number }> {
  return { uri, oran: 0.8 };
}
