// Açılış: oymalı gardırobun kapakları açılır, kamera içerideki krem-altın ışığa girer (public/acilis.mp4, 3 sn, sessiz).
// Video ışıkla bittiğinde aynı renkteki perde kameraya doğru hafifçe büyüyüp yumuşayarak erir; altında uygulama
// zaten hazırdır. İlk açılıştan sonra yalnız kapakların açıldığı kısa sürüm oynar. Dokununca atlanır; video
// oynatılamazsa (ör. iPhone Düşük Güç Modu) gardırobun durgun karesi bir an görünür, sonra aynı geçiş.
import { useEffect, useRef, useState } from 'react';
import { TABAN } from '@/lib/onnx.web';

const ISIK = '#F2DCAB'; // videonun son karesinin rengi
const GORULDU = 'dolapx.acilis2'; // 2: ilk sürümde işaret video oynamadan yazılıyordu
const KISA_BASLANGIC = 1.5; // sn: kapakların açılmaya başladığı an
const GECIS_MS = 1100;

type Asama = 'video' | 'gecis' | 'bitti';

export function Acilis() {
  const [asama, setAsama] = useState<Asama>('video');
  const [isik, setIsik] = useState(false); // video bitti, krem perde görünür
  const [kapak, setKapak] = useState(false); // video oynamıyor: durgun kare görünür
  const video = useRef<HTMLVideoElement>(null);
  const bitti = useRef(false);

  useEffect(() => {
    if (bitti.current) return; // açılış zaten bitti (efekt yeniden çalışırsa video baştan başlamasın)
    const v = video.current;
    const azHareket = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let kisa = false;
    try {
      kisa = !!localStorage.getItem(GORULDU);
    } catch {}
    const zamanlayicilar: ReturnType<typeof setTimeout>[] = [];
    let oynadi = false;

    const gec = () => {
      if (bitti.current) return;
      bitti.current = true;
      setIsik(true);
      // Perde bir kare görünsün, sonra erisin
      requestAnimationFrame(() => requestAnimationFrame(() => setAsama('gecis')));
      // Katman, opaklık geçişi bitince kalkar (onTransitionEnd); bu yalnız yedek, temizlenmez
      setTimeout(() => setAsama('bitti'), GECIS_MS + 300);
    };
    // Video oynatılamadı: gardırobun durgun karesi bir an görünsün, sonra aynı ışık geçişi
    const kapaklaBitir = () => {
      setKapak(true);
      zamanlayicilar.push(setTimeout(gec, 1400));
    };

    if (!v || azHareket) {
      kapaklaBitir();
      return () => zamanlayicilar.forEach(clearTimeout);
    }
    const zamanla = () => {
      if (v.duration && v.currentTime >= v.duration - 0.1) bitir();
    };
    const bitir = () => {
      if (oynadi) {
        try {
          localStorage.setItem(GORULDU, '1'); // tam izlendi: bundan sonra kısa sürüm
        } catch {}
      }
      gec();
    };
    const basladi = () => {
      oynadi = true;
      setKapak(false);
    };
    const hazir = () => {
      if (kisa && v.duration > KISA_BASLANGIC) v.currentTime = KISA_BASLANGIC;
    };
    v.addEventListener('loadedmetadata', hazir);
    v.addEventListener('playing', basladi);
    v.addEventListener('timeupdate', zamanla);
    v.addEventListener('ended', bitir);
    v.addEventListener('error', kapaklaBitir);

    // iPhone Safari otomatik oynatmayı yalnız HTML'de "muted" ve "playsinline" görünürse kabul eder;
    // React "muted"ı özellik olarak yazmadığı için kaynak, öznitelikler eklendikten sonra verilir.
    v.muted = true;
    v.defaultMuted = true;
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.src = `${TABAN}acilis.mp4`;
    v.load();
    v.play().catch(() => {
      if (!oynadi) kapaklaBitir(); // otomatik oynatma engellendi (ör. Düşük Güç Modu)
    });

    // Yavaş bağlantı: 1,5 sn'de başlamadıysa durgun kare görünür; 5 sn'de hâlâ başlamadıysa beklemeden geç
    zamanlayicilar.push(setTimeout(() => !oynadi && setKapak(true), 1500));
    zamanlayicilar.push(setTimeout(() => !oynadi && gec(), 5000));
    zamanlayicilar.push(setTimeout(gec, 9000));
    return () => {
      v.removeEventListener('loadedmetadata', hazir);
      v.removeEventListener('playing', basladi);
      v.removeEventListener('timeupdate', zamanla);
      v.removeEventListener('ended', bitir);
      v.removeEventListener('error', kapaklaBitir);
      zamanlayicilar.forEach(clearTimeout);
    };
  }, []);

  if (asama === 'bitti') return null;
  const geciyor = asama === 'gecis';

  return (
    <div
      aria-hidden
      onTransitionEnd={(e) => {
        if (e.target === e.currentTarget && e.propertyName === 'opacity' && geciyor) setAsama('bitti');
      }}
      onClick={() => {
        if (!bitti.current) video.current?.dispatchEvent(new Event('ended'));
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: '#000',
        overflow: 'hidden',
        opacity: geciyor ? 0 : 1,
        transform: geciyor ? 'scale(1.14)' : 'scale(1)',
        filter: geciyor ? 'blur(10px) brightness(1.08)' : 'none',
        transition: `opacity ${GECIS_MS}ms cubic-bezier(.45,0,.2,1), transform ${GECIS_MS}ms cubic-bezier(.3,0,.2,1), filter ${GECIS_MS}ms ease-out`,
        pointerEvents: geciyor ? 'none' : 'auto',
        willChange: 'opacity, transform, filter',
      }}
    >
      <video
        ref={video}
        muted
        playsInline
        autoPlay
        preload="auto"
        disablePictureInPicture
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', background: 'transparent' }}
      />
      {/* Video gecikir ya da oynamazsa gardırobun durgun karesi */}
      <img
        src={`${TABAN}acilis-kapak.jpg`}
        alt=""
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          opacity: kapak ? 1 : 0,
          transition: 'opacity 500ms ease-out',
        }}
      />
      {/* Işık perdesi: videonun son karesiyle aynı renk; ortası hafif parlar */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(ellipse at 50% 42%, #FFF4DC 0%, ${ISIK} 58%)`,
          opacity: isik ? 1 : 0,
          transition: 'opacity 140ms linear',
        }}
      />
    </div>
  );
}
