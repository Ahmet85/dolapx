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

export type GiydirSonucu = { gorsel: string; oran: number } | { hata: GiydirHatasi };

export const giydirDestekleniyor = false;

export async function banaGiydir(_i: GiydirIstegi): Promise<GiydirSonucu> {
  return { hata: 'servis' };
}

export async function kombiniGiydir(_beden: BedenKaydi, _parcalar: Parca[]): Promise<GiydirSonucu> {
  return { hata: 'servis' };
}

export async function urunuKirp(uri: string, _nokta: { x: number; y: number }, _kategori: string): Promise<string> {
  return uri;
}
