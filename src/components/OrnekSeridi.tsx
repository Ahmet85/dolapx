// Gardırop'un başında yana kayan Örnekler şeridi: önce "Alınacaklar"daki en yeniler, sonra her gün başka yerden başlayan seçki.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useDil } from '@/i18n';
import { fotoAdresi } from '@/lib/fotoDepo';
import { siraKaydet } from '@/lib/gezinti';
import { ALINACAKLAR, useOrnekler } from '@/lib/ornekler';
import { kose, renk, yazi } from '@/theme';
import { Etiket } from './Ortak';

const EN_COK = 14;

export function OrnekSeridi() {
  const { t } = useDil();
  const { ornekler } = useOrnekler();
  const [gun] = useState(() => Math.floor(Date.now() / 86_400_000));
  const liste = useMemo(() => {
    const gorselli = ornekler.filter((o) => o.gorsel && !o.kolaj);
    const alinacak = gorselli.filter((o) => o.seckin === ALINACAKLAR).reverse().slice(0, 4);
    const kalan = gorselli.filter((o) => o.seckin !== ALINACAKLAR);
    const bas = kalan.length ? (gun * 5) % kalan.length : 0;
    return [...alinacak, ...kalan.slice(bas), ...kalan.slice(0, bas)].slice(0, EN_COK);
  }, [ornekler, gun]);
  if (!liste.length) return null;
  return (
    <View style={st.kutu}>
      <View style={st.ust}>
        <Text style={st.baslik}>{t.ornek.serit}</Text>
        <Pressable accessibilityRole="link" accessibilityLabel={`${t.ornek.serit}: ${t.ornek.hepsi(ornekler.length)}`} hitSlop={12} onPress={() => router.navigate({ pathname: '/kombinler', params: { bolum: 'ornek' } })}>
          <Etiket renk={renk.vurgu} boyut={10}>{`${t.ornek.hepsi(ornekler.length)} ›`}</Etiket>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
        {liste.map((o) => (
          <Pressable
            key={o.id}
            accessibilityRole="link"
            accessibilityLabel={o.ad}
            onPress={() => {
              siraKaydet('ornek', liste.map((x) => x.id));
              router.push({ pathname: '/ornek/[id]', params: { id: o.id } });
            }}
            style={({ pressed }) => [st.kart, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Image source={{ uri: fotoAdresi(o.gorsel) }} style={st.gorsel} contentFit="cover" contentPosition="top" />
            {o.seckin === ALINACAKLAR ? <View style={st.isaret}><Text style={st.isaretYazi}>{t.giydir.alinacak}</Text></View> : null}
            <Text numberOfLines={1} style={st.ad}>{o.ad}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  kutu: { gap: 12, paddingTop: 16, paddingBottom: 22 },
  ust: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  baslik: { fontFamily: yazi.serifItalik, fontSize: 28, color: renk.metin },
  kart: { width: 158, gap: 8 },
  gorsel: { width: 158, height: 237, borderRadius: kose.kart, backgroundColor: renk.yuzey },
  isaret: { position: 'absolute', top: 8, left: 8, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, backgroundColor: renk.vurgu },
  isaretYazi: { fontFamily: yazi.govdeYari, fontSize: 10, color: renk.zemin },
  ad: { fontFamily: yazi.serif, fontSize: 17, color: renk.metin },
});
