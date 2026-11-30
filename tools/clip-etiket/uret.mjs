import { AutoTokenizer, CLIPTextModelWithProjection, env } from '@huggingface/transformers';
import fs from 'fs';
const [, , C, CIKTI] = process.argv;
env.cacheDir = C + '/cache';
const TUR = JSON.parse(fs.readFileSync(C + '/tur2.json', 'utf8'));
const ISIM = { tisort: 't-shirt', gomlek: 'shirt', bluz: 'blouse', kazak: 'sweater', hirka: 'cardigan', sweatshirt: 'sweatshirt', atlet: 'tank top', pantolon: 'trousers', jean: 'jeans', sort: 'shorts', etek: 'skirt', esofman: 'sweatpants', elbise: 'dress', tulum: 'jumpsuit', 'takim-elbise': 'suit', ceket: 'jacket', blazer: 'blazer', mont: 'puffer jacket', kaban: 'coat', trenckot: 'trench coat', yelek: 'vest', 'spor-ayakkabi': 'sneakers', bot: 'boots', klasik: 'dress shoes', loafer: 'loafers', topuklu: 'heels', babet: 'flats', sandalet: 'sandals', terlik: 'slippers', sirt: 'backpack', omuz: 'shoulder bag', el: 'handbag', clutch: 'clutch bag', evrak: 'briefcase', sapka: 'hat', bere: 'beanie', kasket: 'flat cap', atki: 'scarf', sal: 'shawl', kolye: 'necklace', kupe: 'earrings', bileklik: 'bracelet', yuzuk: 'ring', kemer: 'belt', gozluk: 'sunglasses', saat: 'watch', kravat: 'necktie', eldiven: 'gloves', tayt: 'leggings', 'spor-ustu': 'sports top', 'spor-sortu': 'athletic shorts' };
const RENK = {'siyah':'black','beyaz':'white','krem':'cream','bej':'beige','deve-tuyu':'camel','taba':'tan','kahve':'brown','gri':'grey','antrasit':'charcoal grey','lacivert':'navy blue','mavi':'blue','acik-mavi':'light blue','yesil':'green','haki':'olive green','bordo':'burgundy','kirmizi':'red','pembe':'pink','mor':'purple','sari':'yellow','turuncu':'orange','altin':'gold','gumus':'silver'};
const DESEN = { duz: ['a plain solid {n}', 'a plain {n} with no print'], cizgili: ['a striped {n}', 'a {n} with stripes'], kareli: ['a plaid {n}', 'a checked {n}'], puantiyeli: ['a polka dot {n}'], cicekli: ['a floral print {n}'], desenli: ['a {n} with a large printed graphic', 'a {n} with a colorful pattern'], hayvan: ['a leopard print {n}'], kamuflaj: ['a camouflage {n}'] };
const tok = await AutoTokenizer.from_pretrained('Xenova/clip-vit-base-patch32');
const model = await CLIPTextModelWithProjection.from_pretrained('Xenova/clip-vit-base-patch32', { dtype: 'fp32' });
const oy = C + '/metin-onbellek.json';
const ob = JSON.parse(fs.readFileSync(oy, 'utf8'));
const norm = (v) => { const n = Math.hypot(...v); return v.map((x) => x / n); };
async function gom(m) { if (!ob[m]) { const { text_embeds } = await model(tok([m], { padding: true, truncation: true })); ob[m] = norm(Array.from(text_embeds.data)); } return ob[m]; }
async function sinif(cs) { const t = new Array(512).fill(0); for (const c of cs) (await gom(c)).forEach((x, j) => (t[j] += x)); return norm(t); }
// int8 + ölçek, base64: [ölçek, veri]
function sik(v) { const m = Math.max(...v.map(Math.abs)); const b = Buffer.from(Int8Array.from(v.map((x) => Math.round((x / m) * 127))).buffer); return [m / 127, b.toString('base64')]; }
const out = { surum: 2, isim: {}, tur: {}, renk: {}, desen: {} };
for (const [id, cs] of Object.entries(TUR)) { out.tur[id] = sik(await sinif(cs.map((c) => `a photo of ${c}.`))); out.isim[id.split('/')[1]] = ISIM[id.split('/')[1]]; }
for (const n of new Set(Object.values(ISIM))) {
  out.renk[n] = {}; out.desen[n] = {};
  for (const [id, c] of Object.entries(RENK)) out.renk[n][id] = sik(await sinif([`a photo of a ${c} ${n}.`]));
  for (const [id, cs] of Object.entries(DESEN)) out.desen[n][id] = sik(await sinif(cs.map((c) => `a photo of ${c.replaceAll('{n}', n)}.`)));
}
fs.writeFileSync(CIKTI, JSON.stringify(out));
fs.writeFileSync(oy, JSON.stringify(ob));
console.log('ok', (fs.statSync(CIKTI).size / 1024).toFixed(0), 'KB');
