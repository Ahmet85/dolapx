// Hareketler: paylaşımlarıma gelen beğeni ve yorumlar, yeniden eskiye.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AkisYuvarlak } from '@/components/AkisYuvarlak';
import { GecisScroll, KaydirmaliGecis } from '@/components/KaydirmaliGecis';
import { YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { akisGorselAdresi, akisIste, gecenSure, hareketGoruldu, uyelikOku, type AkisHareketi } from '@/lib/akis';
import { geriDon } from '@/lib/gezinti';
import { renk, yazi } from '@/theme';

export default function AkisHareketleri() {
  const { t, dil } = useDil();
  const { top, bottom } = useSafeAreaInsets();
  const [liste, setListe] = useState<AkisHareketi[] | null>(null);
  const [hata, setHata] = useState('');

  const yukle = useCallback(
    () =>
      akisIste<{ hareketler: AkisHareketi[] }>('hareketler').then((r) => {
        if (r.hata) return setHata(t.akis.hata[r.hata]);
        setHata('');
        setListe(r.hareketler);
        if (r.hareketler[0]) hareketGoruldu(r.hareketler[0].zaman);
      }),
    [t],
  );
  useEffect(() => { yukle(); }, [yukle]);

  async function ac(h: AkisHareketi) {
    if (h.tur === 'yorum') return router.push({ pathname: '/akis-yorum/[id]', params: { id: h.gonderi, ad: h.ad } });
    const u = await uyelikOku();
    if (u) router.push({ pathname: '/akis-uye/[id]', params: { id: u.uye.id, gonderi: h.gonderi } });
  }

  return (
    <KaydirmaliGecis onKapat={geriDon}>
      <GecisScroll style={st.ekran} contentContainerStyle={[st.icerik, { paddingTop: top + 12, paddingBottom: bottom + 40 }]}>
        <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()}>
          <Simge ad="geri" boyut={18} kalinlik={1.5} />
        </YuvarlakButon>
        <Text style={st.baslik}>{t.akis.hareketler}</Text>
        {hata ? <Pressable accessibilityRole="button" onPress={yukle}><Text style={[st.soluk, { color: renk.vurgu }]}>{`${hata} ${t.akis.yeniden}`}</Text></Pressable> : null}
        {!liste && !hata ? <ActivityIndicator color={renk.vurgu} /> : null}
        {liste && !liste.length ? <Text style={st.soluk}>{t.akis.hareketYok}</Text> : null}
        {liste?.map((h, i) => (
          <Pressable key={i} accessibilityRole="button" accessibilityLabel={`${h.uyeAd} ${h.tur === 'begeni' ? t.akis.begendi : t.akis.yorumYazdi} ${h.metin || h.ad}`} onPress={() => ac(h)} style={({ pressed }) => [st.satir, { opacity: pressed ? 0.7 : 1 }]}>
            <AkisYuvarlak ad={h.uyeAd} boyut={44} />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={3} style={st.metin}>
                <Text style={st.kim}>{h.uyeAd}</Text>
                {h.tur === 'begeni' ? ` ${t.akis.begendi}` : ` ${t.akis.yorumYazdi} ${h.metin}`}
              </Text>
              <Text numberOfLines={1} style={st.soluk}>{`${h.ad} · ${t.akis.once(gecenSure(h.zaman))}`}</Text>
            </View>
            <Image source={{ uri: akisGorselAdresi(h.gonderi) }} style={st.gorsel} contentFit="cover" />
          </Pressable>
        ))}
      </GecisScroll>
    </KaydirmaliGecis>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 20, gap: 18 },
  baslik: { fontFamily: yazi.serif, fontSize: 40, lineHeight: 44, color: renk.metin, letterSpacing: -0.4 },
  satir: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  metin: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 20, color: renk.metin },
  kim: { fontFamily: yazi.govdeYari },
  soluk: { fontFamily: yazi.govde, fontSize: 12, lineHeight: 18, color: renk.ikincil },
  gorsel: { width: 44, height: 55, backgroundColor: renk.yuzey },
});
