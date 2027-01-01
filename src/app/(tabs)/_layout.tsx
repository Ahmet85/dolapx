// Alt menü: Gardırop / Stil / Akış / Kombinler / Alışveriş / Bakım / Profil — taslaktaki altın noktalı lüks çubuk.
// Dar ekranda yana kayar; açık sekme görünür yere gelir.
import { Redirect, Tabs, useGlobalSearchParams } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Simge, type SimgeAdi } from '@/components/Simge';
import { useDil } from '@/i18n';
import { AKIS_ACIK, akisYenilikleri, davetSakla } from '@/lib/akis';
import { profilinListesi } from '@/lib/bakim';
import { useBakim } from '@/lib/bakimDurum';
import { basaDon } from '@/lib/basaDon';
import { useProfil } from '@/lib/profil';
import { sekmeDegisti } from '@/lib/surumYenile';
import { renk, yazi } from '@/theme';

const SIMGELER: Record<string, SimgeAdi> = { index: 'aski', stil: 'stil', akis: 'akis', kombinler: 'kalp', liste: 'sepet', bakim: 'damla', profil: 'kisi' };

const OGE_EN = 72; // telefonda beş buçuk sekme görünür: yarım kalan, çubuğun kaydığını belli eder

// SDK 58: sekme çubuğu `emitter` ve `navigateToTab` alır (eski `navigation` yok).
function AltCubuk({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { t, buyuk } = useDil();
  const alt = useSafeAreaInsets().bottom;
  const { width: en } = useWindowDimensions();
  const listedeki = profilinListesi(useBakim(), useProfil().cinsiyet).length;
  const kaydirma = useRef<ScrollViewInstance>(null);
  const gorunen = state.routes.filter((r) => r.name !== 'akis' || AKIS_ACIK);
  const ogeEn = Math.max(OGE_EN, en / gorunen.length);
  // Görülmemiş paylaşım noktası: açılışta ve sekme değişince bakılır, Akış açılınca söner
  const acik = state.routes[state.index]?.name;
  const [yeni, setYeni] = useState(false);
  useEffect(() => {
    basaDon(acik);
    sekmeDegisti();
  }, [acik]);
  useEffect(() => {
    let iptal = false;
    if (AKIS_ACIK && acik !== 'akis') akisYenilikleri().then((v) => !iptal && setYeni(v.akis));
    return () => {
      iptal = true;
    };
  }, [acik]);
  const acikSira = gorunen.findIndex((r) => r.name === acik);
  useEffect(() => {
    kaydirma.current?.scrollTo({ x: Math.max(0, (acikSira + 0.5) * ogeEn - en / 2), animated: true });
  }, [acikSira, ogeEn, en]);
  const adlar: Record<string, string> = { index: t.sekme.gardirop, stil: t.sekme.stil, akis: t.sekme.akis, kombinler: t.sekme.kombinler, liste: t.sekme.liste, bakim: t.sekme.bakim, profil: t.sekme.profil };

  return (
    <View accessibilityRole="tablist" style={[st.cubuk, { paddingBottom: Math.max(alt, 12) }]}>
      <ScrollView ref={kaydirma} horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      {gorunen.map((r) => {
        const aktif = r.name === acik;
        const c = aktif ? renk.vurgu : renk.soluk;
        return (
          <Pressable
            key={r.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: aktif }}
            accessibilityLabel={r.name === 'liste' && listedeki ? `${adlar[r.name]}: ${listedeki}` : adlar[r.name]}
            onPress={() => {
              const e = emitter.emit({ type: 'tabPress', target: r.key, canPreventDefault: true });
              if (!aktif && !e.defaultPrevented) navigateToTab(r.key);
            }}
            style={[st.oge, { width: ogeEn }]}
          >
            <View>
              <Simge ad={SIMGELER[r.name] ?? 'aski'} renk={c} kalinlik={1.3} />
              {r.name === 'liste' && listedeki ? <View style={st.rozet}><Text style={st.sayi}>{listedeki}</Text></View> : null}
            </View>
            <Text style={[st.yazi, { color: c }]}>{buyuk(adlar[r.name] ?? r.name)}</Text>
            <View style={[st.nokta, { backgroundColor: aktif || (yeni && r.name === 'akis') ? renk.vurgu : 'transparent' }]} />
          </Pressable>
        );
      })}
      </ScrollView>
    </View>
  );
}

export default function SekmeDuzeni() {
  const { hazir, kurulumBitti } = useProfil();
  const { davet } = useGlobalSearchParams<{ davet?: string }>();
  useEffect(() => {
    if (davet) davetSakla(davet);
  }, [davet]);
  if (!hazir) return <View style={{ flex: 1, backgroundColor: renk.zemin }} />;
  if (!kurulumBitti) return <Redirect href="/hosgeldin" />;
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: renk.zemin } }}
      tabBar={(p) => <AltCubuk {...p} />}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="stil" />
      <Tabs.Screen name="akis" />
      <Tabs.Screen name="kombinler" />
      <Tabs.Screen name="liste" />
      <Tabs.Screen name="bakim" />
      <Tabs.Screen name="profil" />
    </Tabs>
  );
}

const st = StyleSheet.create({
  cubuk: {
    backgroundColor: renk.zemin,
    borderTopWidth: 1,
    borderTopColor: renk.cizgi,
  },
  oge: { alignItems: 'center', gap: 5, minHeight: 58, paddingTop: 10 },
  rozet: { position: 'absolute', top: -6, right: -12, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 4, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  sayi: { fontFamily: yazi.govdeKalin, fontSize: 9, color: renk.zemin },
  yazi: { fontFamily: yazi.govdeYari, fontSize: 9, letterSpacing: 0.7 },
  nokta: { width: 4, height: 4, borderRadius: 2 },
});
