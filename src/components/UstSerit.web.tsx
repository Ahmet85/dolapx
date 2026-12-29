import { useMemo, type ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import { renk } from '@/theme';

/**
 * iOS 26'dan beri iPhone, Ana Ekran'dan açılan uygulamanın üstüne durum çubuğunu ~40 px aşan
 * bulanık bir şerit çiziyor; sayfa bunu kapatamıyor. Yazılar şeridin altından başlasın diye
 * üst boşluk büyütülür. iPhone durum çubuğu ayarını simgeyi eklerken kaydeder, sonra değiştirmez:
 * - Eski simge (black-translucent ile eklenmiş): sayfa saatin altından başlar. iOS üst boşluğu 0 verirse kendimiz
 *   koyarız, düz şerit de saatin arkasını kapatır (bulanıklığın kalkması için 10 px'ten kalın olmalı).
 * - Yeni simge: sayfa zaten saatin aşağısından başlar, 0 doğrudur; boşluk eklenmez.
 * İkisinde de ölçüler aynı (pencere 797, ekran 844) olduğundan ayrım, simge ilk açıldığında konan işaretle yapılır.
 */
const BULANIK_PAY = 30;

const anaEkrandan = () => typeof navigator !== 'undefined' && (navigator as { standalone?: boolean }).standalone === true;

/** Her simgenin deposu ayrıdır ve boş başlar: boşken açıldıysa simge yeni eklenmiştir. Modül yüklenirken, kayıt yazılmadan bakılır. */
const YENI_SIMGE = 'dolapx.yeniSimge';
const yeniSimge = (() => {
  if (!anaEkrandan()) return false;
  try {
    if (!Object.keys(localStorage).some((k) => k.startsWith('dolapx.'))) localStorage.setItem(YENI_SIMGE, '1');
    return localStorage.getItem(YENI_SIMGE) === '1';
  } catch {
    return false;
  }
})();

/** Çentikli iPhone dik tutulurken 0 gelen üst boşluğun yerine durum çubuğunun yüksekliği; gerekmiyorsa 0. */
function eksikUst(): number {
  const { height, width } = window.screen;
  if (window.innerWidth > window.innerHeight || Math.min(width, height) > 500 || Math.max(width, height) < 812) return 0;
  const fark = Math.max(width, height) - window.innerHeight;
  return fark >= 40 && fark <= 70 ? fark : 47;
}

export function UstSerit({ children }: { children: ReactNode }) {
  const bosluk = useSafeAreaInsets();
  const kurulu = anaEkrandan();
  const { width, height } = useWindowDimensions(); // döndürünce yeniden hesaplansın
  const eksik = useMemo(() => (kurulu && !yeniSimge && !bosluk.top && width && height ? eksikUst() : 0), [bosluk.top, kurulu, width, height]);
  const deger = useMemo(() => (kurulu ? { ...bosluk, top: bosluk.top ? bosluk.top + BULANIK_PAY : eksik } : bosluk), [bosluk, kurulu, eksik]);
  return (
    <SafeAreaInsetsContext.Provider value={deger}>
      {children}
      {kurulu ? <div aria-hidden style={{ position: 'fixed', top: 0, left: 0, right: 0, height: Math.max(12, eksik), backgroundColor: renk.zemin, pointerEvents: 'none', zIndex: 5 }} /> : null}
    </SafeAreaInsetsContext.Provider>
  );
}
