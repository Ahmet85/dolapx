// Lüks temanın ortak parçaları: spot ışıklı vitrin, etiket, butonlar, puan noktaları, seçim çipi.
import { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useDil } from '@/i18n';
import { etiketStili, kose, renk, ustuZemin, yazi } from '@/theme';

// Ürünün arkasındaki yumuşak spot ışığı.
export function Spot({ merkez = renk.spotMerkez, kenar = renk.spotKenar, cy = '42%' }: { merkez?: string; kenar?: string; cy?: string }) {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
      <Defs>
        <RadialGradient id="spot" cx="50%" cy={cy} rx="72%" ry="72%" fx="50%" fy={cy}>
          <Stop offset="0" stopColor={merkez} />
          <Stop offset="1" stopColor={kenar} />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#spot)" />
    </Svg>
  );
}

// Büyük harfli, geniş aralıklı küçük etiket. Metin dile göre büyütülür (i → İ).
export function Etiket({ children, renk: r, style, boyut, satir = 1 }: { children: string; renk?: string; style?: StyleProp<TextStyle>; boyut?: number; satir?: number }) {
  const { buyuk } = useDil();
  return (
    <Text numberOfLines={satir} style={[etiketStili, r ? { color: r } : null, boyut ? { fontSize: boyut, letterSpacing: boyut * 0.16 } : null, style]}>
      {buyuk(children)}
    </Text>
  );
}

export function Buton({ yazi: y, onPress, tur = 'ana', style, devreDisi, simge }: {
  yazi: string;
  onPress: () => void;
  tur?: 'ana' | 'ikincil';
  style?: StyleProp<ViewStyle>;
  devreDisi?: boolean;
  simge?: ReactNode;
}) {
  const { buyuk } = useDil();
  const ana = tur === 'ana';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={y}
      accessibilityState={{ disabled: devreDisi }}
      disabled={devreDisi}
      onPress={onPress}
      style={({ pressed }) => [
        s.buton,
        ana ? s.butonAna : s.butonIkincil,
        { opacity: devreDisi ? 0.45 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      {simge}
      <Text style={[s.butonYazi, { color: ana ? renk.zemin : renk.metin }]}>{buyuk(y)}</Text>
    </Pressable>
  );
}

export function YuvarlakButon({ children, onPress, etiket, style }: { children: ReactNode; onPress: () => void; etiket: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiket}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [s.yuvarlak, { opacity: pressed ? 0.7 : 1 }, style]}
    >
      {children}
    </Pressable>
  );
}

// 1–5 arası puan; onChange verilirse noktalara dokunarak değiştirilir.
export function PuanNoktalari({ deger, onChange, etiket }: { deger: number; onChange?: (n: 1 | 2 | 3 | 4 | 5) => void; etiket: string }) {
  return (
    <View accessibilityRole={onChange ? 'adjustable' : 'image'} accessibilityLabel={etiket} style={s.noktalar}>
      {([1, 2, 3, 4, 5] as const).map((n) => {
        const dolu = n <= deger;
        const nokta = <View style={[s.nokta, dolu ? s.noktaDolu : s.noktaBos]} />;
        if (!onChange) return <View key={n}>{nokta}</View>;
        return (
          <Pressable key={n} onPress={() => onChange(n)} hitSlop={{ top: 14, bottom: 14, left: 4, right: 4 }} style={s.noktaDokun}>
            {nokta}
          </Pressable>
        );
      })}
    </View>
  );
}

/** `ustte`: fotoğrafın üstünde duran çip; zemini koyu, seçili olanı dolu altın. */
export function Cip({ yazi: y, secili, onPress, renkNoktasi, ustte }: { yazi: string; secili: boolean; onPress: () => void; renkNoktasi?: string; ustte?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: secili }}
      onPress={onPress}
      style={({ pressed }) => [s.cip, secili ? s.cipSecili : null, ustte ? (secili ? s.cipUstteSecili : s.cipUstte) : null, { opacity: pressed ? 0.75 : 1 }]}
    >
      {renkNoktasi ? <View style={[s.renkNokta, { backgroundColor: renkNoktasi }]} /> : null}
      <Text style={[s.cipYazi, secili ? { color: ustte ? renk.zemin : renk.vurgu } : null]}>{y}</Text>
    </Pressable>
  );
}

export const s = StyleSheet.create({
  buton: {
    height: 54,
    borderRadius: kose.buton,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
  },
  butonAna: { backgroundColor: renk.vurgu },
  butonIkincil: { borderWidth: 1, borderColor: renk.cizgiAcik },
  butonYazi: { fontFamily: yazi.govdeKalin, fontSize: 11, letterSpacing: 2 },
  yuvarlak: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: renk.cizgi,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noktalar: { flexDirection: 'row', alignItems: 'center' },
  noktaDokun: { paddingHorizontal: 4, paddingVertical: 6 },
  nokta: { width: 8, height: 8, borderRadius: 4, marginHorizontal: 3 },
  noktaDolu: { backgroundColor: renk.vurgu },
  noktaBos: { borderWidth: 1, borderColor: renk.bosNokta },
  cip: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: kose.buton,
    borderWidth: 1,
    borderColor: renk.cizgi,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cipSecili: { borderColor: renk.vurgu, backgroundColor: 'rgba(201,169,110,0.08)' },
  cipUstte: { backgroundColor: ustuZemin, paddingHorizontal: 11, borderColor: renk.soluk },
  cipUstteSecili: { backgroundColor: renk.vurgu, paddingHorizontal: 11, borderColor: renk.vurgu },
  cipYazi: { fontFamily: yazi.govdeOrta, fontSize: 13, color: renk.metin },
  renkNokta: { width: 12, height: 12, borderRadius: 6, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.25)' },
});
