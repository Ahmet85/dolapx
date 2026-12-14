// Örnek kombinin görseli: dokununca ana görsel ile 2. seçenek arasında geçer; köşede hangisi olduğu yazar.
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDil } from '@/i18n';
import { fotoAdresi } from '@/lib/fotoDepo';
import type { OrnekKombin } from '@/lib/ornekler';
import { renk, yazi } from '@/theme';

export function OrnekGorsel({ ornek, kompakt }: { ornek: OrnekKombin; kompakt?: boolean }) {
  const { t, buyuk } = useDil();
  const [ikinci, setIkinci] = useState(false);
  const ikinciVar = !!ornek.gorsel2;
  const ref = ikinci && ikinciVar ? ornek.gorsel2 : ornek.gorsel;
  const etiket = ikinci && ikinciVar ? t.ornek.ikinci : ornek.kolaj ? t.ornek.kolaj : t.ornek.gercekci;

  return (
    <Pressable
      accessibilityRole={ikinciVar ? 'button' : 'image'}
      accessibilityLabel={`${ornek.ad}, ${etiket}`}
      disabled={!ikinciVar}
      onPress={() => setIkinci((x) => !x)}
      style={[st.kutu, { aspectRatio: ornek.oran ?? 1 }]}
    >
      {ref ? <Image source={{ uri: fotoAdresi(ref) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={180} /> : null}
      <View style={[st.rozetler, kompakt ? st.kompakt : null]}>
        <Text numberOfLines={1} style={[st.rozet, st.secili, kompakt ? st.kucuk : null]}>
          {buyuk(etiket)}
          {kompakt && ikinciVar ? '  ⇄' : ''}
        </Text>
        {ikinciVar && !kompakt ? (
          <Text numberOfLines={1} style={st.rozet}>
            {buyuk(ikinci ? (ornek.kolaj ? t.ornek.kolaj : t.ornek.gercekci) : t.ornek.ikinci)} ›
          </Text>
        ) : null}
      </View>
    </Pressable>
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
  kucuk: { fontSize: 8, letterSpacing: 1, paddingHorizontal: 6, paddingVertical: 4 },
});
