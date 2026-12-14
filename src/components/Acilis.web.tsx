// Açılış: oymalı gardırobun kapakları açılır, kamera içerideki krem-altın ışığa girer (public/acilis.mp4, 3 sn, sessiz).
// Video ışıkla bittiğinde aynı renkteki perde kameraya doğru hafifçe büyüyüp yumuşayarak erir; altında uygulama
// zaten hazırdır. İlk açılıştan sonra yalnız kapakların açıldığı kısa sürüm oynar. Dokununca atlanır; video
// oynatılamazsa (ör. iPhone Düşük Güç Modu) doğrudan geçişe geçilir.
import { useEffect, useRef, useState } from 'react';
import { TABAN } from '@/lib/onnx.web';

const ISIK = '#F2DCAB'; // videonun son karesinin rengi
const GORULDU = 'dolapx.acilis';
const KISA_BASLANGIC = 1.5; // sn: kapakların açılmaya başladığı an
const GECIS_MS = 1100;

type Asama = 'video' | 'gecis' | 'bitti';

export function Acilis() {
  const [asama, setAsama] = useState<Asama>('video');
  const [isik, setIsik] = useState(false); // video bitti, krem perde görünür
  const video = useRef<HTMLVideoElement>(null);
  const bitti = useRef(false);

  useEffect(() => {
    const v = video.current;
    const azHareket = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let kisa = false;
    try {
      kisa = !!localStorage.getItem(GORULDU);
      localStorage.setItem(GORULDU, '1');
    } catch {}

    const gec = () => {
      if (bitti.current) return;
      bitti.current = true;
      setIsik(true);
      // Perde bir kare görünsün, sonra erisin
      requestAnimationFrame(() => requestAnimationFrame(() => setAsama('gecis')));
      setTimeout(() => setAsama('bitti'), GECIS_MS + 80);
    };

    if (!v || azHareket) {
      gec();
      return;
    }
    const zamanla = () => {
      if (v.duration && v.currentTime >= v.duration - 0.1) gec();
    };
    const hazir = () => {
      if (kisa && v.duration > KISA_BASLANGIC) v.currentTime = KISA_BASLANGIC;
    };
    v.addEventListener('loadedmetadata', hazir);
    v.addEventListener('timeupdate', zamanla);
    v.addEventListener('ended', gec);
    v.addEventListener('error', gec);
    v.play().catch(gec); // otomatik oynatma engellendiyse

    // Oynamaya hiç başlamadıysa ya da takıldıysa açılışı bekletme
    const baslamadi = setTimeout(() => {
      if (v.currentTime < 0.05) gec();
    }, 1800);
    const ustSinir = setTimeout(gec, 6000);
    return () => {
      v.removeEventListener('loadedmetadata', hazir);
      v.removeEventListener('timeupdate', zamanla);
      v.removeEventListener('ended', gec);
      v.removeEventListener('error', gec);
      clearTimeout(baslamadi);
      clearTimeout(ustSinir);
    };
  }, []);

  if (asama === 'bitti') return null;
  const geciyor = asama === 'gecis';

  return (
    <div
      aria-hidden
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
        src={`${TABAN}acilis.mp4`}
        muted
        playsInline
        autoPlay
        preload="auto"
        disablePictureInPicture
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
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
