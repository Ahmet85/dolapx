// Web: uygulama açıkken yeni sürüm yayınlanırsa eski sürümün henüz açılmamış sayfa dosyaları sunucudan kalkar ve o sayfaya
// girince ekran kararır. Sayfa dosyası bulunamazsa uygulama bir kez yenilenir; aynı sayfa yeni sürümle açılır.
const ANAHTAR = 'dolapx.surumYenile';
const ARA_MS = 30_000; // dosya yine gelmezse sonsuz yenileme olmasın

export function surumYenileKur() {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function' || !window.location) return;
  const bak = (hata: unknown) => {
    const { name, message } = (hata ?? {}) as Partial<Error>;
    if (name !== 'AsyncRequireError' && !/Loading module .+ failed/.test(message ?? '')) return;
    if (navigator.onLine === false) return;
    try {
      if (Date.now() - Number(sessionStorage.getItem(ANAHTAR) ?? 0) < ARA_MS) return;
      sessionStorage.setItem(ANAHTAR, String(Date.now()));
    } catch {
      return; // işaret konamıyorsa döngüye girme
    }
    window.location.reload();
  };
  window.addEventListener('error', (e) => bak(e.error));
  window.addEventListener('unhandledrejection', (e) => bak(e.reason));
}
