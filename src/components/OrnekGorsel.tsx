// Örnek kombinin görseli: dokununca ana görsel ile 2. seçenek arasında geçer; köşede hangisi olduğu yazar.
// Sağ üstteki büyüteç görseli tam ekranda açar (iki parmakla büyütülür).
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { fotoAdresi } from '@/lib/fotoDepo';
import type { OrnekKombin } from '@/lib/ornekler';
import { renk, yazi } from '@/theme';

export function OrnekGorsel({ ornek, kompakt }: { ornek: OrnekKombin; kompakt?: boolean }) {
  const { t, buyuk } = useDil();
  const [ikinci, setIkinci] = useState(false);
  const ikinciVar = !!ornek.gorsel2;
  const ref = ikinci && ikinciVar ? ornek.gorsel2 : ornek.gorsel;
  const anaAd = ornek.kolaj ? t.ornek.kolaj : t.ornek.gercekci;
  const ikinciAd = ornek.ikinciKolaj ? t.ornek.kolaj : t.ornek.ikinci;
  const etiket = ikinci && ikinciVar ? ikinciAd : anaAd;

  return (
    <View style={[st.kutu, { aspectRatio: ornek.oran ?? 1 }]}>
      <Pressable
        accessibilityRole={ikinciVar ? 'button' : 'image'}
        accessibilityLabel={`${ornek.ad}, ${etiket}`}
        disabled={!ikinciVar}
        onPress={() => setIkinci((x) => !x)}
        style={StyleSheet.absoluteFill}
      >
        {ref ? <Image source={{ uri: fotoAdresi(ref) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={180} /> : null}
      </Pressable>
      <View style={[st.rozetler, kompakt ? st.kompakt : null]} pointerEvents="none">
        <Text numberOfLines={1} style={[st.rozet, st.secili, kompakt ? st.kucuk : null]}>
          {buyuk(etiket)}
          {kompakt && ikinciVar ? '  ⇄' : ''}
        </Text>
        {ikinciVar && !kompakt ? (
          <Text numberOfLines={1} style={st.rozet}>
            {buyuk(ikinci ? anaAd : ikinciAd)} ›
          </Text>
        ) : null}
      </View>
      {ref ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.ornek.buyut}
          hitSlop={8}
          onPress={() => router.push({ pathname: '/ornek-gorsel', params: { id: ornek.id, ikinci: ikinci ? '1' : '0' } })}
          style={[st.buyut, kompakt ? st.buyutKucuk : null]}
        >
          <Simge ad="ara" boyut={kompakt ? 14 : 18} renk={renk.metin} kalinlik={1.6} />
        </Pressable>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  kutu: { width: '100%', backgroundColor: renk.yuzey, overflow: 'hidden' },
  rozetler: { position: 'absolute', left: 10, right: 10, bottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 8 },
  kompakt: { left: 6, right: 6, bottom: 6 },
  rozet: {
    fontFamily: yazi.govdeYari,
    fontSize: 9,
    letterSpacing: 1.4,
    color: renk.metin,
    backgroundColor: 'rgba(15,14,13,0.62)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    overflow: 'hidden',
  },
  secili: { color: renk.vurgu },
  buyut: { position: 'absolute', top: 10, right: 10, width: 38, height: 38, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(15,14,13,0.62)' },
  buyutKucuk: { top: 6, right: 6, width: 30, height: 30 },
  kucuk: { fontSize: 8, letterSpacing: 1, paddingHorizontal: 6, paddingVertical: 4 },
});
