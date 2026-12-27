// İki parmakla büyütülen, büyükken tek parmakla kaydırılan, çift dokununca dokunulan yeri yakınlaşan görsel.
// Büyütülmemişken sağa/sola kaydırmak bir sonraki/önceki görsele geçer (onKaydir), aşağı çekmek kapatır (onKapat),
// tek dokunuş onDokun'u çağırır (çift dokunuş gelmeyeceği anlaşılınca): sol üçte bir -1, orta ve sağ +1.
// Ek kütüphane yok: React Native'in PanResponder'ı (web'de de dokunmatik çalışır).
import { Image } from 'expo-image';
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Dimensions, Easing, PanResponder, Platform, StyleSheet, View, type GestureResponderEvent, type ViewStyle } from 'react-native';

const EN_COK = 4;
const CIFT_DOKUNUS = 2.5;
const CIFT_ARALIK = 300; // ms: ikinci dokunuş bu sürede gelmezse tek dokunuş sayılır

type Nokta = { pageX: number; pageY: number };
const mesafe = (t: readonly Nokta[]) => Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
/** İki parmağın ortası, görselin ortasına göre (alan pencerede ortalıdır, tam boydur) */
const orta = (t: readonly Nokta[], y0: number) => ({ x: (t[0].pageX + t[1].pageX) / 2 - Dimensions.get('window').width / 2, y: (t[0].pageY + t[1].pageY) / 2 - y0 / 2 });
const sinirla = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** Bir görselin yakınlaştırma durumu ve dokunma yöneticisi (bileşen başına bir kez kurulur). */
function kur() {
  const olcek = new Animated.Value(1);
  const kx = new Animated.Value(0);
  const ky = new Animated.Value(0);
  const cy = new Animated.Value(0); // aşağı çekip kapatma
  const d = { kaydir: undefined as ((yon: 1 | -1) => boolean) | undefined, kapat: undefined as (() => void) | undefined, dokun: undefined as ((yon: 1 | -1) => void) | undefined, buyukDegisti: undefined as ((buyuk: boolean) => void) | undefined, buyuk: false, bekleyen: undefined as ReturnType<typeof setTimeout> | undefined, cokParmak: false, mod: '' as '' | 'yatay' | 'dikey', s: 1, x: 0, y: 0, basS: 1, basX: 0, basY: 0, basMesafe: 0, ox: 0, oy: 0, gx0: 0, gy0: 0, parmak: 0, son: 0, g: 0, y0: 0 };
  const boyut = (g: number, y: number) => {
    d.g = g;
    d.y0 = y;
  };
  const donusum = [{ translateX: kx }, { translateY: ky }, { scale: olcek }];
  const yonetici = (() => {
    const uygula = (animasyonlu = false) => {
      // Büyütülmüş görsel kenarlarından fazla kaymasın.
      const sinirX = ((d.s - 1) * d.g) / 2;
      const sinirY = ((d.s - 1) * d.y0) / 2;
      d.x = sinirla(d.x, -sinirX, sinirX);
      d.y = sinirla(d.y, -sinirY, sinirY);
      const buyuk = d.s > 1.05;
      if (buyuk !== d.buyuk) {
        d.buyuk = buyuk;
        d.buyukDegisti?.(buyuk);
      }
      if (animasyonlu) {
        Animated.parallel([
          Animated.timing(olcek, { toValue: d.s, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
          Animated.timing(kx, { toValue: d.x, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
          Animated.timing(ky, { toValue: d.y, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
        ]).start();
      } else {
        olcek.setValue(d.s);
        kx.setValue(d.x);
        ky.setValue(d.y);
      }
    };
    // Parmak sayısı değişince hareketin başlangıcı yeniden alınır (sıçrama olmasın).
    const tabanAl = (e: GestureResponderEvent, gx: number, gy: number) => {
      const t = e.nativeEvent.touches;
      d.parmak = t.length;
      d.basS = d.s;
      d.basX = d.x;
      d.basY = d.y;
      d.gx0 = gx;
      d.gy0 = gy;
      d.basMesafe = t.length >= 2 ? mesafe(t) : 0;
      if (t.length >= 2) ({ x: d.ox, y: d.oy } = orta(t, d.y0));
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        clearTimeout(d.bekleyen);
        d.cokParmak = false;
        d.mod = '';
        tabanAl(e, 0, 0);
      },
      onPanResponderMove: (e, g) => {
        const t = e.nativeEvent.touches;
        if (t.length >= 2 && !d.cokParmak) {
          // Tek parmakla başlamış çekme/geçiş varsa bırak; yoksa görsel yarı çekili ve soluk kalıyordu
          d.cokParmak = true;
          d.mod = '';
          cy.setValue(0);
        }
        if (t.length !== d.parmak) tabanAl(e, g.dx, g.dy);
        if (t.length >= 2 && d.basMesafe > 0) {
          d.s = sinirla((d.basS * mesafe(t)) / d.basMesafe, 1, EN_COK);
          // Parmakların arasındaki nokta yerinde kalsın
          const o = orta(t, d.y0);
          d.x = o.x - ((d.ox - d.basX) * d.s) / d.basS;
          d.y = o.y - ((d.oy - d.basY) * d.s) / d.basS;
        } else if (d.s > 1) {
          d.x = d.basX + g.dx - d.gx0;
          d.y = d.basY + g.dy - d.gy0;
        } else if (d.parmak === 1 && !d.cokParmak && (d.kaydir || d.kapat)) {
          // Normal boyutta tek parmak: yön ilk belirgin harekette seçilir (yatay: geçiş, aşağı: kapatma)
          if (!d.mod && Math.hypot(g.dx, g.dy) > 10) d.mod = Math.abs(g.dx) > Math.abs(g.dy) ? 'yatay' : 'dikey';
          if (d.mod === 'yatay' && d.kaydir) {
            kx.setValue(g.dx * 0.8);
            return;
          }
          if (d.mod === 'dikey' && d.kapat) {
            cy.setValue(Math.max(0, g.dy));
            return;
          }
        }
        uygula();
      },
      onPanResponderRelease: (_e, g) => {
        if (d.s <= 1.05 && d.mod === 'dikey' && d.kapat) {
          d.mod = '';
          d.parmak = 0;
          if (g.dy > d.y0 * 0.16 || g.vy > 0.6) {
            d.kapat();
            return;
          }
          Animated.timing(cy, { toValue: 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
          return;
        }
        if (d.s <= 1.05 && d.kaydir && d.parmak <= 1 && d.mod === 'yatay') {
          const yon: 1 | -1 = g.dx < 0 ? 1 : -1;
          if ((Math.abs(g.dx) > d.g * 0.2 || Math.abs(g.vx) > 0.45) && d.kaydir(yon)) {
            d.parmak = 0;
            return; // yeni görsel kendi bileşeniyle gelir
          }
        }
        d.mod = '';
        const dokunus = Math.abs(g.dx) < 8 && Math.abs(g.dy) < 8 && d.parmak <= 1 && !d.cokParmak;
        if (dokunus) {
          const simdi = Date.now();
          // Alan pencerede ortalıdır (geniş ekranda iki yanda boşluk kalabilir)
          const x = g.x0 - (Dimensions.get('window').width - d.g) / 2;
          if (simdi - d.son < CIFT_ARALIK) {
            d.s = d.s > 1.05 ? 1 : CIFT_DOKUNUS;
            // Dokunulan nokta yerinde kalsın, çevresi büyüsün (küçülürken uygula() sıfıra çeker)
            d.x = -(x - d.g / 2) * (d.s - 1);
            d.y = -(g.y0 - d.y0 / 2) * (d.s - 1);
            d.son = 0;
            uygula(true);
            return;
          }
          d.son = simdi;
          const yon = x < d.g / 3 ? -1 : 1;
          if (d.s <= 1.05 && d.dokun) d.bekleyen = setTimeout(() => d.dokun?.(yon), CIFT_ARALIK);
        }
        if (d.s < 1.05) {
          d.s = 1;
          d.x = 0;
          d.y = 0;
          uygula(true);
        }
        d.parmak = 0;
      },
      // Sistem hareketi araya girerse (bildirim, ana ekran çubuğu) yarım kalmasın
      onPanResponderTerminate: () => {
        clearTimeout(d.bekleyen);
        d.mod = '';
        d.parmak = 0;
        cy.setValue(0);
        if (d.s <= 1.05) d.s = 1;
        uygula(true);
      },
    });
  })();
  const ayarla = (kaydir?: (yon: 1 | -1) => boolean, kapat?: () => void, dokun?: (yon: 1 | -1) => void, buyukDegisti?: (buyuk: boolean) => void) => {
    d.buyukDegisti = buyukDegisti;
    d.kaydir = kaydir;
    d.kapat = kapat;
    d.dokun = dokun;
  };
  const birak = () => clearTimeout(d.bekleyen);
  const kapanis = {
    transform: [{ translateY: cy }, { scale: cy.interpolate({ inputRange: [0, 600], outputRange: [1, 0.82], extrapolate: 'clamp' }) }],
    opacity: cy.interpolate({ inputRange: [0, 500], outputRange: [1, 0.35], extrapolate: 'clamp' }),
  };
  return { yonetici, donusum, boyut, ayarla, birak, kapanis };
}

interface Ozellikler {
  uri?: string;
  children?: ReactNode; // görsel yerine çizilen içerik (ör. açıklama kartı)
  onKaydir?: (yon: 1 | -1) => boolean;
  onKapat?: () => void;
  onDokun?: (yon: 1 | -1) => void;
  onBuyuk?: (buyuk: boolean) => void; // büyütme başladı / bitti
}

export function YakinlasanGorsel({ uri, children, onKaydir, onKapat, onDokun, onBuyuk }: Ozellikler) {
  const [{ yonetici, donusum, boyut, ayarla, birak, kapanis }] = useState(kur);
  useEffect(() => {
    ayarla(onKaydir, onKapat, onDokun, onBuyuk);
  });
  useEffect(() => birak, [birak]);

  return (
    <View
      style={[st.alan, Platform.OS === 'web' ? ({ touchAction: 'none' } as ViewStyle) : null]}
      onLayout={(e) => boyut(e.nativeEvent.layout.width, e.nativeEvent.layout.height)}
      {...yonetici.panHandlers}
    >
      <Animated.View style={[StyleSheet.absoluteFill, kapanis]}>
        <Animated.View style={[StyleSheet.absoluteFill, { transform: donusum }]}>
          {children ?? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="contain" />}
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  alan: { flex: 1, overflow: 'hidden' },
});
