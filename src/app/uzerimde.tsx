// Üzerimde gör – Hızlı bak: boydan fotoğrafın üstüne parçaları vücut noktalarına göre yerleştiren kolaj.
// Fotoğraf ve noktalar yalnız cihazda (IndexedDB + AsyncStorage) durur.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Buton, Cip, Etiket, YuvarlakButon } from '@/components/Ortak';
import { KalanHak } from '@/components/KalanHak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { giydirDestekleniyor, kombiniGiydir, type GiydirHatasi } from '@/lib/banaGiydir';
import { useBakim } from '@/lib/bakimDurum';
import { bedenDestekleniyor, bedenHazirla, kirp, noktalariBul } from '@/lib/beden';
import { BEDEN_ANAHTARI, bedenOku, type BedenKaydi } from '@/lib/bedenKaydi';
import { fotoAdresi, fotoVerisi, fotoyuSakla, fotoyuSil } from '@/lib/fotoDepo';
import { useGardirop, type Parca } from '@/lib/gardirop';
import { geriDon } from '@/lib/gezinti';
import { giydirAnahtari, listeKimligi, listeParcasi, listeUrunu, giydirilenleriOku, giydirileniSil, giydirileniYaz, giydirileniYukle, type Giydirilenler } from '@/lib/giydirilen';
import { ayaklarGorunuyor, cakisanlar, govdeGorunuyor, yerlestir, yuvasi, type Yuva } from '@/lib/giydir';
import { useKombinler } from '@/lib/kombinler';
import { ALINACAKLAR, UZERIMDE, useOrnekler, uzerimdeKimligi, type Alinacak } from '@/lib/ornekler';
import { stilistAyariOku } from '@/lib/stilist';
import { renk, yazi } from '@/theme';

const EN_YUKSEK = 560;
const YUVA_SIRASI: Yuva[] = ['govde', 'alt', 'tek', 'dis', 'ayak', 'bas', 'boyun', 'canta', 'kolye', 'kravat', 'bel', 'goz', 'bilek'];

const uyar = (m: string) => (Platform.OS === 'web' ? window.alert(m) : Alert.alert(m));

/** Seçimden yuva başına tek parça (sonra seçilen kazanır), çakışanlar düşer. */
function giyilenler(idler: string[], parcalar: Parca[]): Parca[] {
  const yuvada = new Map<Yuva, Parca>();
  for (const id of idler) {
    const p = parcalar.find((x) => x.id === id);
    const y = p && yuvasi(p);
    if (!p || !y) continue;
    for (const c of cakisanlar(y)) yuvada.delete(c);
    yuvada.set(y, p);
  }
  return [...yuvada.values()];
}

