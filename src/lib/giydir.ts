// "Üzerimde gör – Hızlı bak": parçanın fotoğrafını boydan fotoğraftaki vücut noktalarına göre yerleştirir.
// Gerçek giydirme değil, kolaj: ölçü ve konum vücuda göre, kıyafetin kendi şekli değişmez.
import type { Nokta } from './beden';
import type { Parca } from './gardirop';

/** Aynı yuvaya tek parça girer (ikinci tişört öncekinin yerine geçer). */
export type Yuva = 'govde' | 'alt' | 'tek' | 'dis' | 'ayak' | 'bas' | 'boyun' | 'kolye' | 'kravat' | 'bel' | 'canta' | 'goz' | 'bilek';

// Çizim sırası: küçük sayı altta kalır
const KAT: Record<Yuva, number> = {
  alt: 1, ayak: 2, tek: 3, govde: 4, bel: 5, dis: 6, boyun: 7, kolye: 8, kravat: 8, bilek: 9, canta: 10, bas: 11, goz: 12,
};

const UZUN_DIS = ['kaban', 'trenckot', 'ferace', 'kap'];
const KISA_ALT = ['sort', 'spor-sortu'];

/** Parçanın yuvası; bu görünümde gösterilemeyen parça (küpe, yüzük, bone…) için null. */
export function yuvasi(p: Pick<Parca, 'kategori' | 'altKategori'>): Yuva | null {
  const a = p.altKategori;
  switch (p.kategori) {
    case 'ust':
      return 'govde';
    case 'alt':
      return 'alt';
    case 'tek':
    case 'takim':
      return 'tek';
    case 'dis':
      return 'dis';
    case 'ayakkabi':
      return 'ayak';
    case 'canta':
      return 'canta';
    case 'sapka':
      return 'bas';
    case 'atki':
      return 'boyun';
    case 'spor':
      return a === 'spor-ustu' ? 'govde' : 'alt';
    case 'tesettur':
      if (a === 'tunik') return 'govde';
      if (a === 'abaya') return 'tek';
      if (a === 'ferace' || a === 'kap') return 'dis';
      if (a === 'esarp' || a === 'sal-ortu') return 'boyun';
      return null;
    case 'taki':
      if (a === 'kolye') return 'kolye';
      if (a === 'bileklik') return 'bilek';
      return null;
    case 'aksesuar':
      if (a === 'kemer') return 'bel';
      if (a === 'gozluk') return 'goz';
      if (a === 'saat') return 'bilek';
      if (a === 'kravat' || a === 'papyon') return 'kravat';
      return null;
    default:
      return null;
  }
}

/** Yeni seçilen parçayla çakışan yuvalar (elbise seçilince üst ve alt çıkar, tersi de). */
export function cakisanlar(y: Yuva): Yuva[] {
  if (y === 'tek') return ['govde', 'alt'];
  if (y === 'govde' || y === 'alt') return ['tek'];
  return [];
}

export interface Yer {
  x: number; // sol kenar, sahne pikseli
  y: number; // üst kenar
  en: number;
  boy: number;
  kat: number;
}

type P = { x: number; y: number };
const orta = (a: P, b: P): P => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const uzak = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);

/** Fotoğrafta omuzlar ve kalçalar görünüyor mu (yerleştirme için en az bu gerekli). */
export function govdeGorunuyor(n: Nokta[]): boolean {
  return [11, 12, 23, 24].every((i) => (n[i]?.g ?? 0) > 0.5);
}

/** Bilekler görünmüyorsa alt parça ve ayakkabı tahmini olur; ekranda uyarı verilir. */
export function ayaklarGorunuyor(n: Nokta[]): boolean {
  return [27, 28].every((i) => (n[i]?.g ?? 0) > 0.4);
}

/**
 * Parçanın sahnedeki yeri. noktalar 0–1, sahne en × boy piksel. oran: parça fotoğrafının en / boy oranı
 * (saydam kenarları kırpılmış). Hedef kutuya oranı bozmadan sığdırılır; kıyafette üst kenar, ayakkabıda alt kenar sabit.
 */
