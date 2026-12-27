// Lüks tema — taslaktaki renkler, yazı tipleri ve ölçüler.
import { Platform } from 'react-native';
export const renk = {
  zemin: '#0F0E0D',
  yuzey: '#1A1816',
  cizgi: '#2E2A26',
  cizgiKoyu: '#24211E',
  cizgiAcik: '#3A3530',
  metin: '#F3EEE6',
  ikincil: '#A8A196',
  soluk: '#8F897F',
  bosNokta: '#6B655C',
  vurgu: '#C9A96E',
  vurguAcik: '#E0C690',
  spotMerkez: '#2B2723',
  spotKenar: '#181614',
  tehlike: '#C46A5A',
} as const;

/** Fotoğrafın üstünde duran düğme ve yazıların zemini: açık renk fotoğrafta da okunur. */
export const ustuZemin = 'rgba(15,14,13,0.86)';

export const yazi = {
  serif: 'CormorantGaramond_500Medium',
  serifKalin: 'CormorantGaramond_600SemiBold',
  serifItalik: 'CormorantGaramond_500Medium_Italic',
  govde: 'Manrope_400Regular',
  govdeOrta: 'Manrope_500Medium',
  govdeYari: 'Manrope_600SemiBold',
  govdeKalin: 'Manrope_700Bold',
} as const;

export const kose = { kart: 4, buton: 2 } as const;

// Ürün fotoğrafının "vitrin" gölgesi. Telefonda fotoğrafın kendi şeklini izler;
// web'de kutu gölgesi yerine drop-shadow kullanılır (yalnızca deneme görünümü için).
export function urunGolgesi(y: number, bulaniklik: number, opaklik: number) {
  return Platform.OS === 'web'
    ? ({ filter: `drop-shadow(0px ${y}px ${bulaniklik}px rgba(0,0,0,${opaklik}))` } as object)
    : { shadowColor: '#000', shadowOpacity: opaklik, shadowRadius: bulaniklik, shadowOffset: { width: 0, height: y } };
}

// Büyük harf, geniş aralıklı küçük etiketler (KIŞ · RESMİ)
export const etiketStili = {
  fontFamily: yazi.govdeYari,
  fontSize: 10,
  letterSpacing: 1.6,
  color: renk.ikincil,
} as const;
