// Telefon uygulamasında arka plan silme henüz yok: Expo Go'da cihaz içi model çalıştırılamıyor.
// Supabase gelince sunucu tarafında yapılacak. Web sürümü için bkz. arkaPlan.web.ts.

export const arkaPlanDestekleniyor = false;

export function arkaPlanHazirla() {}

export async function arkaPlaniKaldir(_uri: string): Promise<string | null> {
  return null;
}
