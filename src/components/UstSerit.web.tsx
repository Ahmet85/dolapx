import { useMemo, type ReactNode } from 'react';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import { renk } from '@/theme';

/**
 * iOS 26'dan beri iPhone, Ana Ekran'dan açılan uygulamanın üstüne durum çubuğunu ~40 px aşan
 * bulanık bir şerit çiziyor; sayfa bunu kapatamıyor. Yazılar şeridin altından başlasın diye
 * üst boşluk büyütülür. Yeni kurulumda (black-translucent etiketi olmadan) üst boşluk 0 gelir:
 * o zaman ekleme yapılmaz, alttaki düz şerit bulanıklığı tamamen kaldırır (10 px'ten kalın olmalı).
 */
const BULANIK_PAY = 30;

const anaEkrandan = () => typeof navigator !== 'undefined' && (navigator as { standalone?: boolean }).standalone === true;

export function UstSerit({ children }: { children: ReactNode }) {
  const bosluk = useSafeAreaInsets();
  const kurulu = anaEkrandan();
  const deger = useMemo(() => (kurulu && bosluk.top > 0 ? { ...bosluk, top: bosluk.top + BULANIK_PAY } : bosluk), [bosluk, kurulu]);
  return (
    <SafeAreaInsetsContext.Provider value={deger}>
      {children}
      {kurulu ? <div aria-hidden style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 12, backgroundColor: renk.zemin, pointerEvents: 'none', zIndex: 5 }} /> : null}
    </SafeAreaInsetsContext.Provider>
  );
}
