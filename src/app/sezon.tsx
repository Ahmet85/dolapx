// Bu sezonun notları: trendlerin kısa özeti ve dayandıkları yazılar (lib/trendler.ts). Şimdiki sezon üstte.
import { useMemo } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GecisScroll, KaydirmaliGecis } from '@/components/KaydirmaliGecis';
import { Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { geriDon } from '@/lib/gezinti';
import { useProfil } from '@/lib/profil';
import { KAYNAKLAR, SEZON_ADI, suankiSezon, TRENDLER, type Sezon } from '@/lib/trendler';
import { renk, yazi } from '@/theme';

export default function SezonNotlari() {
  const { t, dil } = useDil();
  const { cinsiyet } = useProfil();
  const { top, bottom } = useSafeAreaInsets();
  const simdiki = suankiSezon();
  const sezonlar: Sezon[] = simdiki === 'kis' ? ['kis', 'yaz'] : ['yaz', 'kis'];
  const trendler = useMemo(() => TRENDLER.filter((x) => !x.yalnizKadin || cinsiyet !== 'erkek'), [cinsiyet]);

  return (
    <KaydirmaliGecis onKapat={geriDon}>
      <GecisScroll style={st.ekran} contentContainerStyle={[st.icerik, { paddingTop: top + 12, paddingBottom: bottom + 40 }]}>
        <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()}>
          <Simge ad="geri" boyut={18} kalinlik={1.5} />
        </YuvarlakButon>
        <View style={{ gap: 10 }}>
          <Text style={st.baslik}>{t.sezon.baslik}</Text>
          <Text style={st.metin}>{t.sezon.giris}</Text>
        </View>

        {sezonlar.map((s) => (
          <View key={s} style={st.sezon}>
            <View style={{ gap: 4 }}>
              <Etiket renk={renk.vurgu}>{s === simdiki ? t.sezon.simdi : t.sezon.siradaki}</Etiket>
              <Text style={st.sezonAd}>{SEZON_ADI[s][dil]}</Text>
            </View>
            {trendler
              .filter((x) => x.sezon === s)
              .map((x) => (
                <View key={x.id} style={st.trend}>
                  <Text style={st.trendAd}>{x.ad[dil]}</Text>
                  <Text style={st.trendMetin}>{x.metin[dil]}</Text>
                  <View style={{ gap: 2 }}>
                    {x.kaynaklar.map((k) => {
                      const kaynak = KAYNAKLAR[k];
                      return (
                        <Pressable
                          key={k}
                          accessibilityRole="link"
                          accessibilityLabel={`${kaynak.yayin}: ${kaynak.baslik}`}
                          onPress={() => Linking.openURL(kaynak.adres)}
                          style={({ pressed }) => [st.kaynak, { opacity: pressed ? 0.7 : 1 }]}
                        >
                          <Text style={st.kaynakYazi}>{kaynak.yayin} · {kaynak.tarih[dil]}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))}
          </View>
        ))}
        <Text style={st.metin}>{t.sezon.not}</Text>
      </GecisScroll>
    </KaydirmaliGecis>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, gap: 28 },
  baslik: { fontFamily: yazi.serif, fontSize: 44, lineHeight: 48, color: renk.metin, letterSpacing: -0.4 },
  metin: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  sezon: { gap: 18 },
  sezonAd: { fontFamily: yazi.serifItalik, fontSize: 28, lineHeight: 34, color: renk.metin },
  trend: { gap: 6, paddingTop: 16, borderTopWidth: 1, borderTopColor: renk.cizgi },
  trendAd: { fontFamily: yazi.serif, fontSize: 24, lineHeight: 28, color: renk.metin },
  trendMetin: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 21, color: renk.metin },
  kaynak: { minHeight: 32, justifyContent: 'center', alignSelf: 'flex-start' },
  kaynakYazi: { fontFamily: yazi.govdeOrta, fontSize: 12, color: renk.vurgu, textDecorationLine: 'underline' },
});
