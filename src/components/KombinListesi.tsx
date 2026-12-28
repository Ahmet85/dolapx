// Kombinler > Kaydettiklerim: kaydedilen kombinler vitrin gibi dizilir; "Kendi kombinini kur" ile elle kombin.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KombinKolaj } from '@/components/KombinKolaj';
import { Buton, Etiket } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { useBasaDonen } from '@/lib/basaDon';
import { fotoAdresi } from '@/lib/fotoDepo';
import { siraKaydet } from '@/lib/gezinti';
import { useGardirop } from '@/lib/gardirop';
import { kombinOgeleri, useKombinler } from '@/lib/kombinler';
import { kombinGorseli, useOrnekler } from '@/lib/ornekler';
import { kose, renk, yazi } from '@/theme';

export function KombinListesi({ secici }: { secici: ReactNode }) {
  const { t } = useDil();
  const { parcalar } = useGardirop();
  const { kombinler } = useKombinler();
  const { ornekler } = useOrnekler();
  const liste = useBasaDonen<FlatList>('kombinler');
  const ust = useSafeAreaInsets().top;

  const kur = (
    <Buton yazi={t.kombin.kur} tur="ikincil" onPress={() => router.push('/kombin-kur')} simge={<Simge ad="arti" boyut={16} kalinlik={1.5} />} />
  );

  return (
    <View style={st.ekran}>
      <FlatList
        ref={liste}
        data={kombinler}
        keyExtractor={(k) => k.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 14 }}
        contentContainerStyle={[st.icerik, { paddingTop: ust + 16 }]}
        ListHeaderComponent={
          <View style={st.ust}>
            <View style={{ gap: 6 }}>
              {secici}
              <Text style={st.baslik}>{t.kombin.baslik}</Text>
            </View>
            {kombinler.length ? kur : null}
          </View>
        }
        ListEmptyComponent={
          <View style={st.bos}>
            <Simge ad="kalp" boyut={44} renk={renk.vurgu} kalinlik={1} />
            <Text style={st.bosBaslik}>{t.kombin.bosBaslik}</Text>
            <Text style={st.bosMetin}>{t.kombin.bosMetin}</Text>
            <View style={{ alignSelf: 'stretch', gap: 12, marginTop: 12 }}>
              <Buton yazi={t.kombin.tarzaGit} onPress={() => router.navigate('/stil')} simge={<Simge ad="stil" boyut={16} renk={renk.zemin} kalinlik={1.6} />} />
              {kur}
            </View>
          </View>
        }
        renderItem={({ item, index }) => {
          const giyilmis = kombinGorseli(item.parcaIdler, ornekler);
          return (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.ad}
              onPress={() => {
                siraKaydet('kombin', kombinler.map((x) => x.id));
                router.push({ pathname: '/kombin/[id]', params: { id: item.id } });
              }}
              style={({ pressed }) => [st.kart, { opacity: pressed ? 0.85 : 1 }]}
            >
              {giyilmis ? <Image source={{ uri: fotoAdresi(giyilmis.gorsel) }} style={[st.gorsel, { aspectRatio: giyilmis.oran ?? 2 / 3 }]} contentFit="cover" /> : <KombinKolaj ogeler={kombinOgeleri(item, parcalar)} parfum={item.parfumId ? parcalar.find((p) => p.id === item.parfumId) : undefined} yukseklik={220} />}
              <View style={{ gap: 3 }}>
                <Text numberOfLines={2} style={st.ad}>{item.ad || t.kombin.varsayilanAd}</Text>
                <Etiket>{t.detay.giyilme(item.giyilmeSayisi)}</Etiket>
              </View>
            </Pressable>
            {index === kombinler.length - 1 && kombinler.length % 2 === 1 ? <View style={{ flex: 1 }} /> : null}
          </>
          );
        }}
      />
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, paddingBottom: 48, gap: 22 },
  ust: { gap: 22, marginBottom: 4 },
  baslik: { fontFamily: yazi.serif, fontSize: 44, lineHeight: 48, color: renk.metin, letterSpacing: -0.4 },
  kart: { flex: 1, gap: 10 },
  gorsel: { width: '100%', borderRadius: kose.kart },
  ad: { fontFamily: yazi.serif, fontSize: 19, lineHeight: 22, color: renk.metin },
  bos: { alignItems: 'center', gap: 12, paddingTop: 40 },
  bosBaslik: { fontFamily: yazi.serifItalik, fontSize: 30, color: renk.metin, textAlign: 'center', marginTop: 8 },
  bosMetin: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 21, color: renk.ikincil, textAlign: 'center' },
});
