// Gardıroptaki altın + tuşu. Kısa dokunuş parça ekler; basılı tutunca çark açılır (Yayın Kumandası'ndaki gibi):
// parmağı bir dilime kaydırıp bırakınca o açılır. Kaydırmadan bırakılırsa çark açık kalır, dilime dokunulur; boşluğa dokunmak kapatır.
import { router, type Href } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Easing, PanResponder, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useDil } from '@/i18n';
import { renk, yazi } from '@/theme';
import { Simge, type SimgeAdi } from './Simge';

const R = 150;
const IC = 46;
const YAZI_R = 100;
const BOSLUK = 14;
const BASILI_MS = 330;

type Secenek = 'ekle' | 'dene' | 'tarz' | 'uzerimde' | 'liste' | 'valiz';
// Üstten başlayıp saat yönünde
const SECENEKLER: { id: Secenek; simge: SimgeAdi; yol: Href; sekme?: boolean }[] = [
  { id: 'ekle', simge: 'kamera', yol: '/parca-ekle' },
  { id: 'liste', simge: 'sepet', yol: '/liste' },
  { id: 'valiz', simge: 'valiz', yol: '/valiz' },
  { id: 'uzerimde', simge: 'kisi', yol: '/uzerimde' },
  { id: 'dene', simge: 'etiket', yol: '/yakisir' },
  { id: 'tarz', simge: 'stil', yol: '/stil', sekme: true },
];
const DILIM = 360 / SECENEKLER.length;

const nokta = (r: number, derece: number) => {
  const a = ((derece - 90) * Math.PI) / 180;
  return { x: R + r * Math.cos(a), y: R + r * Math.sin(a) };
};
const dilimYolu = (i: number) => {
  const [a, b] = [i * DILIM - DILIM / 2 + 0.8, i * DILIM + DILIM / 2 - 0.8];
  const [p, q, r, s] = [nokta(R - 1, a), nokta(R - 1, b), nokta(IC, b), nokta(IC, a)];
  return `M${p.x} ${p.y}A${R - 1} ${R - 1} 0 0 1 ${q.x} ${q.y}L${r.x} ${r.y}A${IC} ${IC} 0 0 0 ${s.x} ${s.y}Z`;
};

/** Çark ortasına göre konumdan dilim; ortada ya da çarkın epey dışında -1. */
function dilimBul(dx: number, dy: number): number {
  const uzak = Math.hypot(dx, dy);
  if (uzak < IC || uzak > R + 30) return -1;
  const derece = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
  return Math.round((((derece % 360) + 360) % 360) / DILIM) % SECENEKLER.length;
}

function kur() {
  const d = {
    acik: false,
    basili: false, // parmak hâlâ + tuşundan beri ekranda
    orta: { x: 0, y: 0 },
    secili: -1,
    goster: (() => {}) as (acik: boolean, secili: number) => void,
  };
  const kapat = () => {
    Object.assign(d, { acik: false, basili: false, secili: -1 });
    d.goster(false, -1);
  };
  const sec = (i: number) => {
    kapat();
    const s = SECENEKLER[i];
    if (s.sekme) router.navigate(s.yol);
    else router.push(s.yol);
  };
  const yonetici = PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_e, g) => d.acik && d.basili && Math.hypot(g.dx, g.dy) > 12,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_e, g) => {
      const i = dilimBul(g.moveX - d.orta.x, g.moveY - d.orta.y);
      if (i !== d.secili) d.goster(true, (d.secili = i));
    },
    onPanResponderRelease: () => {
      if (d.secili >= 0) sec(d.secili);
      else kapat();
    },
    onPanResponderTerminate: kapat,
  });
  return { yonetici, kapat, sec, guncelle: (o: Partial<typeof d>) => Object.assign(d, o) };
}

