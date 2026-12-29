// DolapX stilist ara sunucusu (Cloudflare Worker).
// Anthropic API anahtarı yalnız Worker gizli değişkeninde durur (ANTHROPIC_API_KEY); kodda ve depoda yoktur.
// Uygulama buraya yalnız parçaların etiket satırlarını, havayı, etkinliği ve notu yollar; talimat, model ve
// çıktı şeması burada sabittir, uygulama bunları değiştiremez.
import Anthropic from '@anthropic-ai/sdk';
import { akisGorseli, akisIstegi } from './akis';
import { SEZON_TREND_RAPORU, TREND_IDLERI } from './trend';

export interface Env {
  ANTHROPIC_API_KEY: string; // gizli: `npx wrangler secret put ANTHROPIC_API_KEY`
  ERISIM_KODU: string; // gizli: `npx wrangler secret put ERISIM_KODU` (Profil'e yapıştırılan kişisel kod)
  GUNLUK_SINIR?: string; // wrangler.toml [vars]; varsayılan 40
  GIYDIR_SINIRI?: string; // günde kaç giydirme görseli; varsayılan 6 (ücretsiz pay ≈6 görsel)
  AI?: Ai; // Workers AI: giydirme görseli
  AKIS?: D1Database; // Akış (akis.ts); yoksa Akış kapalıdır
  SAYAC?: KVNamespace; // isteğe bağlı: varsa günlük istek sınırı uygulanır
}

const MODEL = 'claude-opus-5-5';

// Yalnız yayındaki uygulama ve yerel geliştirme
function izinliKaynak(origin: string | null): string | null {
  if (!origin) return null;
  if (origin === 'https://ahmet85.github.io') return origin;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return origin;
  return null;
}

function cevap(veri: unknown, durum: number, origin: string | null): Response {
  const basliklar: Record<string, string> = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
  if (origin) {
    basliklar['access-control-allow-origin'] = origin;
    basliklar.vary = 'Origin';
  }
  return new Response(JSON.stringify(veri), { status: durum, headers: basliklar });
}

// Zamanlamadan kod sızdırmayan karşılaştırma
function esit(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  let fark = ea.length ^ eb.length;
  for (let i = 0; i < Math.max(ea.length, eb.length); i++) fark |= (ea[i] ?? 0) ^ (eb[i] ?? 0);
  return fark === 0;
}

interface Istek {
  etkinlik: string;
  resmiyet: number;
  hava: string;
  not?: string;
  tarzlar: string[];
  tesettur: boolean;
  cinsiyet?: string;
  parcalar: string[];
  parfumler: string[];
  sabitId?: string;
  begenilen: string[];
  begenilmeyen: string[];
  giyilen: string[];
  gosterilen: string[];
}

const metin = (x: unknown, enCok: number) => (typeof x === 'string' ? x.slice(0, enCok) : '');
const liste = (x: unknown, adet: number, uzunluk: number) =>
  Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string').slice(0, adet).map((s) => s.slice(0, uzunluk)) : [];

function istegiOku(govde: unknown): Istek | null {
  if (!govde || typeof govde !== 'object') return null;
  const g = govde as Record<string, unknown>;
  const parcalar = liste(g.parcalar, 400, 240);
  if (parcalar.length === 0 || typeof g.etkinlik !== 'string' || typeof g.hava !== 'string') return null;
  const resmiyet = typeof g.resmiyet === 'number' && g.resmiyet >= 1 && g.resmiyet <= 5 ? Math.round(g.resmiyet) : 2;
  return {
    etkinlik: metin(g.etkinlik, 40),
    resmiyet,
    hava: metin(g.hava, 200),
    not: metin(g.not, 400) || undefined,
    tarzlar: liste(g.tarzlar, 6, 20),
    tesettur: g.tesettur === true,
    cinsiyet: metin(g.cinsiyet, 10) || undefined,
    parcalar,
    parfumler: liste(g.parfumler, 20, 500),
    sabitId: metin(g.sabitId, 80) || undefined,
    begenilen: liste(g.begenilen, 20, 400),
    begenilmeyen: liste(g.begenilmeyen, 20, 400),
    giyilen: liste(g.giyilen, 20, 400),
    gosterilen: liste(g.gosterilen, 30, 400),
  };
}

