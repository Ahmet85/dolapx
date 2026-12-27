// Bu sezonun notları (Kıyafet / Parfüm): trendlerin kısa özeti ve dayandıkları yazılar (lib/trendler.ts). Şimdiki sezon üstte.
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, type ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GecisScroll, KaydirmaliGecis } from '@/components/KaydirmaliGecis';
import { Cip, Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { useGardirop } from '@/lib/gardirop';
import { geriDon } from '@/lib/gezinti';
import { PARFUM_KAYNAKLARI, PARFUM_TRENDLERI, yakinParfumler, type ParfumDonemi } from '@/lib/parfumTrend';
import { useProfil } from '@/lib/profil';
import { gosterilecekKaynaklar, SEZON_ADI, suankiSezon, trendKaynaklari, TRENDLER, trendUygunMu, type Kaynak, type Kime, type Sezon } from '@/lib/trendler';
import { renk, yazi } from '@/theme';

export default function SezonNotlari() {
  const { t, dil } = useDil();
  const { cinsiyet } = useProfil();
  const { top, bottom } = useSafeAreaInsets();
  const { parcalar } = useGardirop();
  const secim = useLocalSearchParams<{ bolum?: string; kime?: string }>();
  const bolum = secim.bolum === 'parfum' ? 'parfum' : 'kiyafet';
  // Profildeki seçimle açılır; hediye bakan öbür tarafa da geçebilir
  const kime: Kime | null = secim.kime === 'erkek' || secim.kime === 'kadin' ? secim.kime : cinsiyet;
  const simdiki = suankiSezon();
  const sezonlar: Sezon[] = simdiki === 'kis' ? ['kis', 'yaz'] : ['yaz', 'kis'];
  const donemler: ParfumDonemi[] = [sezonlar[0], 'yil', sezonlar[1]];
  const trendler = useMemo(() => TRENDLER.filter((x) => trendUygunMu(x, kime)), [kime]);

  return (
    <KaydirmaliGecis onKapat={geriDon}>
      <GecisScroll style={st.ekran} contentContainerStyle={[st.icerik, { paddingTop: top + 12, paddingBottom: bottom + 40 }]}>
        <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()}>
          <Simge ad="geri" boyut={18} kalinlik={1.5} />
        </YuvarlakButon>
        <View style={{ gap: 10 }}>
          <Text style={st.baslik}>{t.sezon.baslik}</Text>
          <View style={st.secici}>
            <Cip yazi={t.sezon.kiyafet} secili={bolum === 'kiyafet'} onPress={() => router.setParams({ bolum: 'kiyafet' })} />
            <Cip yazi={t.sezon.parfum} secili={bolum === 'parfum'} onPress={() => router.setParams({ bolum: 'parfum' })} />
          </View>
          {bolum === 'kiyafet' ? (
            <View style={st.secici}>
              <Cip yazi={t.profil.kadin} secili={kime === 'kadin'} onPress={() => router.setParams({ kime: 'kadin' })} />
              <Cip yazi={t.profil.erkek} secili={kime === 'erkek'} onPress={() => router.setParams({ kime: 'erkek' })} />
            </View>
          ) : null}
          <Text style={st.metin}>{bolum === 'parfum' ? t.sezon.parfumGiris : t.sezon.giris}</Text>
        </View>

        {bolum === 'parfum'
          ? donemler.map((d) => (
              <Donem key={d} ust={d === 'yil' ? undefined : d === simdiki ? t.sezon.simdi : t.sezon.siradaki} ad={d === 'yil' ? t.sezon.yil : SEZON_ADI[d][dil]}>
                {PARFUM_TRENDLERI.filter((x) => x.donem === d).map((x) => {
                  const yakin = yakinParfumler(x, parcalar);
                  return (
                    <TrendYazisi key={x.id} ad={x.ad[dil]} metin={x.metin[dil]} kaynaklar={gosterilecekKaynaklar(x.kaynaklar.map((k) => PARFUM_KAYNAKLARI[k]), null, dil)}>
                      {yakin.length ? (
                        <View style={st.sende}>
                          <Etiket boyut={9} renk={renk.vurgu}>{t.sezon.sendeVar}</Etiket>
                          {yakin.map(({ parca, notalar }) => (
                            <Pressable
                              key={parca.id}
                              accessibilityRole="link"
                              onPress={() => router.push({ pathname: '/parca/[id]', params: { id: parca.id } })}
                              style={({ pressed }) => [st.sendeSatir, { opacity: pressed ? 0.7 : 1 }]}
                            >
                              <Text style={st.trendMetin}>{parca.ad} ›</Text>
                              <Text style={st.metin}>{notalar[dil]}</Text>
                            </Pressable>
                          ))}
                        </View>
                      ) : null}
                    </TrendYazisi>
                  );
                })}
              </Donem>
            ))
          : sezonlar.map((s) => (
              <Donem key={s} ust={s === simdiki ? t.sezon.simdi : t.sezon.siradaki} ad={SEZON_ADI[s][dil]}>
                {trendler.filter((x) => x.sezon === s).map((x) => (
                  <TrendYazisi key={x.id} ad={x.ad[dil]} metin={x.metin[dil]} kaynaklar={trendKaynaklari(x, kime, dil)} />
                ))}
              </Donem>
            ))}
        <Text style={st.metin}>{t.sezon.not} {t.sezon.guncel}</Text>
      </GecisScroll>
    </KaydirmaliGecis>
  );
}

