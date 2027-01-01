// Akış: davetli grubun kombin paylaşımları (Cloudflare D1). Üyelik şifresizdir: grubun sahibi tek kullanımlık davet
// kodu üretir, katılan cihaza rastgele bir anahtar verilir. Kod ve anahtarların yalnız özeti saklanır.
// Paylaşımı ve yorumu yazan ya da grubun sahibi siler; üyelikten çıkanın her şeyi silinir (tablolardaki CASCADE).

const DAVET_SURESI = 7 * 24 * 3600 * 1000;
const EN_BUYUK_GORSEL = 700_000;
const SAYFA = 15;
const GUN = 24 * 3600 * 1000;
const GUNLUK_PAYLASIM = 20;
const GUNLUK_YORUM = 200;
const EN_COK_UYE = 50;

interface Uye { id: string; ad: string; sahip: number }
type Govde = Record<string, unknown>;
type Sonuc = [veri: unknown, durum?: number];

const metin = (x: unknown, enCok: number) => (typeof x === 'string' ? x.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, enCok) : '');
const kimlik = (x: unknown) => (typeof x === 'string' && /^[0-9a-f]{32}$/.test(x) ? x : '');
const onaltilik = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
const rastgele = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const yeniKimlik = () => onaltilik(rastgele(16));
const ozet = async (s: string) => onaltilik(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))));

const HARFLER = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // karışan 0/O, 1/I/L yok
function davetKodu(): string {
  let k = '';
  while (k.length < 10) for (const b of rastgele(16)) if (b < 248 && k.length < 10) k += HARFLER[b % 31];
  return k;
}
export const davetSade = (x: unknown) => metin(x, 40).toUpperCase().replace(/[^A-Z0-9]/g, '');