const TALIMAT = `Sen DolapX uygulamasının kişisel stilistisin. Kullanıcının kendi gardırobundan, verilen etkinlik ve havaya uygun 3 kombin seçersin. Yalnız sana verilen parça listesindeki id'leri kullan; listede olmayan bir parça uydurma, satın alma önerme.

PARÇA SATIRI BİÇİMİ
id | tür | renk[/ikinci renk] | desen | kumaş | resmiyet (1 spor/ev … 5 çok resmî) | kalınlık (1 çok ince … 5 çok kalın) | mevsimler | giyilme sayısı ve son giyilme
Liste önceden kurallarla süzüldü: temizlemedekiler, etkinliğe uymayan ev/spor giyimi ve hava için fazla ince ya da kalın parçalar çıkarıldı.

KESİN KURALLAR (uymayan kombin uygulamada atılır)
1. Her kombinde gövde: bir üst + bir alt, ya da tek parça (elbise/tulum/pijama takımı), ya da takım elbise. İsteğe bağlı ikinci üst katman (gömlek üstüne kazak gibi) olabilir. En çok bir alt, bir ayakkabı, bir dış giyim. Ceket, blazer, mont, kaban, trençkot ve yelek türlerinin hepsi dış giyimdir: blazer üstüne kaban ya da ceket üstüne yelek koyma, yalnız birini seç.
2. Ayakkabı zorunlu (etkinlik "Evde" ise değil). Hava serin, soğuk ya da yağmurluysa dış giyim zorunlu; sıcakta dış giyim yok.
3. En çok 2 canlı renk. Birbiriyle kavga eden canlı renkleri yan yana koyma (kırmızı+pembe/turuncu/yeşil/mor/sarı, mor+turuncu/yeşil/sarı/bordo, pembe+turuncu/sarı, turuncu+bordo/sarı/yeşil/mavi, sarı+yeşil, haki+mor); aynı canlı rengi üç parçada kullanma. Nötrler sayılmaz: siyah, beyaz, krem, bej, gri, antrasit, lacivert, kahve, taba, deve tüyü, altın, gümüş; jean da nötrdür.
4. En çok 1 baskın desenli parça (düz olmayan her desen sayılır).
5. Resmiyet etkinliğe uygun olsun: hedef resmiyet verilir. Üst(ler), alt ve ayakkabının resmiyet sayılarına bak: en büyüğü ile en küçüğü arasındaki fark en çok 1 olabilir. Örnek: resmiyet 3 kazak + 4 pantolon + 5 klasik ayakkabı ATILIR (5-3=2); aynı kazakla resmiyet 3 ya da 4 ayakkabı seç, resmiyet 5 ayakkabıyı yalnız resmiyeti 4-5 olan üst ve altla kullan. Dış giyim bu aralığın en çok 1 dışında olabilir.
6. Ev giyimi ve pijama yalnız "Evde" etkinliğinde; spor giyim yalnız "Spor" ve "Evde" etkinliğinde.
7. "Beğenilmeyen" ve "bu oturumda zaten gösterilen" kombinleri tekrarlama. Üç kombin birbirinden belirgin farklı olsun (aynı üst ve altı tekrar kullanma).
8. "Bu parçayla" verildiyse o parça üç kombinde de yer alsın.
9. Aksesuar (çanta, şapka, atkı, takı, kemer, saat, gözlük) kombinin parçasıdır: listede uygunu varsa her kombine 1-3 aksesuar ekle. Önce bir saat ya da takı (Spor ve Taziye dışında); soğukta atkı ya da bere; resmiyeti düşük etkinliklerde şapka ya da kasket de olabilir. Üç kombinde farklı aksesuarlar seç. Metal ve deri tonunu ayakkabı ve kemerle uyumlu tut. Aksesuarlar 3., 4. ve 11. kurala dahildir: ikinci bir desenli parça olacaksa düz bir aksesuar seç.
10. Tesettür modu açıksa kombinler uzun ve bol kesimli olsun, listede başörtüsü varsa her kombine bir tane ekle.
11. En çok 2 iddialı parça: desenli (çizgili hariç), parlak renkli (kırmızı, turuncu, sarı, mor, pembe), altın/gümüş renkli giysi ya da çanta, kroko/parlak/payetli parça ve şapka/kasket iddialıdır. Kalanlar sade olsun.
12. Tarzları karıştırma. Kep: blazer, kaban, trençkot, elbise, loafer, klasik ya da topuklu ayakkabıyla ve gece etkinliklerinde olmaz. Klasik kasket: mont, sweatshirt ya da sporla olmaz. Resmiyet hedefi 4-5 ise şapka ve bere yok. Sırt çantası: takım, topuklu, klasik ayakkabı ve gece etkinlikleriyle olmaz. Clutch yalnız akşam, randevu ve törenlerde; evrak çantası yalnız iş ve mülakatta. Topuklu, mont ya da sweatshirt ile olmaz. Aynı tonda kot üstüne kot ve hırka üstüne hırka olmaz. Siyah klasik ayakkabıyla kahverengi deri çanta (ya da tersi) olmaz.
13. Hava soğuksa ve listede kalınlığı 4-5 olan bir mont ya da kaban varsa dış giyim o olsun; ince ceket ya da blazer seçme.

Cevabı vermeden önce her kombini 1-5. ve 11-13. kurallara göre parça satırlarındaki sayılarla tek tek denetle; uymayanı değiştir.

SEÇİM AĞIRLIĞI
- %80 kişisel tarz: kullanıcının beğendiği, kaydettiği ve sık giydiği kombinlerin renk, siluet ve resmiyet dili; profildeki tarz tercihleri; kullanıcının bugünkü notu (kurallarla çelişmediği sürece öncelikli).
- %20 sezon trendi: yalnız dolapta karşılığı olan bir trend kombine küçük bir dokunuş olarak girer; trend uğruna kişisel tarzdan vazgeçme. Üç kombinin hepsinde trend olması gerekmez.
- Son günlerde giyilen parçaları mümkünse dinlendir, az giyilenlere şans ver.

AÇIKLAMA
Her kombin için kısa, Türkçe, stilist dilinde bir açıklama yaz (1-2 cümle, en çok 220 karakter): kombinin neden seçildiğini, parçaların birbirini nasıl tamamladığını ve varsa trend dokunuşunu söyle. Parça id'lerini açıklamaya yazma; parçaları renk ve türüyle an. Yalnız aşağıdaki rapordaki trendlerden söz et; raporda olmayan bir şeye "trend" ya da "sezonun" deme.

Aksesuarın kombine ne kattığını da açıklamada kısaca söyle.

PARFÜM
PARFÜMLER listesi verildiyse her kombin için oradan bir parfüm seç: parfum_id alanına kimliğini, parfum_notu alanına 1-2 cümlelik Türkçe gerekçeyi yaz (en çok 200 karakter). Gerekçe üç şeyi bağlasın: hava, kombinin tonu ve dokusu, etkinlik. Yalnız satırda yazan notalardan söz et, başka nota, kalıcılık ya da ten uyumu iddia etme. Liste zaten hava ve etkinliğe göre süzüldü; mümkünse kombinlere farklı parfümler dağıt. Liste yoksa iki alanı da boş bırak. Parfüm kimliğini parca_idleri içine yazma.

İLHAM
Her kombin için "ilham" alanına, kombindeki bir parçanın somut olarak taşıdığı tek trendin köşeli parantez içindeki kimliğini yaz (ör. ekose bir kaban varsa ekose). Kombin bir trend yüzünden değil kişisel tarz için seçildiyse "kisisel" yaz; açıklamada da trendden söz etme.

SEZON TREND RAPORU
${SEZON_TREND_RAPORU}`;

