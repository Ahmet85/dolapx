// "Bana giydir" telefon uygulamasında henüz yok; web sürümü: banaGiydir.web.ts
import type { BedenKaydi } from './bedenKaydi';
import type { Parca } from './gardirop';

export type GiydirHatasi = 'ayar' | 'kod' | 'sinir' | 'ret' | 'servis';

export interface GiydirIstegi {
  beden: BedenKaydi;
  urun: Parca; // alınacak ürün (fotoğrafı ürünün kırpılmış görseli)
  parcalar: Parca[]; // yanına dolaptan giyilecekler
  dis: boolean; // kombinde dış giyim var
}

export const giydirDestekleniyor = false;

export async function banaGiydir(_i: GiydirIstegi): Promise<{ gorsel: string; oran: number } | { hata: GiydirHatasi }> {
  return { hata: 'servis' };
}

export async function urunuKirp(uri: string, _nokta: { x: number; y: number }, _kategori: string): Promise<string> {
  return uri;
}
