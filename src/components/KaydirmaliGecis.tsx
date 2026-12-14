// Detay ekranlarında iki hareket:
// - sağa/sola kaydırma: önceki/sonraki öğe (liste verildiyse). Parmağı takip eder; listenin ucunda esner.
// - sayfa en üstteyken aşağı çekme: ekran küçülerek iner ve kapanır (onKapat verildiyse).
// Ekranın kaydırılan alanı ScrollView yerine GecisScroll olmalı (en üstte mi, bunu o bildirir).
import { createContext, useContext, useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ViewStyle,
} from 'react-native';
import { renk, yazi } from '@/theme';

interface Ozellikler {
  liste?: string[];
  id?: string;
  onGit?: (id: string) => void;
  /** Verilirse sayfa en üstteyken aşağı çekince çağrılır (genellikle geriDon). */
  onKapat?: () => void;
  children: ReactNode;
  /** Sayaç ("3 / 12") için üstten boşluk; verilmezse sayaç gösterilmez. */
  sayacUst?: number;
}

const UstBildir = createContext<((y: number) => void) | null>(null);

/** KaydirmaliGecis içindeki ScrollView: kaydırma konumunu bildirir; web'de üstte lastik esnemesini kapatır. */
export function GecisScroll({ onScroll, style, ...ozellik }: ComponentProps<typeof ScrollView>) {
  const bildir = useContext(UstBildir);
  return (
    <ScrollView
      {...ozellik}
      style={[style, Platform.OS === 'web' ? ({ overscrollBehaviorY: 'none' } as ViewStyle) : null]}
      scrollEventThrottle={16}
      onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
        bildir?.(e.nativeEvent.contentOffset.y);
        onScroll?.(e);
      }}
    />
  );
}

function kur() {
  const x = new Animated.Value(0);
  const y = new Animated.Value(0);
  const d = {
    liste: [] as string[],
    id: '',
    gen: 375,
    yuk: 800,
    onGit: undefined as ((id: string) => void) | undefined,
    kapat: undefined as (() => void) | undefined,
    ust: true,
    mod: '' as '' | 'yatay' | 'dikey',
    mesgulBitis: 0,
  };
  const komsu = (yon: 1 | -1) => {
    const i = d.liste.indexOf(d.id);
    return i < 0 ? undefined : d.liste[i + yon];
  };
  const geriAl = (v: Animated.Value) => Animated.timing(v, { toValue: 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  const yonetici = PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_e, g) => {
      if (Date.now() < d.mesgulBitis) return false;
      if (d.onGit && d.liste.length > 1 && Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.8) {
        d.mod = 'yatay';
        return true;
      }
      if (d.kapat && d.ust && g.dy > 12 && g.dy > Math.abs(g.dx) * 1.5) {
        d.mod = 'dikey';
        return true;
      }
      return false;
    },
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_e, g) => {
      if (d.mod === 'dikey') {
        y.setValue(Math.max(0, g.dy));
        return;
      }
      const hedef = komsu(g.dx < 0 ? 1 : -1);
      x.setValue(hedef ? g.dx : g.dx * 0.25); // uçta esneme
    },
    onPanResponderRelease: (_e, g) => {
      if (d.mod === 'dikey') {
        if ((g.dy > d.yuk * 0.18 || g.vy > 0.6) && d.kapat) {
          d.mesgulBitis = Date.now() + 600;
          // Aşağı süzülüp kapanır
          Animated.timing(y, { toValue: d.yuk, duration: 200, easing: Easing.in(Easing.quad), useNativeDriver: false }).start(() => d.kapat?.());
        } else geriAl(y);
        return;
      }
      const yon: 1 | -1 = g.dx < 0 ? 1 : -1;
      const hedef = komsu(yon);
      const yeterli = Math.abs(g.dx) > d.gen * 0.22 || Math.abs(g.vx) > 0.45;
      if (!hedef || !yeterli || !d.onGit) {
        geriAl(x);
        return;
      }
      // Geçiş animasyonu sürerken yeni kaydırma alınmaz (bitiş geri çağrısına güvenmeden süreyle)
      d.mesgulBitis = Date.now() + 470;
      Animated.timing(x, { toValue: -yon * d.gen, duration: 170, easing: Easing.in(Easing.quad), useNativeDriver: false }).start(() => {
        d.onGit?.(hedef);
        x.setValue(yon * d.gen * 0.6);
        Animated.timing(x, { toValue: 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
      });
    },
    onPanResponderTerminate: () => {
      geriAl(x);
      geriAl(y);
    },
  });
  const guncelle = (o: Partial<typeof d>) => Object.assign(d, o);
  const ustBildir = (konum: number) => {
    d.ust = konum <= 2;
  };
  return { x, y, yonetici, guncelle, ustBildir };
}

export function KaydirmaliGecis({ liste = [], id = '', onGit, onKapat, children, sayacUst }: Ozellikler) {
  const [{ x, y, yonetici, guncelle, ustBildir }] = useState(kur);
  const { width, height } = useWindowDimensions();
  const sira = liste.indexOf(id);
  // Dokunma yöneticisi her zaman güncel listeyi ve konumu görsün
  useEffect(() => {
    guncelle({ liste, id, onGit, kapat: onKapat, gen: width, yuk: height });
  });
  // Yeni öğeye geçince sayfa en üstten başlar
  useEffect(() => {
    ustBildir(0);
  }, [id, ustBildir]);

  const kapanis = {
    transform: [{ translateY: y }, { scale: y.interpolate({ inputRange: [0, height], outputRange: [1, 0.86], extrapolate: 'clamp' }) }],
    opacity: y.interpolate({ inputRange: [0, height * 0.8], outputRange: [1, 0.4], extrapolate: 'clamp' }),
    borderRadius: y.interpolate({ inputRange: [0, 120], outputRange: [0, 24], extrapolate: 'clamp' }),
  };

  return (
    <UstBildir.Provider value={ustBildir}>
      <View style={[st.alan, Platform.OS === 'web' ? ({ touchAction: 'pan-y' } as ViewStyle) : null]} {...yonetici.panHandlers}>
        <Animated.View style={[st.alan, st.kapanis, kapanis]}>
          <Animated.View style={[st.alan, { transform: [{ translateX: x }], opacity: x.interpolate({ inputRange: [-width, 0, width], outputRange: [0.4, 1, 0.4] }) }]}>
            {children}
          </Animated.View>
          {sayacUst !== undefined && liste.length > 1 && sira >= 0 ? (
            <View style={[st.sayac, { top: sayacUst }]} pointerEvents="none">
              <Text style={st.sayacYazi}>{`${sira + 1} / ${liste.length}`}</Text>
            </View>
          ) : null}
        </Animated.View>
      </View>
    </UstBildir.Provider>
  );
}

const st = StyleSheet.create({
  alan: { flex: 1 },
  kapanis: { overflow: 'hidden', backgroundColor: renk.zemin },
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
