// Kendi kombinini kur (ya da kayıtlı kombini düzenle): parçalara dokun, kolaj canlı oluşsun, kaydet.
// Üstte sabit adım şeridi (Üst · Alt · Dış giyim…); parça seçilince ekran sıradaki boş bölüme kayar.
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KombinKolaj } from '@/components/KombinKolaj';
import { Buton, Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { fotoAdresi } from '@/lib/fotoDepo';
import { useGardirop, type Parca } from '@/lib/gardirop';
import { geriDon } from '@/lib/gezinti';
import { kombinOgeleri, useKombinler } from '@/lib/kombinler';
import { AKSESUAR_ROLLERI, rolu, type Rol } from '@/lib/tarz';
import { renk, urunGolgesi, yazi } from '@/theme';

// Seçim grupları: aynı gruptan tek parça seçilir (aksesuarlarda en fazla 3)
const GRUPLAR: { id: string; roller: Rol[] }[] = [
  { id: 'ust', roller: ['ust'] },
  { id: 'alt', roller: ['alt'] },
  { id: 'tek', roller: ['tek', 'takim'] },
  { id: 'dis', roller: ['dis'] },
  { id: 'ayakkabi', roller: ['ayakkabi'] },
  { id: 'aksesuar', roller: AKSESUAR_ROLLERI },
];
const grubu = (rol: Rol) => GRUPLAR.find((g) => g.roller.includes(rol))!.id;

/** Seçili gruplara göre sıradaki doldurulacak grup (elbise/takım seçiliyse üst ve alt atlanır; tersi de). */
function siradaki(dolu: Set<string>, mevcutlar: string[]): string | undefined {
  const atla = (g: string) =>
    dolu.has(g) || (g === 'tek' && (dolu.has('ust') || dolu.has('alt'))) || ((g === 'ust' || g === 'alt') && dolu.has('tek'));
  // Üst ve alt varken elbise/takım önerilmez; aksesuar en sona kalır.
  return mevcutlar.find((g) => g !== 'aksesuar' && !atla(g)) ?? (dolu.has('aksesuar') ? undefined : mevcutlar.find((g) => g === 'aksesuar'));
}

// Düzenlemede form, kayıtlar depodan yüklendikten sonra kurulur.
export default function KombinKurEkrani() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { hazir: parcaHazir } = useGardirop();
  const { hazir } = useKombinler();
  if (id && !(hazir && parcaHazir)) return <View style={st.ekran} />;
  return <KombinKur key={id ?? 'yeni'} id={id} />;
}