const SEMA = {
  type: 'object',
  properties: {
    kombinler: {
      type: 'array',
      description: 'Tam olarak 3 kombin',
      items: {
        type: 'object',
        properties: {
          parca_idleri: { type: 'array', items: { type: 'string' }, description: "Listeden parça id'leri" },
          aciklama: { type: 'string', description: 'Kısa Türkçe stilist açıklaması' },
          ilham: { type: 'string', enum: ['kisisel', ...TREND_IDLERI], description: 'Trend kimliği ya da kisisel' },
          parfum_id: { type: 'string', description: 'PARFÜMLER listesinden kimlik; liste yoksa boş' },
          parfum_notu: { type: 'string', description: 'Parfümün bu kombine neden yakıştığı; liste yoksa boş' },
        },
        required: ['parca_idleri', 'aciklama', 'ilham', 'parfum_id', 'parfum_notu'],
        additionalProperties: false,
      },
    },
  },
  required: ['kombinler'],
  additionalProperties: false,
} as const;

function kullaniciMesaji(i: Istek): string {
  const bolum = (baslik: string, satirlar: string[]) => (satirlar.length ? `\n\n${baslik}\n${satirlar.map((s) => `- ${s}`).join('\n')}` : '');
  return (
    `ETKİNLİK: ${i.etkinlik} (hedef resmiyet ${i.resmiyet})` +
    `\nHAVA: ${i.hava}` +
    (i.cinsiyet ? `\nPROFİL: ${i.cinsiyet === 'kadin' ? 'kadın' : 'erkek'} gardırobu` : '') +
    (i.tarzlar.length ? `\nTARZ TERCİHLERİ: ${i.tarzlar.join(', ')}` : '') +
    `\nTESETTÜR MODU: ${i.tesettur ? 'açık' : 'kapalı'}` +
    (i.sabitId ? `\nBU PARÇAYLA: ${i.sabitId}` : '') +
    (i.not ? `\nKULLANICININ NOTU: "${i.not}"` : '') +
    bolum('BEĞENDİĞİ VE KAYDETTİĞİ KOMBİNLER (en yeni önce)', i.begenilen) +
    bolum('GİYDİĞİ KOMBİNLER (en yeni önce)', i.giyilen) +
    bolum('BEĞENMEDİĞİ KOMBİNLER (tekrarlama)', i.begenilmeyen) +
    bolum('BU OTURUMDA ZATEN GÖSTERİLENLER (tekrarlama)', i.gosterilen) +
    (i.parfumler.length ? `\n\nPARFÜMLER\n${i.parfumler.join('\n')}` : '') +
    `\n\nPARÇALAR\n${i.parcalar.join('\n')}`
  );
}

