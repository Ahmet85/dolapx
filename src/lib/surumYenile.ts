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
  yeniSurumeGec();
}

/*
 * iPhone, Ana Ekran'dan açılan uygulamayı arka planda uyutup aynı (eski) haliyle geri getirir; yeni sürüm günlerce görünmeyebilir.
 * Açılışta, aradan dönünce ve sekme değiştirince (en çok 3 dakikada bir) yayındaki ana dosyanın adına bakılır; değiştiyse sayfa yenilenir.
 * Yalnız ana sekmelerde: form dolduran ya da fotoğraf seçen kullanıcının işi yarıda kesilmez.
 */
const HEDEF = 'dolapx.surumHedef';
const ACILIS_MS = 8_000;
const ARA_VERDI_MS = 60_000;
const SEKME_ARASI_MS = 3 * 60_000;
const SEKMELER = ['', 'stil', 'kombinler', 'liste', 'bakim', 'profil', 'akis'];
const ANA_DOSYA = /_expo\/static\/js\/web\/entry-[a-z0-9]+\.js/;

let bakici: (() => void) | undefined;
let sonBakis = 0;

/** Uygulama hiç kapatılmadan kullanılıyorsa: sekme değişince arada bir bakılır. */
export function sekmeDegisti() {
  if (bakici && Date.now() - sonBakis > SEKME_ARASI_MS) bakici();
}

function yeniSurumeGec() {
  const betik = [...document.scripts].map((x) => x.src).find((x) => ANA_DOSYA.test(x));
  const benim = betik?.match(ANA_DOSYA)?.[0];
  if (!betik || !benim) return; // geliştirme sunucusu
  const kok = betik.slice(0, betik.indexOf(benim));
  const mesgul = () => {
    const yol = window.location.href.split(/[?#]/)[0].slice(kok.length).replace(/\/$/, '');
    return !SEKMELER.includes(yol) || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '');
  };
  const bak = async () => {
    if (navigator.onLine === false || mesgul()) return;
    const basla = Date.now();
    sonBakis = basla;
    try {
      // 'reload' tarayıcının sakladığı eski ana sayfayı da tazeler
      const r = await fetch(kok, { cache: 'reload' });
      const yeni = r.ok ? (await r.text()).match(ANA_DOSYA)?.[0] : undefined;
      if (!yeni || yeni === benim || sessionStorage.getItem(HEDEF) === yeni) return;
      if (Date.now() - basla > ACILIS_MS || mesgul()) return;
      sessionStorage.setItem(HEDEF, yeni); // aynı sürüm için bir kez
      window.location.reload();
    } catch {
      // bağlantı yok: sonraki dönüşte yeniden bakılır
    }
  };
  let gizlendi = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') gizlendi = Date.now();
    else if (gizlendi && Date.now() - gizlendi > ARA_VERDI_MS) bak();
  });
  bakici = bak;
  bak();
}
