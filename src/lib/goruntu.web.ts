// Ekran görüntüsünde dokunulan kıyafetin türü ve rengi. Mankende birkaç parça birden olduğu için yeri kullanıcı gösterir:
// dokunulan yerin renginden kıyafetin sınırı bulunur, yalnız o bölge tanıma modeline verilir. Görüntü cihazdan çıkmaz.
import { etiketlemeHazirla, kutulardanTur } from './etiketle.web';
import type { GoruntuTahmini } from './goruntu';
import { enYakinRenk } from './renkBul.web';

export const goruntuDestekleniyor = true;
export function goruntuHazirla(ilerleme?: (oran: number) => void) {
  etiketlemeHazirla(ilerleme).catch(() => {});
}

const GENISLIK = 188; // sınır bu küçük kopyada aranır
const ESIK = 16; // renk farkı sınırı (gerçek mağaza sayfalarında ölçüldü, DEVIR §23)

const isik = (r: number, g: number, b: number) => r * 0.3 + g * 0.59 + b * 0.11;

/** Dokunulan yerden benzer renkteki komşulara yayılır; kıyafetin kutusu ve rengi. */
function bolgeBul(img: HTMLImageElement, nx: number, ny: number) {
  const G = GENISLIK;
  const k = G / img.naturalWidth;
  const Y = Math.max(1, Math.round(img.naturalHeight * k));
  const t = document.createElement('canvas');
  t.width = G;
  t.height = Y;
  const c = t.getContext('2d', { willReadFrequently: true })!;
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, 0, 0, G, Y);
  const d = c.getImageData(0, 0, G, Y).data;
  const sx = Math.min(G - 1, Math.max(0, Math.round(nx * G)));
  const sy = Math.min(Y - 1, Math.max(0, Math.round(ny * Y)));
  const yakin: number[] = [];
  for (let y = Math.max(0, sy - 5); y <= Math.min(Y - 1, sy + 5); y++) for (let x = Math.max(0, sx - 5); x <= Math.min(G - 1, sx + 5); x++) yakin.push(y * G + x);
  const orta = [0, 1, 2].map((z) => yakin.map((i) => d[i * 4 + z]).sort((a, b) => a - b)[yakin.length >> 1]);
  const L0 = isik(orta[0], orta[1], orta[2]);
  // Gölge ve kıvrım farkı (yalnız ışık) renk farkından daha hoş görülür
  const benzer = (i: number) => {
    const L = isik(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
    let fark = ((L - L0) * 0.6) ** 2;
    for (let z = 0; z < 3; z++) fark += (d[i * 4 + z] - L - (orta[z] - L0)) ** 2;
    return fark < ESIK * ESIK;
  };
  const icinde = new Uint8Array(G * Y);
  const kuyruk = yakin.filter(benzer);
  kuyruk.forEach((i) => (icinde[i] = 1));
  const bolge: number[] = [];
  while (kuyruk.length) {
    const i = kuyruk.pop()!;
    bolge.push(i);
    const x = i % G;
    for (const j of [x > 0 ? i - 1 : -1, x < G - 1 ? i + 1 : -1, i - G, i + G]) {
      if (j < 0 || j >= G * Y || icinde[j] || !benzer(j)) continue;
      icinde[j] = 1;
      kuyruk.push(j);
    }
  }

  // Kutu: uçlardaki tek tük pikseller (%1) sayılmaz
  const xler = bolge.map((i) => i % G).sort((a, b) => a - b);
  const yler = bolge.map((i) => Math.floor(i / G)).sort((a, b) => a - b);
  const uc = Math.floor(bolge.length * 0.01);
  const son = bolge.length - 1 - uc;
  const en = bolge.length ? xler[son] - xler[uc] : 0;
  const boy = bolge.length ? yler[son] - yler[uc] : 0;
  const pay = Math.max(en, boy) * 0.06;
  const X = Math.max(0, xler[uc] - pay);
  const Z = Math.max(0, yler[uc] - pay);
  const kutu = en >= G * 0.15 && boy >= G * 0.15 ? { x: X / k, y: Z / k, g: Math.min(G - X, en + 2 * pay) / k, h: Math.min(Y - Z, boy + 2 * pay) / k } : null;

  // Renk: gölgede kalan yerler rengi koyulaştırır, aydınlık yarıya bakılır
  const kaynak = (bolge.length > 30 ? bolge : yakin).map((i) => ({ i, L: isik(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) })).sort((a, b) => a.L - b.L);
  const parlak = kaynak.slice(Math.floor(kaynak.length * 0.55), Math.max(1, Math.ceil(kaynak.length * 0.85)));
  const rgb = [0, 1, 2].map((z) => parlak.reduce((s, p) => s + d[p.i * 4 + z], 0) / Math.max(1, parlak.length));
  return { kutu, rgb };
}

/** Dokunulan kıyafetin görüntüdeki yeri (resim pikseli); bulunamazsa null. */
export const kiyafetKutusu = (img: HTMLImageElement, x: number, y: number) => bolgeBul(img, x, y).kutu;

function renkAdi([r, g, b]: number[]): string {
  // Lacivert kumaş ekranda siyaha çok yakındır; ayıran, mavinin biraz fazla olması
  const sari = (r + g) / 2;
  if (Math.max(r, g, b) < 80 && b > sari * 1.15 && b - sari >= 4) return 'lacivert';
  return enYakinRenk(r, g, b);
}

/** Dokunulan kıyafetin yalnız rengi; tanıma dosyası gerekmez. */
export async function goruntudenRenk(uri: string, nokta: { x: number; y: number }): Promise<string> {
  const img = new window.Image();
  img.src = uri;
  await img.decode();
  return renkAdi(bolgeBul(img, nokta.x, nokta.y).rgb);
}

export async function goruntudenTahmin(uri: string, nokta: { x: number; y: number }, uygunMu: (kategori: string, altKategori: string) => boolean): Promise<GoruntuTahmini> {
  const img = new window.Image();
  img.src = uri;
  await img.decode();
  const G = img.naturalWidth;
  const { kutu, rgb } = bolgeBul(img, nokta.x, nokta.y);
  const kare = (oran: number) => {
    const g = Math.min(G * oran, img.naturalHeight);
    return { x: Math.max(0, Math.min(G - g, nokta.x * G - g / 2)), y: Math.max(0, Math.min(img.naturalHeight - g, nokta.y * img.naturalHeight - g / 2)), g, h: g };
  };
  // İlk tahmin kıyafetin kutusundan; yakın kırpma ayakkabı gibi küçük parçaları yakalar, seçenek olarak eklenir
  const [asil, yakin] = await kutulardanTur(img, [kutu ?? kare(0.55), kare(0.25)], uygunMu);
  const turler = [...asil.slice(0, 3), ...yakin.slice(0, 2)].filter((x, i, l) => l.findIndex((y) => y.altKategori === x.altKategori && y.kategori === x.kategori) === i);
  return { turler, renk: renkAdi(rgb) };
}
