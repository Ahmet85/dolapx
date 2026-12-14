// Türe göre akla yatkın başlangıç değerleri: yeni parça eklerken tür seçilince dokunulmamış alanları doldurur.
import type { Puan } from './gardirop';

export interface Varsayilan {
  resmiyet?: Puan;
  sicaklik?: Puan;
  mevsimler?: string[];
  kumas?: string;
}

const YAZ = ['ilkbahar', 'yaz'];
const KIS = ['sonbahar', 'kis'];
const ARA = ['ilkbahar', 'sonbahar'];

export const VARSAYILANLAR: Record<string, Varsayilan> = {
  tisort: { resmiyet: 2, sicaklik: 1, mevsimler: YAZ, kumas: 'pamuk' },
  gomlek: { resmiyet: 4, sicaklik: 2, kumas: 'pamuk' },
  bluz: { resmiyet: 3, sicaklik: 2 },
  kazak: { resmiyet: 3, sicaklik: 4, mevsimler: KIS, kumas: 'triko' },
  hirka: { resmiyet: 3, sicaklik: 3, mevsimler: ARA, kumas: 'triko' },
  sweatshirt: { resmiyet: 1, sicaklik: 3, kumas: 'pamuk' },
  atlet: { resmiyet: 2, sicaklik: 1, mevsimler: ['yaz'] },
  pantolon: { resmiyet: 4, sicaklik: 3 },
  jean: { resmiyet: 2, sicaklik: 3, kumas: 'denim' },
  sort: { resmiyet: 1, sicaklik: 1, mevsimler: ['yaz'] },
  etek: { resmiyet: 3, sicaklik: 2 },
  esofman: { resmiyet: 1, sicaklik: 3, kumas: 'pamuk' },
  elbise: { resmiyet: 4, sicaklik: 2 },
  tulum: { resmiyet: 3, sicaklik: 2 },
  'takim-elbise': { resmiyet: 5, sicaklik: 3, kumas: 'yun' },
  dopiyes: { resmiyet: 5, sicaklik: 3 },
  ceket: { resmiyet: 3, sicaklik: 3, mevsimler: ARA },
  blazer: { resmiyet: 4, sicaklik: 3 },
  mont: { resmiyet: 1, sicaklik: 5, mevsimler: ['kis'] },
  kaban: { resmiyet: 4, sicaklik: 5, mevsimler: KIS, kumas: 'yun' },
  trenckot: { resmiyet: 4, sicaklik: 3, mevsimler: ARA },
  yelek: { resmiyet: 3, sicaklik: 2 },
  'spor-ayakkabi': { resmiyet: 2, sicaklik: 3 },
  bot: { resmiyet: 3, sicaklik: 5, mevsimler: KIS, kumas: 'deri' },
  klasik: { resmiyet: 5, sicaklik: 3, kumas: 'deri' },
  loafer: { resmiyet: 4, sicaklik: 3, kumas: 'deri' },
  topuklu: { resmiyet: 5, sicaklik: 2 },
  babet: { resmiyet: 3, sicaklik: 2 },
  sandalet: { resmiyet: 2, sicaklik: 1, mevsimler: ['yaz'] },
  terlik: { resmiyet: 1, sicaklik: 1, mevsimler: ['yaz'] },
  'pijama-takimi': { resmiyet: 1, sicaklik: 2, kumas: 'pamuk' },
  'ev-ustu': { resmiyet: 1, sicaklik: 2, kumas: 'pamuk' },
  'ev-alti': { resmiyet: 1, sicaklik: 3, kumas: 'pamuk' },
  sabahlik: { resmiyet: 1, sicaklik: 4, mevsimler: KIS },
  clutch: { resmiyet: 5 },
  evrak: { resmiyet: 4, kumas: 'deri' },
  sirt: { resmiyet: 1 },
  bere: { resmiyet: 1, sicaklik: 5, mevsimler: ['kis'], kumas: 'triko' },
  atki: { resmiyet: 3, sicaklik: 5, mevsimler: KIS },
  fular: { resmiyet: 4, sicaklik: 1, kumas: 'ipek' },
  kravat: { resmiyet: 5, kumas: 'ipek' },
  papyon: { resmiyet: 5 },
  eldiven: { resmiyet: 3, sicaklik: 5, mevsimler: ['kis'] },
  gozluk: { resmiyet: 2, mevsimler: YAZ },
  tayt: { resmiyet: 1, sicaklik: 2 },
  'spor-ustu': { resmiyet: 1, sicaklik: 1 },
  'spor-sortu': { resmiyet: 1, sicaklik: 1, mevsimler: ['yaz'] },
  esarp: { resmiyet: 3, sicaklik: 2 },
  'sal-ortu': { resmiyet: 3, sicaklik: 3 },
  tunik: { resmiyet: 3, sicaklik: 2 },
  ferace: { resmiyet: 4, sicaklik: 3, mevsimler: ARA },
  kap: { resmiyet: 3, sicaklik: 3, mevsimler: ARA },
  abaya: { resmiyet: 4, sicaklik: 2 },
};