/** JPEG mi, içinde konum gibi çekim bilgisi (EXIF) kalmış mı. */
function gorselOku(x: unknown): Uint8Array | null {
  if (typeof x !== 'string' || !x.startsWith('data:image/jpeg;base64,') || x.length > EN_BUYUK_GORSEL * 1.4) return null;
  let b: Uint8Array;
  try {
    b = Uint8Array.from(atob(x.slice(23)), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
  if (b.length < 500 || b.length > EN_BUYUK_GORSEL || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return null;
  for (let i = 2; i + 4 < b.length && b[i] === 0xff && b[i + 1] !== 0xda; i += 2 + b[i + 2] * 256 + b[i + 3]) if (b[i + 1] === 0xe1) return null;
  return b;
}

const ALANLAR = ['ad', 'kategori', 'altKategori', 'renk', 'desen', 'kumas'] as const;
function parcalariOku(x: unknown): Record<string, string>[] {
  if (!Array.isArray(x)) return [];
  return x.slice(0, 12).flatMap((p: Govde) => {
    const s: Record<string, string> = {};
    for (const a of ALANLAR) {
      const v = metin(p?.[a], a === 'ad' ? 60 : 30);
      if (v) s[a] = v;
    }
    return s.ad && s.kategori && s.altKategori ? [s] : [];
  });
}

export async function akisGorseli(db: D1Database, id: string): Promise<Response> {
  const r = kimlik(id) && (await db.prepare('SELECT veri FROM gorsel WHERE gonderi = ?').bind(id).first<{ veri: ArrayBuffer | number[] }>());
  if (!r) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(r.veri), {
    headers: { 'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'cache-control': 'private, max-age=86400', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex', 'cross-origin-resource-policy': 'cross-origin' },
  });
}

async function anahtarVer(db: D1Database, uye: string): Promise<string> {
  const a = onaltilik(rastgele(32));
  await db.prepare('INSERT INTO anahtar (ozet, uye) VALUES (?, ?)').bind(await ozet(a), uye).run();
  return a;
}

/** sahipKodu: istek grubun sahibinin erişim koduyla mı geldi. */
async function katil(db: D1Database, g: Govde, sahipKodu: boolean): Promise<Sonuc> {
  const ad = metin(g.ad, 24).replace(/\s+/g, ' ');
  if (ad.length < 2) return [{ hata: 'ad' }, 400];
  if (sahipKodu && !g.davet) {
    // Sahip ikinci cihazdan girerse aynı üye olarak devam eder
    const eski = await db.prepare('SELECT id, ad FROM uye WHERE sahip = 1').first<{ id: string; ad: string }>();
    const id = eski?.id ?? yeniKimlik();
    if (!eski) await db.prepare('INSERT INTO uye (id, ad, sahip, katildi) VALUES (?, ?, 1, ?)').bind(id, ad, Date.now()).run();
    return [{ anahtar: await anahtarVer(db, id), uye: { id, ad: eski?.ad ?? ad, sahip: true } }];
  }
  const kod = davetSade(g.davet);
  if (kod.length !== 10) return [{ hata: 'davet' }, 403];
  if (await db.prepare('SELECT 1 FROM uye WHERE lower(ad) = lower(?)').bind(ad).first()) return [{ hata: 'adVar' }, 409];
  if (((await db.prepare('SELECT count(*) AS n FROM uye').first<{ n: number }>())?.n ?? 0) >= EN_COK_UYE) return [{ hata: 'dolu' }, 409];
  // Silme tek adımda: aynı kodla iki kişi giremez
  const d = await db.prepare('DELETE FROM davet WHERE ozet = ? AND bitis > ? RETURNING ozet').bind(await ozet(kod), Date.now()).first();
  if (!d) return [{ hata: 'davet' }, 403];
  const id = yeniKimlik();
  await db.prepare('INSERT INTO uye (id, ad, sahip, katildi) VALUES (?, ?, 0, ?)').bind(id, ad, Date.now()).run();
  return [{ anahtar: await anahtarVer(db, id), uye: { id, ad, sahip: false } }];
}

/** ?1 ile bu üye arasında iki yönde de engel yok. */
const engelsiz = (uye: string) => `${uye} NOT IN (SELECT engellenen FROM engel WHERE uye = ?1) AND ${uye} NOT IN (SELECT uye FROM engel WHERE engellenen = ?1)`;
const GORUNUR = engelsiz('g.uye');

interface Suzgec { uye: string; idler: string[] }

/** Akışın bir sayfası; süzgeçle tek kişinin paylaşımları ya da kaydedilenlerin güncel hâli. */
async function akisListesi(db: D1Database, ben: Uye, once: number, { uye, idler }: Suzgec): Promise<Sonuc> {
  const sayfa = idler.length || SAYFA;
  const r = await db
    .prepare(
      `SELECT g.id, g.uye, u.ad AS uyeAd, g.ad, g.nota, g.parcalar, g.oran, g.zaman,
        (SELECT count(*) FROM begeni b WHERE b.gonderi = g.id AND ${engelsiz('b.uye')}) AS begeni,
        EXISTS (SELECT 1 FROM begeni b WHERE b.gonderi = g.id AND b.uye = ?1) AS begendim,
        (SELECT json_group_array(ad) FROM (SELECT k.ad FROM begeni b JOIN uye k ON k.id = b.uye WHERE b.gonderi = g.id AND b.uye <> ?1 AND ${engelsiz('b.uye')} ORDER BY b.zaman DESC LIMIT 2)) AS begenenler,
        (SELECT count(*) FROM yorum y WHERE y.gonderi = g.id AND ${engelsiz('y.uye')}) AS yorum,
        (SELECT json_object('uyeAd', k.ad, 'metin', y.metin) FROM yorum y JOIN uye k ON k.id = y.uye WHERE y.gonderi = g.id AND ${engelsiz('y.uye')} ORDER BY y.zaman DESC LIMIT 1) AS sonYorum,
        (SELECT count(*) FROM sikayet s WHERE s.gonderi = g.id) AS sikayet
      FROM gonderi g JOIN uye u ON u.id = g.uye
      WHERE g.zaman < ?2 AND (?3 = '' OR g.uye = ?3) AND (?4 = '[]' OR g.id IN (SELECT value FROM json_each(?4)))
        AND ${GORUNUR} AND NOT EXISTS (SELECT 1 FROM sikayet s WHERE s.gonderi = g.id AND s.uye = ?1)
      ORDER BY g.zaman DESC LIMIT ${sayfa + 1}`,
    )
    .bind(ben.id, once, uye, JSON.stringify(idler))
    .all<Record<string, string | number | null>>();
  const gonderiler = r.results.slice(0, sayfa).map((g) => ({
    ...g,
    parcalar: JSON.parse(String(g.parcalar)),
    begenenler: JSON.parse(String(g.begenenler)),
    sonYorum: g.sonYorum ? JSON.parse(String(g.sonYorum)) : null,
    begendim: !!g.begendim,
    benim: g.uye === ben.id,
    sikayet: ben.sahip ? g.sikayet : 0,
  }));
  return [{ gonderiler, dahaVar: r.results.length > sayfa, ben: { id: ben.id, ad: ben.ad, sahip: !!ben.sahip } }];
}

/** Benim paylaşımlarıma gelen beğeni ve yorumlar. */
const HAREKETLER = `
  SELECT 'begeni' AS tur, b.uye, u.ad AS uyeAd, g.id AS gonderi, g.ad, '' AS metin, b.zaman AS zaman
    FROM begeni b JOIN gonderi g ON g.id = b.gonderi JOIN uye u ON u.id = b.uye WHERE g.uye = ?1 AND b.uye <> ?1 AND ${engelsiz('b.uye')}
  UNION ALL
  SELECT 'yorum', y.uye, u.ad, g.id, g.ad, y.metin, y.zaman
    FROM yorum y JOIN gonderi g ON g.id = y.gonderi JOIN uye u ON u.id = y.uye WHERE g.uye = ?1 AND y.uye <> ?1 AND ${engelsiz('y.uye')}`;

/** Üyenin görebildiği paylaşım mı (engelleyen ve engellenen birbirine yazamaz). */
const gorebilir = (db: D1Database, ben: Uye, gonderi: string) => db.prepare(`SELECT g.uye FROM gonderi g WHERE g.id = ?2 AND ${GORUNUR}`).bind(ben.id, gonderi).first<{ uye: string }>();

export async function akisIstegi(db: D1Database, yol: string, g: Govde, anahtar: string, sahipKodu: boolean): Promise<Sonuc> {
  if (yol === 'katil') return katil(db, g, sahipKodu);

  const ben = /^[0-9a-f]{64}$/.test(anahtar)
    ? await db.prepare('SELECT u.id, u.ad, u.sahip FROM anahtar a JOIN uye u ON u.id = a.uye WHERE a.ozet = ?').bind(await ozet(anahtar)).first<Uye>()
    : null;
  if (!ben) return [{ hata: 'uye' }, 401];
  const id = kimlik(g.id);
  const simdi = Date.now();
  const calistir = (sql: string, ...d: (string | number)[]) => db.prepare(sql).bind(...d).run();

  switch (yol) {
    case 'liste':
      return akisListesi(db, ben, typeof g.once === 'number' && g.once > 0 ? g.once : simdi + 1, {
        uye: kimlik(g.uye),
        idler: Array.isArray(g.idler) ? g.idler.map(kimlik).filter(Boolean).slice(0, 100) : [],
      });
    case 'yeni': {
      const r = await db.prepare(`SELECT max(g.zaman) AS z FROM gonderi g WHERE g.uye <> ?1 AND ${GORUNUR}`).bind(ben.id).first<{ z: number | null }>();
      const h = await db.prepare(`SELECT max(zaman) AS z FROM (${HAREKETLER})`).bind(ben.id).first<{ z: number | null }>();
      return [{ zaman: r?.z ?? 0, hareket: h?.z ?? 0 }];
    }
    case 'hareketler': {
      const r = await db.prepare(`${HAREKETLER} ORDER BY zaman DESC LIMIT 60`).bind(ben.id).all();
      return [{ hareketler: r.results }];
    }
    case 'paylas': {
      const gorsel = gorselOku(g.gorsel);
      const parcalar = parcalariOku(g.parcalar);
      const oran = typeof g.oran === 'number' && g.oran >= 0.4 && g.oran <= 2 ? g.oran : 0;
      if (!gorsel || !parcalar.length || !oran) return [{ hata: 'istek' }, 400];
      const n = await db.prepare('SELECT count(*) AS n FROM gonderi WHERE uye = ? AND zaman > ?').bind(ben.id, simdi - GUN).first<{ n: number }>();
      if ((n?.n ?? 0) >= GUNLUK_PAYLASIM) return [{ hata: 'sinir' }, 429];
      const yeni = yeniKimlik();
      await db.batch([
        db.prepare('INSERT INTO gonderi (id, uye, ad, nota, parcalar, oran, zaman) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(yeni, ben.id, metin(g.ad, 60) || 'Kombin', metin(g.nota, 300), JSON.stringify(parcalar), oran, simdi),
        db.prepare('INSERT INTO gorsel (gonderi, veri) VALUES (?, ?)').bind(yeni, gorsel),
      ]);
      return [{ id: yeni }];
    }
    case 'sil': {
      const r = await calistir('DELETE FROM gonderi WHERE id = ? AND (uye = ? OR ? = 1)', id, ben.id, ben.sahip);
      return r.meta.changes ? [{ tamam: true }] : [{ hata: 'bulunamadi' }, 404];
    }
    case 'begen':
      if (!(await gorebilir(db, ben, id))) return [{ hata: 'bulunamadi' }, 404];
      if (g.acik === true) await calistir('INSERT OR IGNORE INTO begeni (gonderi, uye, zaman) VALUES (?, ?, ?)', id, ben.id, simdi);
      else await calistir('DELETE FROM begeni WHERE gonderi = ? AND uye = ?', id, ben.id);
      return [{ tamam: true }];
    case 'yorumlar': {
      if (!(await gorebilir(db, ben, id))) return [{ hata: 'bulunamadi' }, 404];
      const r = await db
        .prepare(`SELECT g.id, g.uye, u.ad AS uyeAd, g.metin, g.zaman FROM yorum g JOIN uye u ON u.id = g.uye WHERE g.gonderi = ?2 AND ${GORUNUR} ORDER BY g.zaman LIMIT 200`)
        .bind(ben.id, id)
        .all<{ uye: string }>();
      const sahibi = await db.prepare('SELECT uye FROM gonderi WHERE id = ?').bind(id).first<{ uye: string }>();
      return [{ yorumlar: r.results.map((y) => ({ ...y, silebilir: !!ben.sahip || y.uye === ben.id || sahibi?.uye === ben.id })) }];
    }
    case 'yorum': {
      const m = metin(g.metin, 300);
      if (!m) return [{ hata: 'istek' }, 400];
      if (!(await gorebilir(db, ben, id))) return [{ hata: 'bulunamadi' }, 404];
      const n = await db.prepare('SELECT count(*) AS n FROM yorum WHERE uye = ? AND zaman > ?').bind(ben.id, simdi - GUN).first<{ n: number }>();
      if ((n?.n ?? 0) >= GUNLUK_YORUM) return [{ hata: 'sinir' }, 429];
      await calistir('INSERT INTO yorum (id, gonderi, uye, metin, zaman) VALUES (?, ?, ?, ?, ?)', yeniKimlik(), id, ben.id, m, simdi);
      return [{ tamam: true }];
    }
    case 'yorumSil': {
      const r = await calistir('DELETE FROM yorum WHERE id = ?1 AND (uye = ?2 OR ?3 = 1 OR gonderi IN (SELECT id FROM gonderi WHERE uye = ?2))', id, ben.id, ben.sahip);
      return r.meta.changes ? [{ tamam: true }] : [{ hata: 'bulunamadi' }, 404];
    }
    case 'sikayet':
      if (!(await gorebilir(db, ben, id))) return [{ hata: 'bulunamadi' }, 404];
      await calistir('INSERT OR IGNORE INTO sikayet (gonderi, uye) VALUES (?, ?)', id, ben.id);
      return [{ tamam: true }];
    case 'engelle':
      if (id === ben.id || !(await db.prepare('SELECT 1 FROM uye WHERE id = ?').bind(id).first())) return [{ hata: 'istek' }, 400];
      if (g.acik === false) await calistir('DELETE FROM engel WHERE uye = ? AND engellenen = ?', ben.id, id);
      else await calistir('INSERT OR IGNORE INTO engel (uye, engellenen) VALUES (?, ?)', ben.id, id);
      return [{ tamam: true }];
    case 'uyeler': {
      // Son paylaşımı kişi şeridindeki yuvarlak resim olur; engelli kişinin paylaşımları sayılmaz
      const gorunen = `FROM gonderi g WHERE g.uye = u.id AND ${GORUNUR} AND NOT EXISTS (SELECT 1 FROM sikayet s WHERE s.gonderi = g.id AND s.uye = ?1)`;
      const r = await db
        .prepare(
          `SELECT u.id, u.ad, u.sahip, EXISTS (SELECT 1 FROM engel e WHERE e.uye = ?1 AND e.engellenen = u.id) AS engelli,
            (SELECT count(*) ${gorunen}) AS adet,
            (SELECT g.id ${gorunen} ORDER BY g.zaman DESC LIMIT 1) AS son,
            (SELECT max(g.zaman) ${gorunen}) AS sonZaman,
            (SELECT count(*) FROM begeni b JOIN gonderi g ON g.id = b.gonderi WHERE g.uye = u.id AND ${GORUNUR} AND ${engelsiz('b.uye')}) AS begeni
          FROM uye u ORDER BY u.katildi`,
        )
        .bind(ben.id)
        .all<{ id: string; ad: string; sahip: number; engelli: number }>();
      return [{ uyeler: r.results.map((u) => ({ ...u, sahip: !!u.sahip, engelli: !!u.engelli })) }];
    }
    case 'davet': {
      if (!ben.sahip) return [{ hata: 'yetki' }, 403];
      const kod = davetKodu();
      await db.batch([
        db.prepare('DELETE FROM davet WHERE bitis < ?').bind(simdi),
        db.prepare('INSERT INTO davet (ozet, bitis) VALUES (?, ?)').bind(await ozet(kod), simdi + DAVET_SURESI),
      ]);
      return [{ kod }];
    }
    case 'cikar': // sahip üyeyi çıkarır
      if (!ben.sahip || id === ben.id) return [{ hata: 'yetki' }, 403];
      await calistir('DELETE FROM uye WHERE id = ?', id);
      return [{ tamam: true }];
    case 'ayril':
      await calistir('DELETE FROM uye WHERE id = ?', ben.id);
      return [{ tamam: true }];
    default:
      return [{ hata: 'bulunamadi' }, 404];
  }
}
