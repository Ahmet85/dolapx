// İlk toplu eklemede (2 Aralık 2026) fotoğraftan yanlış okunan etiketlerin düzeltmesi: alan → [yanlış, doğru].
// Fotoğraflara tek tek bakılarak hazırlandı. Yalnız değeri hâlâ yanlış olan alan değişir; kullanıcının elle değiştirdiğine dokunulmaz.
import type { Parca } from './gardirop';

type Duzeltme = { [A in keyof Parca]?: [Parca[A], Parca[A]] };

const DUZELTMELER: Record<string, Duzeltme> = {
  // 16 Aralık paketinde adına bakılıp üste konmuştu; ikisi de dış giyim
  'gard-151226-k01': { kategori: ['ust', 'dis'], altKategori: ['hirka', 'kaban'] },
  'gard-151226-g01': { kategori: ['ust', 'dis'], altKategori: ['gomlek', 'ceket'] },
  mx649eg167d0u9: { ad: ['Taba Ceket', 'Taba Deri Ceket'], kumas: [undefined, 'deri'] },
  mx649easanrzrd: { ad: ['Lacivert Blazer', 'Antrasit Blazer'], renk: ['lacivert', 'antrasit'] },
  mx649e81ugiurn: { ad: ['Kamuflaj Gri Eşofman altı', 'Gri Kapitone Eşofman altı'], desen: ['kamuflaj', 'duz'], kumas: ['pamuk', 'polyester'], sicaklik: [3, 4] },
  mx649e4ujt0erl: { ad: ['Siyah Eşofman altı', 'Siyah Peluş Ev altı'], kategori: ['alt', 'ev'], altKategori: ['esofman', 'ev-alti'], kumas: ['pamuk', 'polyester'], sicaklik: [3, 5], mevsimler: [[], ['sonbahar', 'kis']] },
  mx649e3evdc6l6: { ad: ['Desenli Gri Eşofman altı', 'Gri Kapitone Eşofman altı'], desen: ['desenli', 'duz'], kumas: ['pamuk', 'polyester'], sicaklik: [3, 4] },
  mx629xm1ebpr6m: { ad: ['Bej Pantolon', 'Krem Eşofman altı'], altKategori: ['pantolon', 'esofman'], renk: ['bej', 'krem'], kumas: [undefined, 'pamuk'], resmiyet: [4, 1] },
  mx6133gmie5hsq: { ad: ['Siyah Şapka', 'Siyah Spor Kasket'], altKategori: ['sapka', 'kasket'], desen: ['duz', 'desenli'], kumas: [undefined, 'polyester'], resmiyet: [3, 1], sicaklik: [3, 2] },
  mx6133f20oa9oz: { ad: ['Çizgili Bej Şapka', 'Bej Örgü Bere'], altKategori: ['sapka', 'bere'], desen: ['cizgili', 'duz'], kumas: [undefined, 'triko'], resmiyet: [3, 1], sicaklik: [3, 5], mevsimler: [[], ['sonbahar', 'kis']] },
  mx6133d825p396: { ad: ['Desenli Gri Omuz çantası', 'Gri Omuz çantası'], resmiyet: [3, 2] },
  mx613386jyjzt4: { ad: ['Desenli Siyah Şapka', 'Siyah Spor Kasket'], altKategori: ['sapka', 'kasket'], kumas: [undefined, 'polyester'], resmiyet: [3, 1], sicaklik: [3, 2] },
  mx613352w61sqt: { ad: ['Desenli Siyah Şapka', 'Etnik Desenli Kasket'], altKategori: ['sapka', 'kasket'], ikinciRenk: [undefined, 'bordo'], resmiyet: [3, 2] },
  mx61332yo9jv7a: { ad: ['Desenli Bordo Şapka', 'Etnik Desenli Kasket'], altKategori: ['sapka', 'kasket'], renk: ['bordo', 'siyah'], ikinciRenk: [undefined, 'bordo'], resmiyet: [3, 2] },
  mx6132zlxtkckh: { ad: ['Siyah Atkı', 'Gül Kurusu Atkı'], renk: ['siyah', 'pembe'], ikinciRenk: [undefined, 'bordo'] },
  mx6069s74859xp: { ad: ['Çizgili Lacivert Bere', 'Çizgili Antrasit Bere'], renk: ['lacivert', 'antrasit'], ikinciRenk: ['siyah', 'sari'] },
  mx6069qa9y1t1c: { ad: ['Desenli Lacivert Atkı', 'Venedik Desenli Mavi Atkı'], renk: ['lacivert', 'mavi'], ikinciRenk: [undefined, 'krem'] },
  mx6069oovlft66: { ad: ['Gri Kasket', 'Kazayağı Gri Kasket'], ikinciRenk: [undefined, 'kahve'], desen: ['duz', 'kareli'] },
  mx6069my3g8q3x: { ad: ['Siyah Klasik', 'Siyah Deri Kasket'], ikinciRenk: [undefined, 'kahve'], resmiyet: [5, 3] },
  mx6069ktmsukfq: { ad: ['Siyah Omuz çantası', 'Siyah Deri Kasket'], ikinciRenk: [undefined, 'kahve'], kumas: [undefined, 'deri'] },
  mx6069ecnh7xl6: { ad: ['Gri Kasket', 'Kazayağı Gri Kasket'], ikinciRenk: [undefined, 'kahve'], desen: ['duz', 'kareli'] },
  mx6069cewvgl3u: { ikinciRenk: [undefined, 'mavi'] },
  mx60697p8htn80: { ad: ['Kareli Mavi Kasket', 'Kareli Gri Kasket'], renk: ['mavi', 'gri'], ikinciRenk: [undefined, 'mavi'] },
  mx4k82kbz7fyuw: { ad: ['Siyah Gözlük', 'Siyah Çerçeveli Gözlük'], mevsimler: [['ilkbahar', 'yaz'], []] },
  mx4k82hlvo3i5o: { ad: ['Siyah Bileklik', 'Gümüş Lacivert Bileklik'], renk: ['siyah', 'gumus'], ikinciRenk: [undefined, 'lacivert'], kumas: [undefined, 'metal'] },
  mx4k82de52p3b7: { ad: ['Siyah Bileklik', 'Siyah Deri Bileklik'], kumas: [undefined, 'deri'] },
  mx4k82b7pe13tk: { ad: ['Çizgili Siyah Bileklik', 'Gümüş Tüy Bileklik'], ikinciRenk: [undefined, 'altin'], desen: ['cizgili', 'duz'], kumas: [undefined, 'metal'] },
  mx4k82506znqdw: { ad: ['Çizgili Siyah Bileklik', 'Siyah Deri Bileklik'], desen: ['cizgili', 'duz'], kumas: [undefined, 'deri'] },
  mx3x028n9eds9f: { ad: ['Siyah Klasik', 'Siyah Kroko Spor ayakkabı'], altKategori: ['klasik', 'spor-ayakkabi'], resmiyet: [5, 2] },
  mx3x026rxxymus: { ad: ['Siyah Spor ayakkabı', 'Siyah Turuncu Spor ayakkabı'], ikinciRenk: [undefined, 'turuncu'] },
  mx3x025azp96nm: { ad: ['Siyah Spor ayakkabı', 'Etnik Desenli Siyah Spor ayakkabı'], ikinciRenk: [undefined, 'krem'], desen: ['duz', 'desenli'] },
  mx3x023og4ii2m: { ad: ['Kamuflaj Haki Spor ayakkabı', 'Haki Bilekli Spor ayakkabı'], ikinciRenk: [undefined, 'siyah'], desen: ['kamuflaj', 'duz'] },
  mx3x021e7itqq7: { ad: ['Çiçekli Krem Spor ayakkabı', 'Etnik Desenli Siyah Spor ayakkabı'], renk: ['krem', 'siyah'], ikinciRenk: [undefined, 'krem'], desen: ['cicekli', 'desenli'] },
  mx3x01x88w4aw6: { ad: ['Siyah Klasik', 'Siyah Deri Spor ayakkabı'], altKategori: ['klasik', 'spor-ayakkabi'], resmiyet: [5, 2] },
  mx3x01vblcgadv: { ad: ['Açık mavi Spor ayakkabı', 'Gri Spor ayakkabı'], renk: ['acik-mavi', 'gri'], ikinciRenk: ['gri', 'mavi'] },
  mx3x01tp5lu41j: { ad: ['Siyah Spor ayakkabı', 'Gri Siyah Süet Spor ayakkabı'], renk: ['siyah', 'gri'], ikinciRenk: [undefined, 'siyah'], kumas: [undefined, 'suet'] },
  mx3x01sb72nz36: { ad: ['Siyah Spor ayakkabı', 'Siyah Kroko Bilekli Spor ayakkabı'], resmiyet: [1, 2] },
  mx3x01ol8lxkrw: { ad: ['Desenli Bordo Klasik', 'Lacivert Bordo Süet Klasik'], renk: ['bordo', 'lacivert'], ikinciRenk: ['lacivert', 'bordo'], desen: ['desenli', 'duz'], kumas: ['deri', 'suet'], resmiyet: [5, 4] },
  mx3tty4jl1jlfr: { ad: ['Kahverengi Klasik', 'Kiremit Süet Loafer'], altKategori: ['klasik', 'loafer'], renk: ['kahve', 'taba'], kumas: ['deri', 'suet'], resmiyet: [5, 3] },
  mx3tty2xe996ws: { ad: ['Krem Spor ayakkabı', 'Beyaz Spor ayakkabı'], renk: ['krem', 'beyaz'], ikinciRenk: [undefined, 'taba'], resmiyet: [1, 2] },
  mx3ttxz9hg03pz: { ad: ['Siyah Spor ayakkabı', 'Siyah Süet Spor ayakkabı'], ikinciRenk: [undefined, 'beyaz'], kumas: [undefined, 'suet'] },
  mx3ttxvm2j0czm: { ad: ['Kahverengi Klasik', 'Haki Süet Püsküllü Loafer'], altKategori: ['klasik', 'loafer'], renk: ['kahve', 'haki'], kumas: ['deri', 'suet'], resmiyet: [5, 3] },
  mx3ttxu01gxhxu: { ad: ['Bej Spor ayakkabı', 'Etnik Desenli Bej Spor ayakkabı'], desen: ['duz', 'desenli'] },
  mx3ttxs3nlcb63: { ad: ['Siyah Spor ayakkabı', 'Etnik Desenli Siyah Bez Ayakkabı'], desen: ['duz', 'desenli'] },
  mx3ttxpjdk7t35: { ad: ['Siyah Klasik', 'Siyah Loafer'], altKategori: ['klasik', 'loafer'], kumas: ['deri', 'diger'], resmiyet: [5, 3] },
  mx3ttxky9xn6o3: { ad: ['Kamuflaj Gri Spor ayakkabı', 'Gri Spor ayakkabı'], desen: ['kamuflaj', 'duz'] },
  mx3s78aipdc7pg: { ad: ['Bej Kazak', 'Krem Balıkçı Kazak'], renk: ['bej', 'krem'], ikinciRenk: ['krem', undefined] },
  mx3s6p4my59lhm: { ad: ['Bordo Kazak', 'Desenli Bordo Kazak'] },
  mx3s1cimcn96eh: { ad: ['Desenli Lacivert Hırka', 'Çizgili Lacivert Taba Hırka'], ikinciRenk: ['kahve', 'taba'], desen: ['desenli', 'cizgili'], sicaklik: [3, 4], mevsimler: [['ilkbahar', 'sonbahar'], ['sonbahar', 'kis']] },
  mx3s1chdi6d3jz: { ad: ['Siyah Kazak', 'Lacivert Kazak'], renk: ['siyah', 'lacivert'] },
  mx3s1cd185gmom: { ad: ['Desenli Bordo Kazak', 'Bordo Kazak'], ikinciRenk: [undefined, 'lacivert'], desen: ['desenli', 'duz'] },
  // Kullanıcı: "tam pantolon değil, eşofmanımsı; takım altına giyilmez"
  mx3s1c2f7omyvf: { ad: ['Çizgili Gri Pantolon', 'Çizgili Gri Eşofman altı'], altKategori: ['pantolon', 'esofman'], resmiyet: [4, 1] },
  mx3s1c8gbnrmdp: { ad: ['Kırmızı Tişört', 'Kırmızı Polo Tişört'] },
  mx3s1c0uurzj9b: { ad: ['Kamuflaj Siyah Spor ayakkabı', 'Kahverengi Siyah Spor ayakkabı'], renk: ['siyah', 'kahve'], ikinciRenk: [undefined, 'siyah'], desen: ['kamuflaj', 'duz'] },
  mx3s1bopic9esi: { ad: ['Siyah Tişört', 'Çizgili Siyah Tişört'], ikinciRenk: [undefined, 'beyaz'], desen: ['duz', 'cizgili'] },
};

const ayni = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** Düzeltilecek bir şey yoksa parçanın kendisini döner. */
export function etiketDuzelt<T extends Parca>(p: T): T {
  if (!Object.hasOwn(DUZELTMELER, p.id)) return p;
  const degisen = Object.entries(DUZELTMELER[p.id]).filter(([alan, [yanlis]]) => ayni(p[alan as keyof Parca], yanlis));
  // Tür elle değiştirildiyse üst kategori tek başına değişmesin
  if (degisen.some(([a]) => a === 'kategori') !== degisen.some(([a]) => a === 'altKategori') && 'kategori' in DUZELTMELER[p.id]) return p;
  return degisen.length ? { ...p, ...Object.fromEntries(degisen.map(([alan, [, dogru]]) => [alan, dogru])) } : p;
}