export default function UzerimdeEkrani() {
  const { parcalar: baslangic } = useLocalSearchParams<{ parcalar?: string }>();
  const { t, dil } = useDil();
  const u = t.uzerimde;
  const { parcalar: dolap } = useGardirop();
  const { liste } = useBakim();
  const { ornekler, gorselEkle } = useOrnekler();
  const { kombinler, kaydet } = useKombinler();
  const [kaydediliyor, setKaydediliyor] = useState(false);
  // Alışveriş listesindeki kıyafetler de seçilebilir (yalnız gerçekçi görselde)
  const urunler = useMemo(() => liste.flatMap((o) => listeParcasi(o, dil) ?? []).filter((p) => yuvasi(p)), [liste, dil]);
  const parcalar = useMemo(() => [...dolap, ...urunler.filter((p) => p.foto)], [dolap, urunler]);
  const { top, bottom } = useSafeAreaInsets();
  const [beden, setBeden] = useState<BedenKaydi | null | undefined>(undefined); // undefined: okunuyor
  const [durum, setDurum] = useState<'bos' | 'isleniyor' | 'bulunamadi'>('bos');
  const [secim, setSecim] = useState<string[]>(() => (baslangic ? baslangic.split(',').filter(Boolean) : []));
  const [kirpik, setKirpik] = useState<Record<string, { uri: string; oran: number }>>({});
  // Gerçekçi giydirme: bağlantı varsa kolaj yerine düğmeyle hazırlanır
  const [bagli, setBagli] = useState(false);
  const [hazirlar, setHazirlar] = useState<Giydirilenler>({});
  const [hazirlanan, setHazirlanan] = useState(false);
  const [giydirHatasi, setGiydirHatasi] = useState<GiydirHatasi | null>(null);
  const [kabaGoster, setKabaGoster] = useState(false);
  const kaydirma = useRef<ScrollViewInstance>(null);
  const { width: pencereEn } = useWindowDimensions();
  const alanEn = Math.min(pencereEn, 640) - 24;

  const giyilen = useMemo(() => giyilenler(secim, parcalar), [secim, parcalar]);
  const gosterilemeyen = useMemo(
    () => secim.filter((id) => {
      const p = parcalar.find((x) => x.id === id);
      return p && !yuvasi(p);
    }).length,
    [secim, parcalar],
  );

  useEffect(() => {
    if (!bedenDestekleniyor) return;
    bedenHazirla();
    bedenOku().then(setBeden);
    stilistAyariOku().then((a) => setBagli(giydirDestekleniyor && !!a));
    giydirilenleriOku().then(async (v) => {
      await Promise.all(Object.values(v).map(giydirileniYukle)).catch(() => {});
      setHazirlar(v);
    });
  }, []);

  // Seçilen parçaların saydam kenarlarını kırp (oran doğru çıksın)
  useEffect(() => {
    let iptal = false;
    for (const p of giyilen) {
      const adres = fotoAdresi(p.foto);
      if (!adres || kirpik[p.id]) continue;
      kirp(adres)
        .then((k) => !iptal && setKirpik((o) => ({ ...o, [p.id]: k })))
        .catch(() => {});
    }
    return () => {
      iptal = true;
    };
  }, [giyilen, kirpik]);

  async function fotoAl(kaynak: 'kamera' | 'galeri') {
    const secenek: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.9 };
    const sonuc = kaynak === 'kamera' ? await ImagePicker.launchCameraAsync(secenek) : await ImagePicker.launchImageLibraryAsync(secenek);
    const uri = !sonuc.canceled ? sonuc.assets[0]?.uri : undefined;
    if (!uri) return;
    setDurum('isleniyor');
    try {
      const b = await noktalariBul(uri);
      if (!b || !govdeGorunuyor(b.noktalar)) {
        setDurum('bulunamadi');
        return;
      }
      const foto = await fotoyuSakla(uri, 'beden', 'orijinal');
      const kayit: BedenKaydi = { foto, noktalar: b.noktalar, oran: b.en / b.boy };
      await AsyncStorage.setItem(BEDEN_ANAHTARI, JSON.stringify(kayit));
      setBeden(kayit);
      setDurum('bos');
    } catch {
      setDurum('bos');
      uyar(u.hata);
    }
  }

  function sil() {
    if (beden) fotoyuSil(beden.foto);
    AsyncStorage.removeItem(BEDEN_ANAHTARI).catch(() => {});
    setBeden(null);
  }

  const anahtar = giydirAnahtari(giyilen.map((p) => p.id));
  const hazir = giyilen.length ? hazirlar[anahtar] : undefined;

  const magazadan = giyilen.filter(listeUrunu);
  const ozet = [...anahtar].reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, 5381).toString(36);

  // Yalnız dolaptan giyilen görsel düğmeyle kaydedilir: Kombinler'e kombin olarak, Örnekler'e görseliyle
  const kayitliKombin = kombinler.find((k) => giydirAnahtari(k.parcaIdler) === anahtar);
  const kayitliGorsel = ornekler.find((o) => o.id === uzerimdeKimligi(ozet));
  const kayitDurumu = !kayitliKombin || !kayitliGorsel ? 'yok' : kayitliGorsel.kaynak && kayitliGorsel.kaynak !== hazir?.foto ? 'eski' : 'kayitli';

  async function kombiniKaydet() {
    if (!hazir || kaydediliyor) return;
    if (kayitDurumu === 'kayitli' && kayitliKombin) return router.push({ pathname: '/kombin/[id]', params: { id: kayitliKombin.id } });
    setKaydediliyor(true);
    try {
      const gorsel = await fotoVerisi(hazir.foto);
      if (!gorsel) throw new Error('görsel okunamadı');
      const idler = giyilen.map((p) => p.id);
      const ad = kayitliKombin?.ad || YUVA_SIRASI.flatMap((y) => giyilen.filter((p) => yuvasi(p) === y)).slice(0, 2).map((p) => p.ad).join(' + ');
      await gorselEkle({ id: uzerimdeKimligi(ozet), no: 0, ad, seckin: UZERIMDE, bolum: u.kaydedilenBolum, etkinlik: kayitliKombin?.etkinlik ?? 'gunluk', parcaIdler: idler, gorsel, oran: hazir.oran, kaynak: hazir.foto });
      if (!kayitliKombin) kaydet({ parcaIdler: idler, ad, kaynak: 'elle' });
    } catch {
      uyar(u.kaydedilemedi);
    }
    setKaydediliyor(false);
  }

  /** İçinde mağaza ürünü olan görsel Örnekler > Alınacaklar'a da düşer; aynı seçim yeniden hazırlanırsa oradaki yenilenir. */
  async function alinacaklaraYaz(gorsel: string, oran: number) {
    const al: Alinacak[] = [];
    for (const p of magazadan) {
      const o = liste.find((x) => listeKimligi(x.id) === p.id);
      const foto = await fotoVerisi(p.foto);
      if (o && foto) al.push({ listeId: o.id, ad: p.ad, foto, kategori: p.kategori, altKategori: p.altKategori, renk: p.renk, kumas: p.kumas, adres: o.adres });
    }
    if (!al.length) return;
    await gorselEkle({
      id: `al-b${ozet}`,
      no: 0,
      ad: al.map((a) => a.ad).join(' + '),
      seckin: ALINACAKLAR,
      bolum: u.birlikteBolum,
      etkinlik: 'gunluk',
      parcaIdler: giyilen.filter((p) => !listeUrunu(p)).map((p) => p.id),
      gorsel,
      oran,
      alinacak: al[0],
      digerAlinacak: al.length > 1 ? al.slice(1) : undefined,
    });
  }

  async function giydir() {
    if (!beden || !giyilen.length || hazirlanan) return;
    setHazirlanan(true);
    setGiydirHatasi(null);
    const s = await kombiniGiydir(beden, giyilen);
    if ('hata' in s) setGiydirHatasi(s.hata);
    else
      await giydirileniYaz(anahtar, s.gorsel, s.oran)
        .then(setHazirlar)
        .then(() => alinacaklaraYaz(s.gorsel, s.oran))
        .catch(() => setGiydirHatasi('servis'));
    setHazirlanan(false);
  }

  // Perde çizildikten sonra fotoğrafa dön: düğme altta kalınca hazırlanan görsel görünmüyordu
  useEffect(() => {
    if (hazirlanan) kaydirma.current?.scrollTo({ y: 0, animated: false });
  }, [hazirlanan]);

  function degistir(p: Parca) {
    if (hazirlanan) return;
    setGiydirHatasi(null);
    setSecim((s) => (giyilen.some((g) => g.id === p.id) ? s.filter((id) => id !== p.id) : [...s.filter((id) => id !== p.id), p.id]));
  }

  // Dolaptaki parçalar yuvaya göre
  const gruplar = useMemo(() => {
    const m = new Map<Yuva, Parca[]>();
    for (const p of dolap) {
      const y = yuvasi(p);
      if (!y || p.durum === 'temizlemede') continue;
      m.set(y, [...(m.get(y) ?? []), p]);
    }
    return YUVA_SIRASI.filter((y) => m.has(y)).map((y) => ({ yuva: y, liste: m.get(y)! }));
  }, [dolap]);

  const ust = (
    <View style={[st.ust, { paddingTop: top + 4 }]}>
      <YuvarlakButon etiket={u.geri} onPress={() => geriDon()} style={st.geri}>
        <Simge ad="geri" boyut={18} kalinlik={1.5} />
      </YuvarlakButon>
      <View style={{ flex: 1, gap: 2 }}>
        <Etiket renk={renk.vurgu}>{u.etiket}</Etiket>
        <Text style={st.baslik}>{u.baslik}</Text>
      </View>
    </View>
  );

  if (!bedenDestekleniyor) {
    return (
      <View style={st.ekran}>
        {ust}
        <Text style={[st.not, { paddingHorizontal: 24 }]}>{u.telefonda}</Text>
      </View>
    );
  }

  if (beden === undefined) return <View style={st.ekran}>{ust}</View>;

  if (!beden) {
    return (
      <ScrollView style={st.ekran} contentContainerStyle={{ paddingBottom: bottom + 32 }}>
        {ust}
        <View style={st.icerik}>
          <Text style={st.metin}>{u.giris}</Text>
          <Text style={st.not}>{u.ipuclari}</Text>
          {durum === 'isleniyor' ? (
            <View style={st.bekle}>
              <ActivityIndicator color={renk.vurgu} />
              <Text style={st.not}>{u.isleniyor}</Text>
              <Text style={st.not}>{u.ilkSefer}</Text>
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              {durum === 'bulunamadi' ? <Text style={[st.not, { color: renk.tehlike }]}>{u.bulunamadi}</Text> : null}
              <Buton yazi={u.sec} onPress={() => fotoAl('galeri')} simge={<Simge ad="galeri" boyut={16} renk={renk.zemin} kalinlik={1.6} />} />
              <Buton yazi={u.cek} tur="ikincil" onPress={() => fotoAl('kamera')} simge={<Simge ad="kamera" boyut={16} kalinlik={1.4} />} />
            </View>
          )}
          <Text style={st.not}>{u.gizlilik}</Text>
        </View>
      </ScrollView>
    );
  }

  // Sahne ölçüsü: fotoğraf oranında, en fazla EN_YUKSEK yüksekliğinde
  const sahneBoy = alanEn ? Math.min(EN_YUKSEK, alanEn / beden.oran) : 0;
  const sahneEn = sahneBoy * beden.oran;
  const yerler = giyilen
    .filter((p) => !listeUrunu(p))
    .map((p) => {
      const k = kirpik[p.id];
      const yer = k && sahneEn ? yerlestir(p, beden.noktalar, sahneEn, sahneBoy, k.oran) : null;
      return yer && k ? { p, k, yer } : null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x)
    .sort((a, b) => a.yer.kat - b.yer.kat);

  return (
    <ScrollView ref={kaydirma} style={st.ekran} contentContainerStyle={{ paddingBottom: bottom + 32 }}>
      {ust}
      <View style={st.alan}>
        {sahneEn ? (
          <View style={[st.sahne, { width: sahneEn, height: sahneBoy }]}>
            <Image source={{ uri: fotoAdresi(hazir?.foto ?? beden.foto) }} style={StyleSheet.absoluteFill} contentFit={hazir ? 'cover' : 'fill'} accessibilityLabel={hazir ? u.sonucEtiket : undefined} />
            {(hazir || (bagli && !kabaGoster) ? [] : yerler).map(({ p, k, yer }) => (
              <Image
                key={p.id}
                source={{ uri: k.uri }}
                style={[st.giysi, { left: yer.x, top: yer.y, width: yer.en, height: yer.boy }]}
                contentFit="fill"
              />
            ))}
            {hazirlanan ? (
              <View style={st.perde}>
                <ActivityIndicator color={renk.vurgu} />
                <Text style={st.metin}>{u.hazirlaniyor}</Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>

      <View style={st.icerik}>
        {bagli ? (
          <View style={{ gap: 12 }}>
            {giydirHatasi ? <Text style={[st.not, { color: renk.tehlike }]}>{giydirHatasi === 'ret' ? u.olmadi : t.giydir.hatalar[giydirHatasi]}</Text> : null}
            {hazir && !magazadan.length ? (
              <Buton
                yazi={{ yok: u.kombiniKaydet, eski: u.gorseliYenile, kayitli: u.kaydedildi }[kayitDurumu]}
                onPress={kombiniKaydet}
                devreDisi={hazirlanan || kaydediliyor}
                simge={<Simge ad={kayitDurumu === 'kayitli' ? 'kalpDolu' : 'kalp'} boyut={16} renk={renk.zemin} kalinlik={1.6} />}
              />
            ) : null}
            <Buton
              yazi={hazir ? u.yenidenHazirla : u.gercekHazirla}
              tur={hazir ? 'ikincil' : 'ana'}
              onPress={giydir}
              devreDisi={!giyilen.length || hazirlanan}
              simge={<Simge ad="kisi" boyut={16} renk={hazir ? renk.metin : renk.zemin} kalinlik={1.6} />}
            />
            <KalanHak turler={['giydir']} />
            {hazir ? <Buton yazi={u.gorseliSil} tur="ikincil" onPress={() => giydirileniSil(anahtar).then(setHazirlar)} devreDisi={hazirlanan} /> : null}
            <Text style={st.not}>{hazir ? (magazadan.length ? `${u.sonucNot} ${u.alinacaktaNot}` : u.sonucNot) : u.gercekNot}</Text>
            {!hazir && giyilen.length ? (
              <View style={{ flexDirection: 'row' }}>
                <Cip yazi={u.kaba} secili={kabaGoster} onPress={() => setKabaGoster((x) => !x)} />
              </View>
            ) : null}
          </View>
        ) : null}
        {!ayaklarGorunuyor(beden.noktalar) ? <Text style={st.not}>{u.ayakYok}</Text> : null}
        {gosterilemeyen ? <Text style={st.not}>{u.gosterilemez(gosterilemeyen)}</Text> : null}
        {!giyilen.length ? <Text style={st.not}>{u.secimYok}</Text> : null}

        {bagli ? (
          <View style={{ gap: 8 }}>
            <Etiket renk={renk.vurgu}>{u.listeden}</Etiket>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {urunler.map((p) => {
                const secili = giyilen.some((g) => g.id === p.id);
                return (
                  <Pressable
                    key={p.id}
                    accessibilityRole="button"
                    accessibilityLabel={p.foto ? p.ad : `${p.ad}: ${u.gorselEkle}`}
                    accessibilityState={{ selected: secili }}
                    onPress={() => (p.foto ? degistir(p) : router.push({ pathname: '/giydir/[id]', params: { id: p.id.slice('liste-'.length) } }))}
                    style={[st.listeKart, secili && st.seciliKart]}
                  >
                    {p.foto ? <Image source={{ uri: fotoAdresi(p.foto) }} style={st.listeFoto} contentFit="contain" /> : <View style={[st.listeFoto, st.orta]}><Simge ad="galeri" boyut={18} renk={renk.vurgu} kalinlik={1.4} /></View>}
                    <Text style={st.listeAd} numberOfLines={2}>{p.foto ? p.ad : `${p.ad} · ${u.gorselEkle}`}</Text>
                  </Pressable>
                );
              })}
              <Pressable accessibilityRole="button" accessibilityLabel={u.magazadanEkle} onPress={() => router.push('/yakisir')} style={st.listeKart}>
                <View style={[st.listeFoto, st.orta]}><Simge ad="arti" boyut={18} renk={renk.vurgu} kalinlik={1.4} /></View>
                <Text style={st.listeAd} numberOfLines={2}>{u.magazadanEkle}</Text>
              </Pressable>
            </ScrollView>
            <Text style={st.not}>{u.listeNot}</Text>
          </View>
        ) : null}

        {gruplar.map(({ yuva, liste }) => (
          <View key={yuva} style={{ gap: 8 }}>
            <Etiket>{u.yuvalar[yuva]}</Etiket>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {liste.map((p) => {
                const secili = giyilen.some((g) => g.id === p.id);
                return (
                  <Pressable
                    key={p.id}
                    accessibilityRole="button"
                    accessibilityLabel={p.ad}
                    accessibilityState={{ selected: secili }}
                    onPress={() => degistir(p)}
                    style={[st.kucukKart, secili && st.seciliKart]}
                  >
                    <Image source={{ uri: fotoAdresi(p.foto) }} style={st.kucukFoto} contentFit="contain" />
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ))}

        <View style={{ gap: 12 }}>
          {giyilen.length ? <Buton yazi={u.temizle} tur="ikincil" onPress={() => setSecim([])} /> : null}
          <Buton yazi={u.degistir} tur="ikincil" onPress={() => fotoAl('galeri')} simge={<Simge ad="galeri" boyut={16} kalinlik={1.4} />} />
          <Buton yazi={u.sil} tur="ikincil" onPress={sil} simge={<Simge ad="cop" boyut={16} kalinlik={1.4} />} />
        </View>
        {durum === 'isleniyor' ? <Text style={st.not}>{u.isleniyor}</Text> : null}
        {durum === 'bulunamadi' ? <Text style={[st.not, { color: renk.tehlike }]}>{u.bulunamadi}</Text> : null}
        <Text style={st.not}>{u.gizlilik}</Text>
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  ust: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingBottom: 16 },
  geri: { borderColor: renk.cizgiAcik },
  baslik: { fontFamily: yazi.serif, fontSize: 30, lineHeight: 34, color: renk.metin },
  alan: { alignItems: 'center', paddingHorizontal: 12 },
  sahne: { overflow: 'hidden', borderRadius: 6, backgroundColor: renk.yuzey },
  giysi: { position: 'absolute' },
  perde: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24, backgroundColor: 'rgba(12,11,10,0.62)' },
  icerik: { paddingHorizontal: 24, paddingTop: 20, gap: 20 },
  metin: { fontFamily: yazi.govde, fontSize: 15, lineHeight: 22, color: renk.metin },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  bekle: { alignItems: 'center', gap: 8, paddingVertical: 24 },
  kucukKart: { width: 68, height: 68, borderRadius: 6, borderWidth: 1, borderColor: renk.cizgi, backgroundColor: renk.yuzey, padding: 4 },
  listeKart: { width: 104, borderRadius: 6, borderWidth: 1, borderColor: renk.cizgi, backgroundColor: renk.yuzey, padding: 6, gap: 6 },
  listeFoto: { width: '100%', height: 84 },
  orta: { alignItems: 'center', justifyContent: 'center' },
  listeAd: { fontFamily: yazi.govde, fontSize: 12, lineHeight: 16, color: renk.metin },
  seciliKart: { borderColor: renk.vurgu, borderWidth: 2 },
  kucukFoto: { width: '100%', height: '100%' },
});
