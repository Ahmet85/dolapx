// İnce çizgili simgeler (taslaktaki SVG'ler).
import Svg, { Circle, Path } from 'react-native-svg';

export type SimgeAdi =
  | 'ara' | 'arti' | 'geri' | 'tik' | 'yildiz' | 'aski' | 'stil' | 'kalp' | 'kisi'
  | 'kamera' | 'galeri' | 'kapat' | 'cop' | 'damla' | 'kalem' | 'filtre' | 'sepet' | 'yenile' | 'kalpDolu' | 'paylas' | 'etiket' | 'utu' | 'akis' | 'yorum' | 'valiz' | 'yerimi' | 'yerimiDolu' | 'izgara';

export function Simge({ ad, boyut = 22, renk = '#F3EEE6', kalinlik = 1.4 }: {
  ad: SimgeAdi;
  boyut?: number;
  renk?: string;
  kalinlik?: number;
}) {
  const ortak = { stroke: renk, strokeWidth: kalinlik, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={boyut} height={boyut} viewBox="0 0 24 24">
      {ad === 'ara' && (<><Circle cx={11} cy={11} r={7} {...ortak} /><Path d="M20 20l-4-4" {...ortak} /></>)}
      {ad === 'arti' && <Path d="M12 4v16M4 12h16" {...ortak} />}
      {ad === 'akis' && <Path d="M5 4h14v10H5zM5 18h14M5 21h9" {...ortak} />}
      {ad === 'yorum' && <Path d="M12 4c5 0 8.5 3.1 8.5 7.2s-3.5 7.2-8.5 7.2c-1 0-2-.1-2.9-.4L4.5 20l1.2-3.6C4.3 15 3.500 13.200 3.500 11.200 3.500 7.100 7 4 12 4z" {...ortak} />}
      {(ad === 'yerimi' || ad === 'yerimiDolu') && <Path d="M6 4h12v16l-6-4.5L6 20z" {...ortak} fill={ad === 'yerimiDolu' ? renk : 'none'} />}
      {ad === 'izgara' && <Path d="M4 4h16v16H4zM9.300 4v16M14.700 4v16M4 9.300h16M4 14.700h16" {...ortak} />}
      {ad === 'geri' && <Path d="M15 5l-7 7 7 7" {...ortak} />}
      {ad === 'tik' && <Path d="M5 12l5 5L20 7" {...ortak} />}
      {ad === 'kapat' && <Path d="M6 6l12 12M18 6L6 18" {...ortak} />}
      {ad === 'yildiz' && <Path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" {...ortak} />}
      {ad === 'aski' && <Path d="M10 6a2 2 0 1 1 2 2c-.6 0-1 .4-1 1v1.5L20.5 17a1 1 0 0 1-.6 1.8H4.1a1 1 0 0 1-.6-1.8L11 10.5" {...ortak} />}
      {ad === 'stil' && (<><Path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" {...ortak} /><Path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" {...ortak} /></>)}
      {ad === 'kalp' && <Path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z" {...ortak} />}
      {ad === 'kisi' && (<><Circle cx={12} cy={8} r={4} {...ortak} /><Path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" {...ortak} /></>)}
      {ad === 'kamera' && (<><Path d="M4 8h3l2-3h6l2 3h3v11H4z" {...ortak} /><Circle cx={12} cy={13} r={3.5} {...ortak} /></>)}
      {ad === 'galeri' && (<><Path d="M4 5h16v14H4z" {...ortak} /><Path d="M4 16l5-5 4 4 2-2 5 5" {...ortak} /><Circle cx={15.5} cy={9} r={1.5} {...ortak} /></>)}
      {ad === 'cop' && <Path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" {...ortak} />}
      {ad === 'damla' && <Path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" {...ortak} />}
      {ad === 'kalem' && <Path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" {...ortak} />}
      {ad === 'sepet' && (<><Path d="M5 8h14l1 12H4z" {...ortak} /><Path d="M9 10.5V7a3 3 0 0 1 6 0v3.5" {...ortak} /></>)}
      {ad === 'filtre' && (<><Path d="M4 7h16M7 12h10M10 17h4" {...ortak} /></>)}
      {ad === 'yenile' && (<><Path d="M20 11a8 8 0 0 0-14.6-4.5M4 13a8 8 0 0 0 14.6 4.5" {...ortak} /><Path d="M5 3v4h4M19 21v-4h-4" {...ortak} /></>)}
      {ad === 'paylas' && (<><Path d="M12 15V4M8 8l4-4 4 4" {...ortak} /><Path d="M6 11H5v9h14v-9h-1" {...ortak} /></>)}
      {ad === 'etiket' && (<><Path d="M3 12V4h8l10 10-8 8z" {...ortak} /><Circle cx={7.5} cy={8.5} r={1.5} {...ortak} /></>)}
      {ad === 'utu' && (<><Path d="M3 17h18c0-4.5-3-8-8-8H8L6 6h7" {...ortak} /><Path d="M3 17v2h18v-2" {...ortak} /></>)}
      {ad === 'valiz' && (<><Path d="M4 8h16v11H4z" {...ortak} /><Path d="M9 8V5h6v3M8 8v11M16 8v11" {...ortak} /></>)}
      {ad === 'kalpDolu' && <Path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z" {...ortak} fill={renk} />}
    </Svg>
  );
}