function KombinKur({ id }: { id?: string }) {
  const { t } = useDil();
  const { parcalar } = useGardirop();
  const { kombinler, kaydet, guncelle } = useKombinler();
  const { top, bottom } = useSafeAreaInsets();
  const mevcut = kombinler.find((k) => k.id === id);

  const [secili, setSecili] = useState<string[]>(() => mevcut?.parcaIdler.filter((pid) => parcalar.some((p) => p.id === pid)) ?? []);
  const [ad, setAd] = useState(mevcut?.ad ?? '');

  const gruplar = useMemo(
    () =>
      GRUPLAR.map((g) => ({ ...g, parcalar: parcalar.filter((p) => g.roller.includes(rolu(p))) })).filter((g) => g.parcalar.length > 0),
    [parcalar],
  );
  const ogeler = kombinOgeleri({ parcaIdler: secili }, parcalar);

  const kaydirici = useRef<ScrollViewInstance>(null);
  const konumlar = useRef<Record<string, number>>({});
  const seritYuksekligi = useRef(0);
  const grupOf = (pid: string) => {
    const x = parcalar.find((y) => y.id === pid);
    return x ? grubu(rolu(x)) : '';
  };
  const dolu = new Set(secili.map(grupOf));
  const mevcutGruplar = gruplar.map((g) => g.id);
  const sonraki = siradaki(dolu, mevcutGruplar);

  function git(g: string) {
    const y = konumlar.current[g];
    if (y !== undefined) kaydirici.current?.scrollTo({ y: Math.max(0, y - seritYuksekligi.current - 8), animated: true });
  }

  function dokun(p: Parca) {
    if (secili.includes(p.id)) {
      setSecili(secili.filter((x) => x !== p.id));
      return;
    }
    const g = grubu(rolu(p));
    let yeni = secili;
    if (g === 'aksesuar') {
      const aksesuarlar = yeni.filter((x) => grupOf(x) === 'aksesuar');
      if (aksesuarlar.length >= 3) yeni = yeni.filter((x) => x !== aksesuarlar[0]); // en eskisi çıkar
    } else {
      yeni = yeni.filter((x) => grupOf(x) !== g);
      // Elbise/takım ile üst+alt birlikte olmaz
      if (g === 'tek') yeni = yeni.filter((x) => grupOf(x) !== 'ust' && grupOf(x) !== 'alt');
      if (g === 'ust' || g === 'alt') yeni = yeni.filter((x) => grupOf(x) !== 'tek');
    }
    yeni = [...yeni, p.id];
    setSecili(yeni);
    // Aksesuarda birden fazla seçilebilir: orada kalınır.
    const ileri = g === 'aksesuar' ? undefined : siradaki(new Set(yeni.map(grupOf)), mevcutGruplar);
    if (ileri) setTimeout(() => git(ileri), 250);
  }

  function kaydetVeKapat() {
    const temizAd = ad.trim() || `${t.kombin.varsayilanAd} ${kombinler.length + (mevcut ? 0 : 1)}`;
    if (mevcut) guncelle(mevcut.id, { parcaIdler: secili, ad: temizAd });
    else kaydet({ parcaIdler: secili, ad: temizAd, kaynak: 'elle' });
    geriDon();
  }

  return (
    <KeyboardAvoidingView style={st.ekran} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        ref={kaydirici}
        keyboardShouldPersistTaps="handled"
        stickyHeaderIndices={[2]}
        contentContainerStyle={{ paddingTop: top + 12, paddingBottom: 24, gap: 18 }}
      >
        <View style={st.ustSatir}>
          <YuvarlakButon etiket={t.kombin.vazgec} onPress={() => geriDon()}>
            <Simge ad="kapat" boyut={16} />
          </YuvarlakButon>
          <Etiket renk={renk.vurgu}>{mevcut ? t.kombin.duzenleBaslik : t.kombin.yeniBaslik}</Etiket>
          <View style={{ width: 44 }} />
        </View>

        <View style={{ paddingHorizontal: 16 }}>
          <KombinKolaj ogeler={ogeler} yukseklik={240} />
          {ogeler.length === 0 ? <Text style={st.ipucu}>{t.kombin.secimYok}</Text> : null}
        </View>

        <View style={st.adimSerit} onLayout={(e) => (seritYuksekligi.current = e.nativeEvent.layout.height)}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.adimlar}>
            {gruplar.map((g) => {
              const tamam = dolu.has(g.id);
              const sira = g.id === sonraki;
              return (
                <Pressable
                  key={g.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: tamam }}
                  onPress={() => git(g.id)}
                  style={[st.adim, tamam && st.adimTamam, sira && st.adimSira]}
                >
                  {tamam ? <Simge ad="tik" boyut={11} renk={renk.vurgu} kalinlik={2.2} /> : null}
                  <Text style={[st.adimYazi, (tamam || sira) && { color: renk.vurgu }]}>{t.kombin.rolAd[g.id]}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <Text style={st.sonrakiYazi}>
            {sonraki ? t.kombin.siradaki(t.kombin.rolAd[sonraki]) : secili.length >= 2 ? t.kombin.hazir : ''}
          </Text>
        </View>

        {gruplar.map((g) => (
          <View key={g.id} style={{ gap: 10 }} onLayout={(e) => (konumlar.current[g.id] = e.nativeEvent.layout.y)}>
            <Etiket style={{ paddingHorizontal: 24 }} renk={g.id === sonraki ? renk.vurgu : undefined}>{t.kombin.rolAd[g.id]}</Etiket>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.serit}>
              {g.parcalar.map((p) => {
                const sec = secili.includes(p.id);
                return (
                  <Pressable
                    key={p.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: sec }}
                    accessibilityLabel={p.ad}
                    onPress={() => dokun(p)}
                    style={({ pressed }) => [st.karo, sec && st.karoSecili, { opacity: pressed ? 0.8 : p.durum === 'temizlemede' ? 0.5 : 1 }]}
                  >
                    <Image source={{ uri: fotoAdresi(p.foto) }} style={st.karoFoto} contentFit="contain" />
                    <Text style={[st.karoAd, sec && { color: renk.vurgu }]} numberOfLines={1}>{p.ad}</Text>
                    {sec ? (
                      <View style={st.tik}>
                        <Simge ad="tik" boyut={10} renk={renk.zemin} kalinlik={2.4} />
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ))}

        <View style={{ paddingHorizontal: 24, paddingTop: 8 }}>
          <TextInput
            value={ad}
            onChangeText={setAd}
            placeholder={t.kombin.adYer}
            placeholderTextColor={renk.bosNokta}
            style={st.adGirdi}
            accessibilityLabel={t.kombin.adYer}
          />
        </View>
      </ScrollView>

      <View style={[st.butonlar, { paddingBottom: bottom + 16 }]}>
        <Buton yazi={t.kombin.vazgec} tur="ikincil" onPress={() => geriDon()} style={{ flex: 1 }} />
        <Buton yazi={mevcut ? t.kombin.guncelle : t.kombin.kaydet} onPress={kaydetVeKapat} devreDisi={secili.length < 2} style={{ flex: 1.5 }} />
      </View>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  ustSatir: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  ipucu: { position: 'absolute', alignSelf: 'center', top: '46%', fontFamily: yazi.govde, fontSize: 13, color: renk.ikincil },
  adGirdi: { fontFamily: yazi.serif, fontSize: 30, lineHeight: 36, color: renk.metin, padding: 0, borderBottomWidth: 1, borderBottomColor: renk.cizgi, paddingBottom: 8 },
  serit: { paddingHorizontal: 24, gap: 10 },
  adimSerit: { backgroundColor: renk.zemin, paddingVertical: 10, gap: 6, borderBottomWidth: 1, borderBottomColor: renk.cizgi },
  adimlar: { paddingHorizontal: 24, gap: 8 },
  adim: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, minHeight: 34, borderWidth: 1, borderColor: renk.cizgi, borderRadius: 17 },
  adimTamam: { borderColor: renk.cizgiAcik },
  adimSira: { borderColor: renk.vurgu, backgroundColor: 'rgba(201,169,110,0.08)' },
  adimYazi: { fontFamily: yazi.govdeOrta, fontSize: 12, color: renk.ikincil },
  sonrakiYazi: { paddingHorizontal: 24, fontFamily: yazi.govde, fontSize: 12, color: renk.ikincil, minHeight: 16 },
  karo: { width: 96, gap: 6, padding: 6, borderWidth: 1, borderColor: renk.cizgi, borderRadius: 4 },
  karoSecili: { borderColor: renk.vurgu, backgroundColor: 'rgba(201,169,110,0.08)' },
  karoFoto: { width: '100%', height: 84, ...urunGolgesi(4, 6, 0.5) },
  karoAd: { fontFamily: yazi.govdeOrta, fontSize: 11, color: renk.metin },
  tik: { position: 'absolute', top: 6, right: 6, width: 18, height: 18, borderRadius: 9, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  butonlar: { flexDirection: 'row', gap: 12, paddingHorizontal: 24, paddingTop: 12, borderTopWidth: 1, borderTopColor: renk.cizgi, backgroundColor: renk.zemin },
});
