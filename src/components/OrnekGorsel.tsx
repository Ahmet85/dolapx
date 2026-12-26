// Örnek kombinin görseli: dokundukça fotoğraf → 2. fotoğraf → açıklama kartı döner; köşede hangisi olduğu yazar.
// Sağ üstteki büyüteç görseli tam ekranda açar (iki parmakla büyütülür).
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { fotoAdresi } from '@/lib/fotoDepo';
import { ornekGorunumleri, type OrnekKombin } from '@/lib/ornekler';
import { renk, yazi } from '@/theme';
import { OrnekKart } from './OrnekKart';

export function OrnekGorsel({ ornek, kompakt }: { ornek: OrnekKombin; kompakt?: boolean }) {
  const { t, buyuk } = useDil();
  const [sira, setSira] = useState(0);
  const gorunumler = ornekGorunumleri(ornek);
  const cok = gorunumler.length > 1;
  const gorunum = gorunumler[sira % gorunumler.length];
  const ref = gorunum === 'ikinci' ? ornek.gorsel2 : ornek.gorsel;
  const adlar = { ana: ornek.kolaj ? t.ornek.kolaj : t.ornek.gercekci, ikinci: t.ornek.ikinci, kart: t.ornek.kart };
  const etiket = adlar[gorunum];

  return (
    <View style={[st.kutu, { aspectRatio: ornek.oran ?? 1 }]}>
      <Pressable
        accessibilityRole={cok ? 'button' : 'image'}
        accessibilityLabel={`${ornek.ad}, ${etiket}`}
        disabled={!cok}
        onPress={() => setSira((x) => x + 1)}
        style={StyleSheet.absoluteFill}
      >
        {gorunum === 'kart' ? (
          <OrnekKart ornek={ornek} kompakt={kompakt} />
        ) : ref ? (
          <Image source={{ uri: fotoAdresi(ref) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={180} />
        ) : null}
      </Pressable>
      <View style={[st.rozetler, kompakt ? st.kompakt : null]} pointerEvents="none">
        <Text numberOfLines={1} style={[st.rozet, st.secili, kompakt ? st.kucuk : null]}>
          {buyuk(etiket)}
          {kompakt && cok ? '  ⇄' : ''}
        </Text>
        {cok && !kompakt ? (
          <Text numberOfLines={1} style={st.rozet}>
            {buyuk(adlar[gorunumler[(sira + 1) % gorunumler.length]])} ›
          </Text>
        ) : null}
      </View>
      {gorunum === 'kart' || ref ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.ornek.buyut}
          hitSlop={8}
          onPress={() => router.push({ pathname: '/ornek-gorsel', params: { id: ornek.id, gorunum } })}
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