export function yerlestir(p: Pick<Parca, 'kategori' | 'altKategori'>, noktalar: Nokta[], sahneEn: number, sahneBoy: number, oran: number): Yer | null {
  const yuva = yuvasi(p);
  if (!yuva) return null;
  const n = (i: number): P => ({ x: noktalar[i].x * sahneEn, y: noktalar[i].y * sahneBoy });
  const a = p.altKategori;

  const omuzL = n(11), omuzR = n(12), kalcaL = n(23), kalcaR = n(24);
  const omuz = orta(omuzL, omuzR);
  const kalca = orta(kalcaL, kalcaR);
  const sw = Math.max(uzak(omuzL, omuzR), 1); // omuz genişliği
  const hw = Math.max(uzak(kalcaL, kalcaR), sw * 0.6); // kalça genişliği
  const govde = Math.max(kalca.y - omuz.y, sw * 0.8); // omuz → kalça
  // Diz ve bilek görünmüyorsa ortalama vücut oranıyla tahmin
  const gor = (i: number) => (noktalar[i]?.g ?? 0) > 0.4;
  const diz = gor(25) && gor(26) ? orta(n(25), n(26)) : { x: kalca.x, y: kalca.y + govde * 0.95 };
  const bilek = gor(27) && gor(28) ? orta(n(27), n(28)) : { x: kalca.x, y: diz.y + govde * 0.95 };
  const ayakAlt = Math.max(bilek.y + govde * 0.08, ...[29, 30, 31, 32].filter(gor).map((i) => n(i).y));
  const bacak = bilek.y - diz.y;

  // Hedef kutu: merkez x, üst ya da alt kenar, en fazla en ve boy
  let cx = omuz.x;
  let ust: number | null = null;
  let alt: number | null = null;
  let maxEn = sw;
  let maxBoy = govde;
  let eneGore = false; // önce eni doldur (ayakkabı fotoğrafları çoğu zaman üstten, uzun çekilir)

  switch (yuva) {
    case 'govde': {
      const uzun = a === 'tunik';
      ust = omuz.y - sw * 0.3;
      maxBoy = (uzun ? (kalca.y + diz.y) / 2 + bacak * 0.1 : kalca.y + govde * 0.14) - ust;
      maxEn = sw * 2.5;
      break;
    }
    case 'dis': {
      ust = omuz.y - sw * 0.32;
      const bit = UZUN_DIS.includes(a) ? diz.y + bacak * 0.15 : a === 'yelek' ? kalca.y + govde * 0.05 : kalca.y + govde * 0.3;
      maxBoy = bit - ust;
      maxEn = sw * (a === 'yelek' ? 1.4 : 2.7);
      break;
    }
    case 'tek': {
      ust = omuz.y - sw * 0.28;
      const bit = a === 'elbise' ? diz.y + bacak * 0.12 : ayakAlt;
      maxBoy = bit - ust;
      maxEn = sw * 2.6;
      break;
    }
    case 'alt': {
      cx = kalca.x;
      ust = kalca.y - govde * 0.14;
      const bit = KISA_ALT.includes(a) ? kalca.y + (diz.y - kalca.y) * 0.6 : a === 'etek' ? diz.y + bacak * 0.05 : ayakAlt - govde * 0.03;
      maxBoy = bit - ust;
      maxEn = hw * (a === 'etek' ? 2.4 : 2.2);
      break;
    }
    case 'ayak': {
      cx = bilek.x;
      alt = ayakAlt + govde * 0.02;
      const bot = a === 'bot';
      const tepe = bot ? diz.y + bacak * 0.4 : bilek.y - bacak * 0.45;
      maxBoy = alt - tepe;
      eneGore = !bot;
      const ayaklar = gor(27) && gor(28) ? uzak(n(27), n(28)) : hw * 0.6;
      maxEn = Math.max(ayaklar + sw * 0.75, sw * 1.1);
      break;
    }
    case 'bas': {
      const kulak = gor(7) && gor(8) ? uzak(n(7), n(8)) : sw * 0.45;
      const goz = orta(n(2), n(5));
      cx = goz.x;
      alt = goz.y - kulak * 0.18;
      maxEn = kulak * 1.9;
      maxBoy = kulak * 1.4;
      break;
    }
    case 'boyun': {
      ust = omuz.y - sw * 0.28;
      maxEn = sw * 1.05;
      maxBoy = govde * 0.85;
      break;
    }
    case 'kolye': {
      ust = omuz.y - sw * 0.1;
      maxEn = sw * 0.5;
      maxBoy = govde * 0.45;
      break;
    }
    case 'kravat': {
      ust = omuz.y - sw * 0.1;
      maxEn = sw * (a === 'papyon' ? 0.32 : 0.28);
      maxBoy = a === 'papyon' ? sw * 0.2 : govde * 0.8;
      break;
    }
    case 'bel': {
      cx = kalca.x;
      ust = kalca.y - govde * 0.16;
      maxEn = hw * 1.9;
      maxBoy = govde * 0.14;
      break;
    }
    case 'goz': {
      const g = orta(n(2), n(5));
      const ara = Math.max(uzak(n(2), n(5)), sw * 0.12);
      cx = g.x;
      maxEn = ara * 2.5;
      maxBoy = ara * 1.1;
      ust = g.y - maxBoy / 2;
      break;
    }
    case 'bilek':
    case 'canta': {
      // Kişinin sağ bileği (fotoğrafta solda) çanta, sol bileği saat/bileklik
      const i = yuva === 'canta' ? 16 : 15;
      const b = gor(i) ? n(i) : { x: (i === 16 ? omuzR.x : omuzL.x), y: kalca.y };
      cx = b.x;
      if (yuva === 'canta') {
        ust = b.y - govde * 0.12;
        maxEn = sw * (a === 'clutch' || a === 'el' ? 0.75 : 0.95);
        maxBoy = govde * 0.9;
      } else {
        ust = b.y - sw * 0.08;
        maxEn = sw * 0.22;
        maxBoy = sw * 0.22;
      }
      break;
    }
  }

  if (maxBoy <= 0 || maxEn <= 0) return null;
  // Oranı koruyarak kutuya sığdır
  let boy = eneGore ? maxEn / oran : maxBoy;
  if (boy > maxBoy) boy = maxBoy;
  let en = boy * oran;
  if (en > maxEn) {
    en = maxEn;
    boy = en / oran;
  }
  const y = ust != null ? ust : (alt ?? 0) - boy;
  return { x: cx - en / 2, y, en, boy, kat: KAT[yuva] };
}
