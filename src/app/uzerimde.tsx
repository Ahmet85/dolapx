// Üzerimde gör – Hızlı bak: boydan fotoğrafın üstüne parçaları vücut noktalarına göre yerleştiren kolaj.
// Fotoğraf ve noktalar yalnız cihazda (IndexedDB + AsyncStorage) durur.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Buton, Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { bedenDestekleniyor, bedenHazirla, kirp, noktalariBul, type Nokta } from '@/lib/beden';
import { fotoAdresi, fotolariYukle, fotoyuSakla, fotoyuSil } from '@/lib/fotoDepo';
import { useGardirop, type Parca } from '@/lib/gardirop';
import { geriDon } from '@/lib/gezinti';
import { ayaklarGorunuyor, cakisanlar, govdeGorunuyor, yerlestir, yuvasi, type Yuva } from '@/lib/giydir';
import { renk, yazi } from '@/theme';

const ANAHTAR = 'dolapx.beden';
const EN_YUKSEK = 560;
const YUVA_SIRASI: Yuva[] = ['govde', 'alt', 'tek', 'dis', 'ayak', 'bas', 'boyun', 'canta', 'kolye', 'kravat', 'bel', 'goz', 'bilek'];

interface BedenKaydi {
  foto: string; // fotoDepo ref
  noktalar: Nokta[];
  oran: number; // en / boy
}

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
  const { t } = useDil();
  const u = t.uzerimde;
  const { parcalar } = useGardirop();
  const { top, bottom } = useSafeAreaInsets();
  const [beden, setBeden] = useState<BedenKaydi | null | undefined>(undefined); // undefined: okunuyor
  const [durum, setDurum] = useState<'bos' | 'isleniyor' | 'bulunamadi'>('bos');
  const [secim, setSecim] = useState<string[]>(() => (baslangic ? baslangic.split(',').filter(Boolean) : []));
  const [kirpik, setKirpik] = useState<Record<string, { uri: string; oran: number }>>({});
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
    AsyncStorage.getItem(ANAHTAR)
      .then(async (j) => {
        const k = j ? (JSON.parse(j) as BedenKaydi) : null;
        if (k) await fotolariYukle([k.foto]);
        setBeden(k && fotoAdresi(k.foto) ? k : null);
      })
      .catch(() => setBeden(null));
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
      await AsyncStorage.setItem(ANAHTAR, JSON.stringify(kayit));
      setBeden(kayit);
      setDurum('bos');
    } catch {
      setDurum('bos');
      uyar(u.hata);
    }
  }

  function sil() {
    if (beden) fotoyuSil(beden.foto);
    AsyncStorage.removeItem(ANAHTAR).catch(() => {});
    setBeden(null);
  }

  function degistir(p: Parca) {
    setSecim((s) => (giyilen.some((g) => g.id === p.id) ? s.filter((id) => id !== p.id) : [...s.filter((id) => id !== p.id), p.id]));
  }

  // Dolaptaki parçalar yuvaya göre
  const gruplar = useMemo(() => {
    const m = new Map<Yuva, Parca[]>();
    for (const p of parcalar) {
      const y = yuvasi(p);
      if (!y || p.durum === 'temizlemede') continue;
      m.set(y, [...(m.get(y) ?? []), p]);
    }
    return YUVA_SIRASI.filter((y) => m.has(y)).map((y) => ({ yuva: y, liste: m.get(y)! }));
  }, [parcalar]);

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
    .map((p) => {
      const k = kirpik[p.id];
      const yer = k && sahneEn ? yerlestir(p, beden.noktalar, sahneEn, sahneBoy, k.oran) : null;
      return yer && k ? { p, k, yer } : null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x)
    .sort((a, b) => a.yer.kat - b.yer.kat);

  return (
    <ScrollView style={st.ekran} contentContainerStyle={{ paddingBottom: bottom + 32 }}>
      {ust}
      <View style={st.alan}>
        {sahneEn ? (
          <View style={[st.sahne, { width: sahneEn, height: sahneBoy }]}>
            <Image source={{ uri: fotoAdresi(beden.foto) }} style={StyleSheet.absoluteFill} contentFit="fill" />
            {yerler.map(({ p, k, yer }) => (
              <Image
                key={p.id}
                source={{ uri: k.uri }}
                style={[st.giysi, { left: yer.x, top: yer.y, width: yer.en, height: yer.boy }]}
                contentFit="fill"
              />
            ))}
          </View>
        ) : null}
      </View>

      <View style={st.icerik}>
        {!ayaklarGorunuyor(beden.noktalar) ? <Text style={st.not}>{u.ayakYok}</Text> : null}
        {gosterilemeyen ? <Text style={st.not}>{u.gosterilemez(gosterilemeyen)}</Text> : null}
        {!giyilen.length ? <Text style={st.not}>{u.secimYok}</Text> : null}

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
  icerik: { paddingHorizontal: 24, paddingTop: 20, gap: 20 },
  metin: { fontFamily: yazi.govde, fontSize: 15, lineHeight: 22, color: renk.metin },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  bekle: { alignItems: 'center', gap: 8, paddingVertical: 24 },
  kucukKart: { width: 68, height: 68, borderRadius: 6, borderWidth: 1, borderColor: renk.cizgi, backgroundColor: renk.yuzey, padding: 4 },
  seciliKart: { borderColor: renk.vurgu, borderWidth: 2 },
  kucukFoto: { width: '100%', height: '100%' },
});