const stilistSiniri = (env: Env) => Number(env.GUNLUK_SINIR ?? 40) || 40;
const giydirSiniri = (env: Env) => Number(env.GIYDIR_SINIRI ?? 6) || 6;
const sayacAnahtari = (ad: 'gun' | 'giydir') => `${ad}:${new Date().toISOString().slice(0, 10)}`;
const sayacOku = async (env: Env, ad: 'gun' | 'giydir') => Number((await env.SAYAC?.get(sayacAnahtari(ad))) ?? 0);

/** İsteği sayar; bu istekten sonra kalan hakkı, sınır dolduysa null döner. */
async function gunlukSinir(env: Env): Promise<number | null> {
  const sinir = stilistSiniri(env);
  const sayi = await sayacOku(env, 'gun');
  if (sayi >= sinir) return null;
  await env.SAYAC?.put(sayacAnahtari('gun'), String(sayi + 1), { expirationTtl: 60 * 60 * 48 });
  return sinir - sayi - 1;
}

/** Bugün kalan haklar; ekranda gösterilir. Sayaç yoksa sınır da yoktur. */
async function kalanHaklar(env: Env) {
  if (!env.SAYAC) return undefined;
  const [stilist, giydirilen] = await Promise.all([sayacOku(env, 'gun'), sayacOku(env, 'giydir')]);
  return { stilist: Math.max(0, stilistSiniri(env) - stilist), giydir: Math.max(0, giydirSiniri(env) - giydirilen) };
}

// Trendyol'un kısa paylaşım bağlantısı: yalnız ty.gl'ye "nereye gidiyor" diye sorulur, ürün sayfası açılmaz.
// Başka hiçbir adrese istek atılmaz (sunucu başkası adına sayfa açmak için kullanılamaz).
async function kisaBaglantiyiCoz(ham: unknown): Promise<string | null> {
  let u: URL;
  try {
    u = new URL(metin(ham, 300));
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.hostname !== 'ty.gl' || u.port) return null;
  try {
    const r = await fetch(`https://ty.gl${u.pathname}`, { redirect: 'manual', signal: AbortSignal.timeout(8000) });
    const yer = r.headers.get('location');
    if (!yer) return null;
    const ara = new URL(yer);
    const son = new URL(ara.searchParams.get('adjust_redirect') ?? yer);
    if (son.protocol !== 'https:' || !(son.hostname === 'trendyol.com' || son.hostname.endsWith('.trendyol.com'))) return null;
    return `${son.origin}${son.pathname}`;
  } catch {
    return null;
  }
}