export function ArtiCark() {
  const { t } = useDil();
  const [m] = useState(kur);
  const [acik, setAcik] = useState(false);
  const [secili, setSecili] = useState(-1);
  const [buyume] = useState(() => new Animated.Value(0));
  const kap = useRef<ComponentRef<typeof View>>(null);

  const { kapat, sec } = m;
  useEffect(() => {
    m.guncelle({
      goster: (a, i) => {
        setAcik(a);
        setSecili(i);
      },
    });
  }, [m]);

  const ac = () => {
    kap.current?.measureInWindow((x, y, w, h) => m.guncelle({ orta: { x: x + w - BOSLUK - R, y: y + h - BOSLUK - R } }));
    m.guncelle({ acik: true, basili: true, secili: -1 });
    setAcik(true);
    buyume.setValue(0.7);
    Animated.timing(buyume, { toValue: 1, duration: 150, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  };

  return (
    <View ref={kap} testID="arti-cark" pointerEvents="box-none" style={[StyleSheet.absoluteFill, st.kap]} {...m.yonetici.panHandlers}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.gardirop.ekle}
        accessibilityHint={t.cark.ipucu}
        delayLongPress={BASILI_MS}
        onLongPress={ac}
        onPress={() => router.push('/parca-ekle')}
        style={({ pressed }) => [st.arti, { opacity: pressed ? 0.85 : 1 }]}
      >
        <Simge ad="arti" renk={renk.zemin} kalinlik={1.6} />
      </Pressable>
      {acik ? (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel={t.cark.kapat} onPress={kapat} style={[StyleSheet.absoluteFill, st.perde]} />
          <Animated.View accessibilityRole="menu" style={[st.cark, { opacity: buyume, transform: [{ scale: buyume }] }]}>
            <Svg width={R * 2} height={R * 2} style={StyleSheet.absoluteFill} pointerEvents="none">
              {SECENEKLER.map((s, i) => (
                <Path key={s.id} d={dilimYolu(i)} fill={i === secili ? renk.vurgu : renk.yuzey} stroke={i === secili ? renk.vurguAcik : renk.cizgiAcik} strokeWidth={1} />
              ))}
              <Circle cx={R} cy={R} r={IC - 4} fill={renk.zemin} stroke={renk.cizgiAcik} strokeWidth={1} />
            </Svg>
            {SECENEKLER.map((s, i) => {
              const p = nokta(YAZI_R, i * DILIM);
              const c = i === secili ? renk.zemin : renk.metin;
              return (
                <Pressable key={s.id} accessibilityRole="menuitem" accessibilityLabel={t.cark[s.id]} onPress={() => sec(i)} style={[st.dilim, { left: p.x - 43, top: p.y - 34 }]}>
                  <Simge ad={s.simge} boyut={22} renk={i === secili ? renk.zemin : renk.vurgu} kalinlik={1.5} />
                  <Text numberOfLines={2} style={[st.yazi, { color: c }]}>{t.cark[s.id]}</Text>
                </Pressable>
              );
            })}
            <Pressable accessibilityRole="button" accessibilityLabel={t.cark.kapat} onPress={kapat} style={st.orta}>
              <Simge ad="kapat" boyut={18} renk={renk.ikincil} />
            </Pressable>
          </Animated.View>
        </>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  kap: { userSelect: 'none' } as ViewStyle,
  arti: {
    position: 'absolute',
    right: 24,
    bottom: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: renk.vurgu,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: renk.vurgu,
    shadowOpacity: 0.25,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 10 },
  },
  perde: { backgroundColor: 'rgba(8,7,6,0.72)' },
  cark: { position: 'absolute', right: BOSLUK, bottom: BOSLUK, width: R * 2, height: R * 2 },
  dilim: { position: 'absolute', width: 86, height: 68, alignItems: 'center', justifyContent: 'center', gap: 5 },
  yazi: { fontFamily: yazi.govdeYari, fontSize: 11.5, lineHeight: 14, textAlign: 'center' },
  orta: { position: 'absolute', left: R - IC, top: R - IC, width: IC * 2, height: IC * 2, alignItems: 'center', justifyContent: 'center' },
});
