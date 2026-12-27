// Kombinler: kaydedilen kombinler vitrin gibi dizilir; "Kendi kombinini kur" ile elle kombin.
import { router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KombinKolaj } from '@/components/KombinKolaj';
import { Buton, Etiket } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { siraKaydet } from '@/lib/gezinti';
import { useGardirop } from '@/lib/gardirop';
import { kombinOgeleri, useKombinler } from '@/lib/kombinler';
import { renk, yazi } from '@/theme';

export default function Kombinler() {
  const { t } = useDil();
  const { parcalar } = useGardirop();
  const { kombinler } = useKombinler();
  const ust = useSafeAreaInsets().top;

  const kur = (
    <Buton yazi={t.kombin.kur} tur="ikincil" onPress={() => router.push('/kombin-kur')} simge={<Simge ad="arti" boyut={16} kalinlik={1.5} />} />
  );

  return (
    <View style={st.ekran}>
      <FlatList
        data={kombinler}
        keyExtractor={(k) => k.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 14 }}
        contentContainerStyle={[st.icerik, { paddingTop: ust + 16 }]}
        ListHeaderComponent={
          <View style={st.ust}>
            <View style={{ gap: 6 }}>
              <View style={st.satir}>
                <Simge ad="kalp" boyut={14} renk={renk.vurgu} kalinlik={1.6} />
                <Etiket renk={renk.vurgu}>{t.sekme.kombinler}</Etiket>
              </View>
              <Text style={st.baslik}>{t.kombin.baslik}</Text>
              {kombinler.length ? <Text style={st.sayac}>{t.kombin.sayac(kombinler.length)}</Text> : null}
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
        renderItem={({ item, index }) => (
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
              <KombinKolaj ogeler={kombinOgeleri(item, parcalar)} parfum={item.parfumId ? parcalar.find((p) => p.id === item.parfumId) : undefined} yukseklik={220} />
              <View style={{ gap: 3 }}>
                <Text numberOfLines={2} style={st.ad}>{item.ad || t.kombin.varsayilanAd}</Text>
                <Etiket>{t.detay.giyilme(item.giyilmeSayisi)}</Etiket>
              </View>
            </Pressable>
            {index === kombinler.length - 1 && kombinler.length % 2 === 1 ? <View style={{ flex: 1 }} /> : null}
          </>
        )}
      />
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, paddingBottom: 48, gap: 22 },
  ust: { gap: 22, marginBottom: 4 },
  satir: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  baslik: { fontFamily: yazi.serif, fontSize: 44, lineHeight: 48, color: renk.metin, letterSpacing: -0.4 },
  sayac: { fontFamily: yazi.govde, fontSize: 13, color: renk.ikincil },
  kart: { flex: 1, gap: 10 },
  ad: { fontFamily: yazi.serif, fontSize: 19, lineHeight: 22, color: renk.metin },
  bos: { alignItems: 'center', gap: 12, paddingTop: 40 },
  bosBaslik: { fontFamily: yazi.serifItalik, fontSize: 30, color: renk.metin, textAlign: 'center', marginTop: 8 },
  bosMetin: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 21, color: renk.ikincil, textAlign: 'center' },
});
