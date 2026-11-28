// Alt menü: Gardırop / Stil / Kombinler / Profil — taslaktaki altın noktalı lüks çubuk.
import { Tabs } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Simge, type SimgeAdi } from '@/components/Simge';
import { useDil } from '@/i18n';
import { renk, yazi } from '@/theme';

const SIMGELER: Record<string, SimgeAdi> = { index: 'aski', stil: 'stil', kombinler: 'kalp', profil: 'kisi' };

type Sekme = { key: string; name: string };
type AltCubukProps = {
  state: { index: number; routes: Sekme[] };
  navigation: { emit: (e: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented: boolean }; navigate: (name: string) => void };
};

function AltCubuk({ state, navigation }: AltCubukProps) {
  const { t, buyuk } = useDil();
  const alt = useSafeAreaInsets().bottom;
  const adlar: Record<string, string> = { index: t.sekme.gardirop, stil: t.sekme.stil, kombinler: t.sekme.kombinler, profil: t.sekme.profil };

  return (
    <View accessibilityRole="tablist" style={[st.cubuk, { paddingBottom: Math.max(alt, 12) }]}>
      {state.routes.map((r, i) => {
        const aktif = state.index === i;
        const c = aktif ? renk.vurgu : renk.soluk;
        return (
          <Pressable
            key={r.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: aktif }}
            accessibilityLabel={adlar[r.name]}
            onPress={() => {
              const e = navigation.emit({ type: 'tabPress', target: r.key, canPreventDefault: true });
              if (!aktif && !e.defaultPrevented) navigation.navigate(r.name);
            }}
            style={st.oge}
          >
            <Simge ad={SIMGELER[r.name] ?? 'aski'} renk={c} kalinlik={1.3} />
            <Text style={[st.yazi, { color: c }]}>{buyuk(adlar[r.name] ?? r.name)}</Text>
            <View style={[st.nokta, { backgroundColor: aktif ? renk.vurgu : 'transparent' }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

export default function SekmeDuzeni() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: renk.zemin } }}
      tabBar={(p) => <AltCubuk {...(p as unknown as AltCubukProps)} />}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="stil" />
      <Tabs.Screen name="kombinler" />
      <Tabs.Screen name="profil" />
    </Tabs>
  );
}

const st = StyleSheet.create({
  cubuk: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: renk.zemin,
    borderTopWidth: 1,
    borderTopColor: renk.cizgi,
    paddingTop: 10,
  },
  oge: { alignItems: 'center', gap: 5, minWidth: 76, minHeight: 48 },
  yazi: { fontFamily: yazi.govdeYari, fontSize: 10, letterSpacing: 1.4 },
  nokta: { width: 4, height: 4, borderRadius: 2 },
});
