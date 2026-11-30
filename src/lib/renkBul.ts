// Fotoğraftan baskın renk tahmini. Telefonda şimdilik yok (arka plan silme sunucuya taşınınca eklenecek).
export async function renkTahmin(_uri: string): Promise<{ ana?: string; ikinci?: string } | null> {
  return null;
}

export async function renkPaylari(_uri: string): Promise<Record<string, number> | null> {
  return null;
}
