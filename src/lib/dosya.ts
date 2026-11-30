// Telefon: yedek dosyası uygulama klasörüne yazılıp paylaşım sayfasıyla gönderilir.
// Dosya seçmek için belge seçici henüz eklenmedi; içe aktarma şimdilik web sürümünde.
import { File, Paths } from 'expo-file-system';
import { Share } from 'react-native';

export const dosyaSecilebilir = false;

export async function dosyaKaydet(ad: string, icerik: string): Promise<void> {
  const f = new File(Paths.cache, ad);
  if (f.exists) f.delete();
  f.create();
  await f.write(icerik);
  await Share.share({ url: f.uri, title: ad });
}

export async function dosyaSec(): Promise<string | null> {
  return null;
}