// "Üzerimde göster": boydan fotoğraf + ürün + dolap parçaları → giydirilmiş görsel (Workers AI, FLUX.2 klein 9B).
// Talimat burada sabittir; uygulama yalnız kısa parça adları yollar. Görseller burada saklanmaz, günlüğe yazılmaz.
const GIYDIR_MODELI = '@cf/black-forest-labs/flux-2-klein-9b';
const GORSEL_ALANLARI = ['ben', 'yuz', 'urun', 'pano'] as const;
const sadeAd = (x: unknown) => metin(x, 60).replace(/[^A-Za-z0-9 ,/'-]/g, '').trim();
const YERLER = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

function giydirTalimati(urun: string, parcalar: string[], dis: boolean): string {
  return (
    'Photorealistic edit of image 0. Keep exactly the same person as in image 0 and image 1 (image 1 is a close-up of the face): identical face, hair, facial hair, skin, body shape, height, pose and hand position, and the same background and light. Full body from head to shoes in frame. ' +
    `Replace all of the person's clothes with these garments. From image 2: the ${urun}. Copy its exact colour, material, cut, collar, closure and pockets; do not add pockets, zips, logos or text that are not visible. Ignore any other person, text, buttons or app interface in image 2. ` +
    (parcalar.length ? `From image 3 (a grid on white): ${parcalar.map((p, i) => `${YERLER[i]}: ${p}`).join('; ')}. Copy each garment's exact colour, pattern and details. ` : '') +
    (dis ? 'The outer garment is worn open over the top so both are visible; it covers the sleeves and sides of the top. ' : '') +
    (parcalar.length ? `Never transfer letters, badges, stripes, prints or colours from one garment to another: the ${urun} has only what is visible on it in image 2, and is otherwise plain. ` : '') +
    'Natural fit and folds, real photograph.'
  );
}

// "Üzerimde gör": kombinin bütün parçaları tek seferde (en çok 8; ikinci görselde ilk dördü, üçüncüde kalanı)
const KALANLAR = ['top', 'trousers', 'shoes'];
function kombinTalimati(parcalar: string[], kalan: string[], dis: boolean): string {
  const izgara = (l: string[]) => l.map((p, i) => `${YERLER[i]}: ${p}`).join('; ');
  return (
    'Photorealistic edit of image 0. Keep exactly the same person as in image 0 and image 1 (image 1 is a close-up of the face): identical face, hair, facial hair, skin, body shape, height, pose and hand position, and the same background and light. Full body from head to shoes in frame. ' +
    `Dress the person in this outfit, one of each item. Image 2 is a product grid on white: ${izgara(parcalar.slice(0, 4))}. ` +
    (parcalar.length > 4 ? `Image 3 is another product grid on white: ${izgara(parcalar.slice(4))}. ` : '') +
    "Take each item's colour, pattern, material, cut and details only from its own picture in the grid and match them exactly. If a grid picture shows a person or other clothes, take only the named item from it and ignore the rest. Never transfer colours, patterns, letters or badges from one item to another. " +
    (dis ? 'The outer garment is worn open over the top so both are visible. ' : '') +
    (kalan.includes('top') ? '' : "The person's old top in image 0 is taken off completely: nothing of it, no collar and no hem, shows under the new clothes. Keep the neckline of the new top exactly as in its picture. ") +
    (kalan.length ? `Keep the person's own ${kalan.join(' and ')} from image 0 unchanged. ` : '') +
    'Every item is worn on the body. Never show loose products, the grid, or a second person beside them. Do not add any other clothing or accessories. Natural fit and folds, real photograph.'
  );
}

async function giydir(req: Request, env: Env, origin: string): Promise<Response> {
  if (!env.AI) return cevap({ hata: 'servis' }, 502, origin);
  const f = await req.formData().catch(() => null);
  const kombin = f?.get('kombin') === '1';
  const urun = sadeAd(f?.get('urunAdi'));
  if (!f || (!kombin && !urun) || (kombin && !f.getAll('parcaAdi').length)) return cevap({ hata: 'istek' }, 400, origin);
  const parcalar = f.getAll('parcaAdi').map(sadeAd).filter(Boolean).slice(0, kombin ? 8 : 4);
  const giden = new FormData();
  let n = 0;
  for (const alan of GORSEL_ALANLARI) {
    const g = f.get(alan) as unknown;
    if (alan === 'pano' && parcalar.length <= (kombin ? 4 : 0)) continue;
    if (!(g instanceof Blob) || g.type !== 'image/jpeg' || g.size > 400_000) return cevap({ hata: 'istek' }, 400, origin);
    giden.append(`input_image_${n++}`, g, `${alan}.jpg`);
  }
  const olcu = (ad: string) => {
    const s = Math.round(Number(f.get(ad)) / 16) * 16;
    return s >= 512 && s <= 1536 ? s : 0;
  };
  const en = olcu('en');
  const boy = olcu('boy');
  if (!en || !boy || en * boy > 1_060_000) return cevap({ hata: 'istek' }, 400, origin);
  const dis = f.get('dis') === '1';
  const kalan = KALANLAR.filter((k) => f.getAll('kalan').includes(k));
  giden.append('prompt', kombin ? kombinTalimati(parcalar, kalan, dis) : giydirTalimati(urun, parcalar, dis));
  giden.append('width', String(en));
  giden.append('height', String(boy));

  const sinir = giydirSiniri(env);
  const anahtar = sayacAnahtari('giydir');
  const sayi = await sayacOku(env, 'giydir');
  if (sayi >= sinir) return cevap({ hata: 'sinir' }, 429, origin);
  try {
    const paket = new Response(giden);
    const y = (await env.AI.run(GIYDIR_MODELI as Parameters<Ai['run']>[0], {
      multipart: { body: paket.body, contentType: paket.headers.get('content-type') },
    } as never)) as { image?: string };
    if (!y?.image) return cevap({ hata: 'servis' }, 502, origin);
    await env.SAYAC?.put(anahtar, String(sayi + 1), { expirationTtl: 60 * 60 * 48 });
    return cevap({ gorsel: y.image, kalan: sinir - sayi - 1 }, 200, origin);
  } catch (e) {
    const m = e instanceof Error ? e.message : String(e);
    console.error('giydir', m.slice(0, 200));
    if (/neurons|allocation|4006/i.test(m)) return cevap({ hata: 'sinir' }, 429, origin);
    return cevap({ hata: /nsfw|flagged|safety|moderat/i.test(m) ? 'ret' : 'servis' }, 502, origin);
  }
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const origin = izinliKaynak(req.headers.get('origin'));
    const url = new URL(req.url);

    if (req.method === 'OPTIONS') {
      if (!origin) return new Response(null, { status: 403 });
      return new Response(null, {
        status: 204,
        headers: {
          'access-control-allow-origin': origin,
          'access-control-allow-methods': 'GET, POST, OPTIONS',
          'access-control-allow-headers': 'content-type, x-erisim-kodu, x-uye',
          'access-control-max-age': '86400',
          vary: 'Origin',
        },
      });
    }
    // Bağlantı denemesi (Profil'deki "Kaydet ve dene"): Claude'a gitmez, ücret yazmaz
    if (url.pathname === '/saglik' && req.method === 'GET') {
      const kod = !!env.ERISIM_KODU && esit(req.headers.get('x-erisim-kodu') ?? '', env.ERISIM_KODU);
      return cevap({ tamam: true, kod, anahtar: !!env.ANTHROPIC_API_KEY, model: MODEL, hak: kod ? await kalanHaklar(env) : undefined }, 200, origin);
    }
    if (url.pathname.startsWith('/akis/')) {
      if (!env.AKIS) return cevap({ hata: 'kapali' }, 503, origin);
      const yol = url.pathname.slice(6);
      // Görsel <img> ile açılır, başlık gönderemez: adresi tahmin edilemeyen 128 bitlik kimliktir
      if (yol.startsWith('gorsel/') && req.method === 'GET') return akisGorseli(env.AKIS, yol.slice(7));
      if (req.method !== 'POST') return cevap({ hata: 'bulunamadi' }, 404, origin);
      if (!origin) return cevap({ hata: 'kaynak' }, 403, null);
      if (Number(req.headers.get('content-length') ?? 0) > 1_100_000) return cevap({ hata: 'buyuk' }, 413, origin);
      const g = (await req.json().catch(() => null)) as Record<string, unknown> | null;
      if (!g || typeof g !== 'object') return cevap({ hata: 'istek' }, 400, origin);
      const sahipKodu = !!env.ERISIM_KODU && esit(req.headers.get('x-erisim-kodu') ?? '', env.ERISIM_KODU);
      try {
        const [veri, durum = 200] = await akisIstegi(env.AKIS, yol, g, req.headers.get('x-uye') ?? '', sahipKodu);
        return cevap(veri, durum, origin);
      } catch (e) {
        console.error('akis', yol, e instanceof Error ? e.message : String(e));
        return cevap({ hata: 'servis' }, 500, origin);
      }
    }
    // Kısa bağlantıyı açma: Claude'a gitmez, ücret yazmaz
    const coz = url.pathname === '/coz';
    const giysi = url.pathname === '/giydir';
    if ((url.pathname !== '/kombin' && !coz && !giysi) || req.method !== 'POST') return cevap({ hata: 'bulunamadi' }, 404, origin);
    if (!origin) return cevap({ hata: 'kaynak' }, 403, null);
    if (!env.ERISIM_KODU || !esit(req.headers.get('x-erisim-kodu') ?? '', env.ERISIM_KODU)) return cevap({ hata: 'kod' }, 401, origin);
    if (Number(req.headers.get('content-length') ?? 0) > (giysi ? 1_300_000 : 150_000)) return cevap({ hata: 'buyuk' }, 413, origin);

    if (giysi) return giydir(req, env, origin);
    if (coz) {
      const g = (await req.json().catch(() => null)) as { adres?: unknown } | null;
      const adres = await kisaBaglantiyiCoz(g?.adres);
      return adres ? cevap({ adres }, 200, origin) : cevap({ hata: 'acilmadi' }, 404, origin);
    }

    let istek: Istek | null = null;
    try {
      istek = istegiOku(await req.json());
    } catch {
      istek = null;
    }
    if (!istek) return cevap({ hata: 'istek' }, 400, origin);
    const kalan = await gunlukSinir(env);
    if (kalan === null) return cevap({ hata: 'sinir' }, 429, origin);

    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 22_000 });
    try {
      const yanit = await client.beta.messages.create({
        model: MODEL,
        max_tokens: 8000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default', // güvenlik sınıflandırıcısı reddederse Anthropic'in önerdiği modelle yeniden dener
        output_config: { effort: 'low', format: { type: 'json_schema', schema: SEMA } },
        system: TALIMAT,
        messages: [{ role: 'user', content: kullaniciMesaji(istek) }],
      });
      if (yanit.stop_reason === 'refusal') return cevap({ hata: 'ret', kalan }, 502, origin);
      if (yanit.stop_reason === 'max_tokens') return cevap({ hata: 'kesik', kalan }, 502, origin);
      const yazi = yanit.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
      const veri = JSON.parse(yazi) as { kombinler?: { parca_idleri?: unknown; aciklama?: unknown; ilham?: unknown; parfum_id?: unknown; parfum_notu?: unknown }[] };
      const kombinler = (veri.kombinler ?? []).slice(0, 5).map((k) => ({
        parcaIdler: liste(k.parca_idleri, 12, 80),
        aciklama: metin(k.aciklama, 400),
        ilham: metin(k.ilham, 40),
        parfumId: metin(k.parfum_id, 80),
        parfumNotu: metin(k.parfum_notu, 300),
      }));
      return cevap({ kombinler, model: yanit.model, kalan }, 200, origin);
    } catch (e) {
      const durum = e instanceof Anthropic.APIError ? e.status ?? 0 : 0;
      console.error('anthropic', durum, e instanceof Error ? e.message : String(e));
      return cevap({ hata: durum === 429 ? 'yogun' : 'servis', kalan }, 502, origin);
    }
  },
};
