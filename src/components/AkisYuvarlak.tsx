// Akış'ta kişinin yuvarlağı: son paylaşımının resmi, paylaşımı yoksa adının ilk harfi.
// Altın halka: görmediğin paylaşımı var.
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { akisGorselAdresi } from '@/lib/akis';
import { renk, yazi } from '@/theme';
import { Simge } from './Simge';

export function AkisYuvarlak({ ad, son, boyut = 38, yeni, arti }: { ad: string; son?: string | null; boyut?: number; yeni?: boolean; arti?: boolean }) {
  const ic = boyut - 8;
  return (
    <View style={[st.halka, { width: boyut, height: boyut, borderRadius: boyut / 2, borderColor: yeni ? renk.vurgu : renk.cizgiAcik, borderWidth: yeni ? 2 : 1 }]}>
      <View style={[st.ic, { width: ic, height: ic, borderRadius: ic / 2 }]}>
        {son ? (
          <Image source={{ uri: akisGorselAdresi(son) }} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : ad ? (
          <Text style={[st.harf, { fontSize: boyut * 0.46, lineHeight: boyut * 0.58 }]}>{ad.slice(0, 1).toLocaleUpperCase('tr')}</Text>
        ) : (
          <Simge ad="arti" boyut={boyut * 0.34} renk={renk.vurgu} />
        )}
      </View>
      {arti ? <View style={st.arti}><Simge ad="arti" boyut={11} renk={renk.zemin} kalinlik={2.6} /></View> : null}
    </View>
  );
}

const st = StyleSheet.create({
  halka: { alignItems: 'center', justifyContent: 'center' },
  ic: { overflow: 'hidden', backgroundColor: renk.yuzey, alignItems: 'center', justifyContent: 'center' },
  harf: { fontFamily: yazi.serif, color: renk.vurgu },
  arti: { position: 'absolute', right: -2, bottom: -2, width: 20, height: 20, borderRadius: 10, backgroundColor: renk.vurgu, borderWidth: 2, borderColor: renk.zemin, alignItems: 'center', justifyContent: 'center' },
});