function Donem({ ust, ad, children }: { ust?: string; ad: string; children: ReactNode }) {
  return (
    <View style={st.sezon}>
      <View style={{ gap: 4 }}>
        {ust ? <Etiket renk={renk.vurgu}>{ust}</Etiket> : null}
        <Text style={st.sezonAd}>{ad}</Text>
      </View>
      {children}
    </View>
  );
}

function TrendYazisi({ ad, metin, kaynaklar, children }: { ad: string; metin: string; kaynaklar: Kaynak[]; children?: ReactNode }) {
  const { t, dil } = useDil();
  return (
    <View style={st.trend}>
      <Text style={st.trendAd}>{ad}</Text>
      <Text style={st.trendMetin}>{metin}</Text>
      {children}
      <View style={{ gap: 2 }}>
        {kaynaklar.map((k) => (
          <Pressable
            key={k.adres}
            accessibilityRole="link"
            accessibilityLabel={`${k.yayin}: ${k.baslik}`}
            onPress={() => Linking.openURL(k.adres)}
            style={({ pressed }) => [st.kaynak, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={st.kaynakYazi}>{k.yayin} · {k.tarih[dil]}{k.dil === 'tr' ? '' : t.sezon.ingilizce}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, gap: 28 },
  baslik: { fontFamily: yazi.serif, fontSize: 44, lineHeight: 48, color: renk.metin, letterSpacing: -0.4 },
  metin: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  secici: { flexDirection: 'row', gap: 10, marginVertical: 4 },
  sende: { gap: 4, marginTop: 4, paddingLeft: 12, borderLeftWidth: 1, borderLeftColor: renk.vurgu },
  sendeSatir: { minHeight: 44, justifyContent: 'center' },
  sezon: { gap: 18 },
  sezonAd: { fontFamily: yazi.serifItalik, fontSize: 28, lineHeight: 34, color: renk.metin },
  trend: { gap: 6, paddingTop: 16, borderTopWidth: 1, borderTopColor: renk.cizgi },
  trendAd: { fontFamily: yazi.serif, fontSize: 24, lineHeight: 28, color: renk.metin },
  trendMetin: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 21, color: renk.metin },
  kaynak: { minHeight: 32, justifyContent: 'center', alignSelf: 'flex-start' },
  kaynakYazi: { fontFamily: yazi.govdeOrta, fontSize: 12, color: renk.vurgu, textDecorationLine: 'underline' },
});
