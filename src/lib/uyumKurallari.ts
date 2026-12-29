// Kombinin göze batıp batmadığına bakan kurallar: renk kavgası, fazla iddialı parça, klasik–sportif karışımı,
// etkinliğe uymayan çanta ve şapka. tarz.ts uyum() içinden çağrılır; stilistin önerileri de bunlardan geçer.
// Ölçmek için: node tools/kombin-denetim/denetim.mjs
import type { Parca } from './gardirop';
import type { Etkinlik, EtkinlikId, HavaId, KombinOgesi } from './tarz';

const KAVGALI = new Set([
  'kirmizi+pembe', 'kirmizi+turuncu', 'kirmizi+yesil', 'kirmizi+mor', 'kirmizi+sari', 'mor+turuncu', 'mor+yesil', 'mor+sari',
  'pembe+turuncu', 'pembe+sari', 'bordo+turuncu', 'bordo+mor', 'sari+turuncu', 'sari+yesil', 'turuncu+yesil', 'haki+mor', 'mavi+turuncu',
]);
export const renklerKavgali = (renkler: string[]) => {
  const l = [...renkler].sort();
  return l.some((a, i) => l.slice(i + 1).some((b) => KAVGALI.has(`${a}+${b}`)));
};

const PARLAK_RENK = ['kirmizi', 'turuncu', 'sari', 'mor', 'pembe'];
const sapkaMi = (p: Parca) => p.kategori === 'sapka' && p.altKategori !== 'bere';
/** Kep ile klasik kasket aynı türde etiketlenebiliyor: ad ya da en düşük resmiyet ayırır. */
const sporSapka = (p: Parca) => sapkaMi(p) && (p.resmiyet === 1 || /\bkep\b|spor|beyzbol|\bcap\b/i.test(p.ad));

/** Tek başına dikkat çeken parça; bir kombinde en çok ikisi olur. */
export function iddiali(p: Parca): boolean {
  if (p.desen && p.desen !== 'duz' && p.desen !== 'cizgili') return true;
  if (p.renk && PARLAK_RENK.includes(p.renk)) return true;
  if ((p.renk === 'altin' || p.renk === 'gumus') && p.kategori !== 'taki' && p.kategori !== 'aksesuar') return true;
  return sapkaMi(p) || /kroko|parlak|payet|simli|tüy/i.test(p.ad);
}
export const EN_COK_IDDIALI = 2;

/** Aynı canlı renk üç parçada: baştan aşağı tek canlı renk. */
export const tekRengeBogulmus = (P: Parca[], notr: ReadonlySet<string>) =>
  P.some((p) => p.renk && !notr.has(p.renk) && p.altKategori !== 'jean' && P.filter((q) => q.renk === p.renk && q.altKategori !== 'jean').length >= 3);

const SIK_GECE: EtkinlikId[] = ['aksam', 'randevu', 'dugun', 'nisan', 'kina', 'mezuniyet'];
const TOREN: EtkinlikId[] = ['dugun', 'nisan', 'mulakat'];

/** Birlikte giyilmeyecek türler var mı? (renkten bağımsız, hiçbir durumda esnetilmez) */
export function turlerCatisir(ogeler: KombinOgesi[], etk: Etkinlik, hava: HavaId): boolean {
  const P = ogeler.map((o) => o.parca);
  const var_ = (...t: string[]) => P.some((p) => t.includes(p.altKategori));
  const takim = var_('takim-elbise', 'dopiyes');

  if (P.filter((p) => p.altKategori === 'hirka' || /hırka/i.test(p.ad)).length > 1) return true;

  if (takim && var_('spor-ayakkabi', 'mont')) return true;
  if (TOREN.includes(etk.id) && var_('spor-ayakkabi', 'jean')) return true;
  if (P.some((p) => p.kategori === 'ayakkabi' && /koşu|running/i.test(p.ad)) && !['gunluk', 'seyahat', 'spor'].includes(etk.id)) return true;
  if (var_('topuklu') && (var_('sweatshirt', 'mont') || etk.id === 'seyahat')) return true;
  if (var_('sort') && (var_('kazak', 'bot', 'topuklu', 'klasik', 'blazer', 'kaban', 'trenckot', 'mont') || (hava !== 'sicak' && hava !== 'ilik'))) return true;

  // Şapka
  const sapka = P.find(sapkaMi);
  if (sapka) {
    if (takim || etk.resmiyet >= 4) return true;
    if (sporSapka(sapka) ? SIK_GECE.includes(etk.id) || etk.id === 'bayram' || var_('blazer', 'kaban', 'trenckot', 'klasik', 'topuklu', 'elbise', 'loafer') : sapka.altKategori === 'kasket' && (var_('mont', 'sweatshirt') || etk.id === 'spor')) return true;
  }
  if (var_('bere') && (takim || etk.resmiyet >= 4)) return true;

  // Çanta
  if (var_('sirt') && (takim || var_('topuklu', 'klasik', 'abaya') || SIK_GECE.includes(etk.id) || TOREN.includes(etk.id))) return true;
  if (var_('clutch') && (!SIK_GECE.includes(etk.id) || var_('spor-ayakkabi', 'mont', 'sweatshirt', 'bot'))) return true;
  if (var_('evrak') && etk.id !== 'is' && etk.id !== 'mulakat') return true;

  // Aynı tonda kot üstüne kot; siyah klasik ayakkabıyla kahverengi deri çanta (ya da tersi)
  const kot = P.filter((p) => p.kumas === 'denim' || p.altKategori === 'jean');
  if (new Set(kot.map((p) => p.renk)).size < kot.length) return true;
  const deri = P.filter((p) => ['klasik', 'loafer', 'kemer', 'evrak'].includes(p.altKategori) || (p.kategori === 'canta' && p.kumas === 'deri'));
  return deri.some((p) => p.renk === 'siyah') && deri.some((p) => p.renk === 'kahve' || p.renk === 'taba');
}
