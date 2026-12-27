// Stilistin sezon trend raporu, uygulamayla ortak listeden üretilir (src/lib/trendler.ts). Ağırlığı %20.
// Liste değişince hem burada `npm run deploy` hem uygulama için `./yayinla.sh` gerekir.
import { KAYNAKLAR, SEZON_ADI, TRENDLER, type Sezon } from '../../src/lib/trendler';

const secilebilir = TRENDLER.filter((t) => t.kosul);
export const TREND_IDLERI = secilebilir.map((t) => t.id);

const bolum = (s: Sezon, hava: string) =>
  `${SEZON_ADI[s].tr.toLocaleUpperCase('tr')} (hava ${hava} ise)\n` +
  secilebilir
    .filter((t) => t.sezon === s)
    .map((t) => {
      const k = [...new Set(t.kaynaklar.map((x) => KAYNAKLAR[x].yayin))].join(', ');
      return `- [${t.id}] ${t.ad.tr}${t.kime ? ` (yalnız ${t.kime === 'kadin' ? 'kadın' : 'erkek'} gardırobu)` : ''}: ${t.metin.tr} (${k})`;
    })
    .join('\n');

export const SEZON_TREND_RAPORU = `${bolum('kis', 'serin, soğuk ya da yağmurlu')}\n\n${bolum('yaz', 'ılık ya da sıcak')}`;
