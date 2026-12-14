// Detay ekranlarında sağa/sola kaydırarak önceki/sonraki öğeye geçiş. Parmağı takip eder; listenin
// ucunda esner. Dikey kaydırmaya karışmaz: yalnız belirgin yatay hareketi üstlenir.
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, PanResponder, Platform, StyleSheet, Text, View, useWindowDimensions, type ViewStyle } from 'react-native';
import { renk, yazi } from '@/theme';

interface Ozellikler {
  liste: string[];
  id: string;
  onGit: (id: string) => void;
  children: ReactNode;
  /** Sayaç ("3 / 12") için üstten boşluk; verilmezse sayaç gösterilmez. */
  sayacUst?: number;
}

function kur() {
  const x = new Animated.Value(0);
  const d = { liste: [] as string[], id: '', gen: 375, onGit: (_: string) => {}, mesgulBitis: 0 };
  const komsu = (yon: 1 | -1) => {
    const i = d.liste.indexOf(d.id);
    return i < 0 ? undefined : d.liste[i + yon];
  };
  const yonetici = PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_e, g) =>
      Date.now() > d.mesgulBitis && d.liste.length > 1 && Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.8,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_e, g) => {
      const hedef = komsu(g.dx < 0 ? 1 : -1);
      x.setValue(hedef ? g.dx : g.dx * 0.25); // uçta esneme
    },
    onPanResponderRelease: (_e, g) => {
      const yon: 1 | -1 = g.dx < 0 ? 1 : -1;
      const hedef = komsu(yon);
      const yeterli = Math.abs(g.dx) > d.gen * 0.22 || Math.abs(g.vx) > 0.45;
      if (!hedef || !yeterli) {
        Animated.timing(x, { toValue: 0, duration: 200, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
        return;
      }
      // Geçiş animasyonu sürerken yeni kaydırma alınmaz (bitiş geri çağrısına güvenmeden süreyle)
      d.mesgulBitis = Date.now() + 470;
      Animated.timing(x, { toValue: -yon * d.gen, duration: 170, easing: Easing.in(Easing.quad), useNativeDriver: false }).start(() => {
        d.onGit(hedef);
        x.setValue(yon * d.gen * 0.6);
        Animated.timing(x, { toValue: 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
      });
    },
    onPanResponderTerminate: () => {
      Animated.timing(x, { toValue: 0, duration: 200, useNativeDriver: false }).start();
    },
  });
  const guncelle = (liste: string[], id: string, onGit: (id: string) => void, gen: number) => Object.assign(d, { liste, id, onGit, gen });
  return { x, yonetici, guncelle };
}

export function KaydirmaliGecis({ liste, id, onGit, children, sayacUst }: Ozellikler) {
  const [{ x, yonetici, guncelle }] = useState(kur);
  const { width } = useWindowDimensions();
  const sira = liste.indexOf(id);
  // Dokunma yöneticisi her zaman güncel listeyi ve konumu görsün
  useEffect(() => {
    guncelle(liste, id, onGit, width);
  });

  return (
    <View
      style={[st.alan, Platform.OS === 'web' ? ({ touchAction: 'pan-y' } as ViewStyle) : null]}
      {...yonetici.panHandlers}
    >
      <Animated.View style={[st.alan, { transform: [{ translateX: x }], opacity: x.interpolate({ inputRange: [-width, 0, width], outputRange: [0.4, 1, 0.4] }) }]}>
        {children}
      </Animated.View>
      {sayacUst !== undefined && liste.length > 1 && sira >= 0 ? (
        <View style={[st.sayac, { top: sayacUst }]} pointerEvents="none">
          <Text style={st.sayacYazi}>{`${sira + 1} / ${liste.length}`}</Text>
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  alan: { flex: 1 },
  sayac: {
    position: 'absolute',
    alignSelf: 'center',
    paddingHorizontal: 12,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    backgroundColor: 'rgba(15,14,13,0.6)',
    borderWidth: 1,
    borderColor: renk.cizgiAcik,
  },
  sayacYazi: { fontFamily: yazi.govdeOrta, fontSize: 11, letterSpacing: 1.2, color: renk.ikincil },
});
