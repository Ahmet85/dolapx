// Telefon (iOS/Android) fotoğraf deposu: fotoğraflar uygulamanın kendi klasörüne kopyalanır,
// ref doğrudan dosya adresidir. Web sürümü için bkz. fotoDepo.web.ts.
import { Directory, File, Paths } from 'expo-file-system';

const UZANTI: Record<string, string> = { 'image/png': 'png', 'image/webp': 'webp', 'image/jpeg': 'jpg' };

export async function fotoyuSakla(kaynakUri: string, anahtar: string, tur: 'orijinal' | 'kesik'): Promise<string> {
  const klasor = new Directory(Paths.document, 'parcalar');
  if (!klasor.exists) klasor.create({ intermediates: true, idempotent: true });
  // İçe aktarılan paketten gelen fotoğraf: data:image/...;base64,... olduğu gibi dosyaya yazılır
  const veri = /^data:([^;]+);base64,(.*)$/s.exec(kaynakUri);
  if (veri) {
    const hedef = new File(klasor, `${anahtar}.${UZANTI[veri[1]] ?? 'jpg'}`);
    if (hedef.exists) hedef.delete();
    hedef.create();
    await hedef.write(veri[2], { encoding: 'base64' });
    return hedef.uri;
  }
  const uzanti = tur === 'kesik' ? 'png' : (kaynakUri.split('?')[0].split('.').pop()?.toLowerCase() ?? 'jpg');
  const hedef = new File(klasor, `${anahtar}.${uzanti.length <= 4 ? uzanti : 'jpg'}`);
  if (hedef.exists) hedef.delete();
  await new File(kaynakUri).copy(hedef);
  return hedef.uri;
}

export function fotoyuSil(ref: string | undefined) {
  if (!ref) return;
  try {
    const f = new File(ref);
    if (f.exists) f.delete();
  } catch {
    // dosya zaten yoksa sorun değil
  }
}

export async function fotolariYukle(_refler: string[]): Promise<void> {}

export function tasinmaliMi(_ref: string): boolean {
  return false;
}

export function fotoAdresi(ref: string | undefined): string {
  return ref ?? '';
}

/** Fotoğrafı dışa aktarmak için data: adresi olarak okur. */
export async function fotoVerisi(ref: string | undefined): Promise<string | undefined> {
  if (!ref) return undefined;
  try {
    const f = new File(ref);
    if (!f.exists) return undefined;
    const uzanti = ref.split('.').pop()?.toLowerCase();
    const tur = uzanti === 'png' ? 'image/png' : uzanti === 'webp' ? 'image/webp' : 'image/jpeg';
    return `data:${tur};base64,${await f.base64()}`;
  } catch {
    return undefined;
  }
}
