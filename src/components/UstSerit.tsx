import type { ReactNode } from 'react';

/** Yalnız web'de iş yapar (UstSerit.web.tsx); telefon uygulamasında gerek yok. */
export function UstSerit({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
