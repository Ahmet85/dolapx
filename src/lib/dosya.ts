// Telefon: yedek dosyası uygulama klasörüne yazılıp paylaşım sayfasıyla gönderilir.
// Dosya seçmek için belge seçici henüz eklenmedi; içe aktarma şimdilik web sürümünde.
import { File, Paths } from 'expo-file-system';
import { Share } from 'react-native';

export const dosyaSecilebilir = false;

export function dosyaYazici() {
  const bolumler: string[] = [];
  return {
    yaz: (metin: string) => void bolumler.push(metin),
    kaydet: async (ad: string) => {
      const f = new File(Paths.cache, ad);
      if (f.exists) f.delete();
      f.create();
      await f.write(bolumler.join(''));
      await Share.share({ url: f.uri, title: ad });
    },
  };
}

export const secileniBirak = () => {};

export async function dosyaSec(): Promise<string | null> {
  return null;
}
