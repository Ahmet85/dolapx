// Telefon (iOS/Android) fotoğraf deposu: fotoğraflar uygulamanın kendi klasörüne kopyalanır,
// ref doğrudan dosya adresidir. Web sürümü için bkz. fotoDepo.web.ts.
import { Directory, File, Paths } from 'expo-file-system';

export async function fotoyuSakla(kaynakUri: string, anahtar: string, tur: 'orijinal' | 'kesik'): Promise<string> {
  const klasor = new Directory(Paths.document, 'parcalar');
  if (!klasor.exists) klasor.create({ intermediates: true, idempotent: true });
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
