// Gardırop: selam, başlık, kategori sekmeleri, vitrin kartları ızgarası, arama, filtre ve + butonu.
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useState } from 'react';
import { type FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GununKombini } from '@/components/GununKombini';
import { IhtiyacSatiri } from '@/components/IhtiyacSatiri';
import { TrendSatiri } from '@/components/TrendSatiri';
import { ListeButonu } from '@/components/ListeButonu';
import { Buton, Cip, Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { SiralanirIzgara } from '@/components/SiralanirIzgara';
import { APP_NAME } from '@/config';
import { useDil } from '@/i18n';
import { useBasaDonen } from '@/lib/basaDon';
import { siraKaydet } from '@/lib/gezinti';
import { DESENLER, KUMASLAR, MEVSIMLER, RENKLER, secenekAdi } from '@/lib/etiketler';
import { useGardirop } from '@/lib/gardirop';
import { altKategoriBul, kategorileriSirala } from '@/lib/kategoriler';
import { useProfil } from '@/lib/profil';
import { renk, yazi } from '@/theme';

function selam(t: ReturnType<typeof useDil>['t']): string {
  const s = new Date().getHours();
  if (s >= 5 && s < 12) return t.selam.sabah;
  if (s >= 12 && s < 18) return t.selam.oglen;
  if (s >= 18 && s < 23) return t.selam.aksam;
  return t.selam.gece;
}

type Siralama = 'benim' | 'yeni' | 'azGiyilen' | 'cokGiyilen' | 'unutulan';
const SIRALAMALAR: Siralama[] = ['benim', 'yeni', 'azGiyilen', 'cokGiyilen', 'unutulan'];

/** Elle sıralama kullanıldı mı (ipucu gizlenir) ve Alt sekmesi elle dizildi mi (eşofmanlar artık kendiliğinden sona atılmaz)? */
const SIRA_ANAHTARI = 'dolapx.elleSira';
interface ElleSira { kullanildi?: boolean; alt?: boolean }

// Türkçe büyük/küçük harfe duyarsız arama.
function kucult(m: string) {
  return m.replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase();
}

export default function Gardirop() {
  const { t, dil, buyuk } = useDil();
  const { parcalar, hazir, sirala } = useGardirop();
  const { cinsiyet, tesettur } = useProfil();
  const ust = useSafeAreaInsets().top;
  const izgara = useBasaDonen<FlatList>('index');
  const [secili, setSecili] = useState<string>('tumu');
  const [aramaAcik, setAramaAcik] = useState(false);
  const [arama, setArama] = useState('');
  const [filtreAcik, setFiltreAcik] = useState(false);
  const [renkF, setRenkF] = useState<string[]>([]);
  const [mevsimF, setMevsimF] = useState<string[]>([]);
  const [resmiyetF, setResmiyetF] = useState<number[]>([]);
  const [durumF, setDurumF] = useState<'hepsi' | 'dolapta' | 'temizlemede'>('hepsi');
  const [siralama, setSiralama] = useState<Siralama>('benim');
  const [elle, setElle] = useState<ElleSira | null>(null);
  useEffect(() => {
    AsyncStorage.getItem(SIRA_ANAHTARI)
      .then((v) => setElle(v ? (JSON.parse(v) as ElleSira) : {}))
      .catch(() => setElle({}));
  }, []);
  const aktifFiltre = renkF.length + mevsimF.length + resmiyetF.length + (durumF !== 'hepsi' ? 1 : 0) + (siralama !== 'benim' ? 1 : 0);
  const filtreTemizle = () => {
    setRenkF([]);
    setMevsimF([]);
    setResmiyetF([]);
    setDurumF('hepsi');
    setSiralama('benim');
  };
  const degistir = <T,>(liste: T[], x: T) => (liste.includes(x) ? liste.filter((y) => y !== x) : [...liste, x]);
  // Yalnızca gardıropta bulunan renkler filtrede görünür
  const varOlanRenkler = useMemo(() => RENKLER.filter((r) => parcalar.some((p) => p.renk === r.id || p.ikinciRenk === r.id)), [parcalar]);

  const kategoriler = useMemo(() => kategorileriSirala(cinsiyet, tesettur), [cinsiyet, tesettur]);
  // Yalnızca içinde parça olan kategoriler sekmede görünür.
  const doluKategoriler = useMemo(
    () => kategoriler.filter((k) => parcalar.some((p) => p.kategori === k.id)),
    [kategoriler, parcalar],
  );
  const aktif = secili === 'tumu' || doluKategoriler.some((k) => k.id === secili) ? secili : 'tumu';

  const gorunen = useMemo(() => {
    const q = kucult(arama.trim());
    const liste = parcalar.filter((p) => {
      if (aktif !== 'tumu' && p.kategori !== aktif) return false;
      if (renkF.length && !renkF.some((r) => r === p.renk || r === p.ikinciRenk)) return false;
      if (mevsimF.length && p.mevsimler.length > 0 && p.mevsimler.length < 4 && !mevsimF.some((m) => p.mevsimler.includes(m))) return false;
      if (resmiyetF.length && !resmiyetF.includes(p.resmiyet)) return false;
      if (durumF !== 'hepsi' && p.durum !== durumF) return false;
      if (!q) return true;
      const alt = altKategoriBul(p.kategori, p.altKategori)?.ad[dil] ?? '';
      const metin = [p.ad, p.marka, alt, secenekAdi(RENKLER, p.renk, dil), secenekAdi(RENKLER, p.ikinciRenk, dil), secenekAdi(KUMASLAR, p.kumas, dil), secenekAdi(DESENLER, p.desen, dil)]
        .filter(Boolean)
        .join(' ');
      return kucult(metin).includes(q);
    });
    const zaman = (iso?: string) => (iso ? Date.parse(iso) : 0);
    if (siralama === 'yeni') liste.sort((a, b) => zaman(b.eklenme) - zaman(a.eklenme));
    else if (siralama === 'azGiyilen') liste.sort((a, b) => a.giyilmeSayisi - b.giyilmeSayisi);
    else if (siralama === 'cokGiyilen') liste.sort((a, b) => b.giyilmeSayisi - a.giyilmeSayisi);
    else if (siralama === 'unutulan') liste.sort((a, b) => zaman(a.sonGiyilme) - zaman(b.sonGiyilme));
    // Kullanıcı kendi dizene kadar Alt sekmesinde önce pantolon ve jean, en altta eşofman altları
    if (aktif === 'alt' && siralama === 'benim' && !elle?.alt) liste.sort((a, b) => Number(a.altKategori === 'esofman') - Number(b.altKategori === 'esofman'));
    return liste;
  }, [parcalar, aktif, arama, dil, renkF, mevsimF, resmiyetF, durumF, siralama, elle]);

  const elleDiz = (idler: string[]) => {
    sirala(idler);
    const yeni = { kullanildi: true, alt: elle?.alt || aktif === 'alt' };
    setElle(yeni);
    AsyncStorage.setItem(SIRA_ANAHTARI, JSON.stringify(yeni)).catch(() => {});
  };
  const ipucu = elle && !elle.kullanildi && siralama === 'benim' && !arama.trim() && gorunen.length > 1 ? <Text style={st.ipucu}>{t.filtre.siraIpucu}</Text> : null;

  const sekmeler = [{ id: 'tumu', ad: t.gardirop.tumu }, ...doluKategoriler.map((k) => ({ id: k.id, ad: k.kisa[dil] }))];
  const bos = hazir && parcalar.length === 0;
  // Sekme, filtre ya da sıralama değişince liste baştan kurulur: hep en üstten başlar
  const listeAnahtari = [aktif, renkF, mevsimF, resmiyetF, durumF, siralama].join('|');

  return (
    <View style={st.ekran}>
      <View style={[st.ust, { paddingTop: ust + 16 }]}>
        <View style={st.ustSatir}>
          <Text style={st.logo}>{APP_NAME.toUpperCase()}</Text>
          {!bos ? (
            <View style={st.ustButonlar}>
            <ListeButonu />
            <YuvarlakButon etiket={t.filtre.baslik} onPress={() => setFiltreAcik(!filtreAcik)} style={filtreAcik ? { borderColor: renk.vurgu } : undefined}>
              <Simge ad="filtre" boyut={18} renk={filtreAcik || aktifFiltre ? renk.vurgu : undefined} />
              {aktifFiltre ? <View style={st.rozetNokta} /> : null}
            </YuvarlakButon>
            <YuvarlakButon
              etiket={t.gardirop.ara}
              onPress={() => {
                if (aramaAcik) setArama('');
                setAramaAcik(!aramaAcik);
              }}
            >
              <Simge ad={aramaAcik ? 'kapat' : 'ara'} boyut={18} />
            </YuvarlakButon>
            </View>
          ) : null}
        </View>
        <View style={{ gap: 6 }}>
          <Etiket boyut={11}>{selam(t)}</Etiket>
          <Text style={st.baslik}>{t.gardirop.baslik}</Text>
          <View style={st.sayacSatir}>
            <Text style={st.sayac}>{t.gardirop.sayac(parcalar.length, doluKategoriler.length)}</Text>
            {parcalar.length ? (
              <Pressable accessibilityRole="link" onPress={() => router.push('/analiz')} hitSlop={10} style={st.analizBag}>
                <Etiket renk={renk.vurgu} boyut={10}>{t.analiz.etiket}</Etiket>
                <View style={{ transform: [{ scaleX: -1 }] }}><Simge ad="geri" boyut={11} renk={renk.vurgu} kalinlik={1.8} /></View>
              </Pressable>
            ) : null}
          </View>
        </View>
        {aramaAcik ? (
          <TextInput
            autoFocus
            value={arama}
            onChangeText={setArama}
            placeholder={t.gardirop.araYer}
            placeholderTextColor={renk.soluk}
            style={st.arama}
            returnKeyType="search"
            accessibilityLabel={t.gardirop.ara}
          />
        ) : null}
        {filtreAcik && !bos ? (
          <View style={st.filtre}>
            {varOlanRenkler.length ? (
              <FiltreSatiri baslik={t.filtre.renk}>
                {varOlanRenkler.map((r) => (
                  <Cip key={r.id} yazi={r.ad[dil]} renkNoktasi={r.hex} secili={renkF.includes(r.id)} onPress={() => setRenkF(degistir(renkF, r.id))} />
                ))}
              </FiltreSatiri>
            ) : null}
            <FiltreSatiri baslik={t.filtre.mevsim}>
              {MEVSIMLER.map((m) => (
                <Cip key={m.id} yazi={m.ad[dil]} secili={mevsimF.includes(m.id)} onPress={() => setMevsimF(degistir(mevsimF, m.id))} />
              ))}
            </FiltreSatiri>
            <FiltreSatiri baslik={t.filtre.resmiyet}>
              {t.alan.resmiyetAd.map((ad, i) => (
                <Cip key={ad} yazi={ad} secili={resmiyetF.includes(i + 1)} onPress={() => setResmiyetF(degistir(resmiyetF, i + 1))} />
              ))}
            </FiltreSatiri>
            <FiltreSatiri baslik={t.filtre.durum}>
              {(['dolapta', 'temizlemede'] as const).map((d) => (
                <Cip key={d} yazi={t.filtre[d]} secili={durumF === d} onPress={() => setDurumF(durumF === d ? 'hepsi' : d)} />
              ))}
            </FiltreSatiri>
            <FiltreSatiri baslik={t.filtre.sirala}>
              {SIRALAMALAR.map((s) => (
                <Cip key={s} yazi={t.filtre.siralama[s]} secili={siralama === s} onPress={() => setSiralama(s)} />
              ))}
            </FiltreSatiri>
            <View style={st.filtreAlt}>
              <Text style={st.sayac}>{t.filtre.sonuc(gorunen.length)}</Text>
              {aktifFiltre ? (
                <Pressable accessibilityRole="button" onPress={filtreTemizle} hitSlop={8}>
                  <Etiket renk={renk.vurgu}>{t.filtre.temizle}</Etiket>
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}
      </View>

      {bos ? (
        <View style={st.bos}>
          <Simge ad="aski" boyut={44} renk={renk.vurgu} kalinlik={1} />
          <Text style={st.bosBaslik}>{t.gardirop.bosBaslik}</Text>
          <Text style={st.bosMetin}>{t.gardirop.bosMetin}</Text>
          <Buton yazi={t.gardirop.bosButon} onPress={() => router.push('/parca-ekle')} style={{ alignSelf: 'stretch', marginTop: 12 }} />
        </View>
      ) : (
        <>
          <View style={st.sekmeCizgi}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.sekmeler} accessibilityRole="tablist">
              {sekmeler.map((k) => {
                const sec = k.id === aktif;
                return (
                  <Pressable
                    key={k.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: sec }}
                    onPress={() => setSecili(k.id)}
                    style={[st.sekme, { borderBottomColor: sec ? renk.vurgu : 'transparent' }]}
                  >
                    <Text style={[st.sekmeYazi, { color: sec ? renk.metin : renk.soluk }]}>{buyuk(k.ad)}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
          <SiralanirIzgara
            key={listeAnahtari}
            listeRef={izgara}
            veri={gorunen}
            siralanir={siralama === 'benim'}
            onSirala={elleDiz}
            onAc={(p) => {
              siraKaydet('parca', gorunen.map((x) => x.id));
              router.push({ pathname: '/parca/[id]', params: { id: p.id } });
            }}
            stil={st.izgara}
            ust={
              <View>
                {arama.trim() || aktifFiltre ? null
                  : aktif === 'tumu' ? <><GununKombini /><TrendSatiri /><IhtiyacSatiri /></>
                  : aktif === 'parfum' ? <TrendSatiri yalnizParfum />
                  : null}
                {ipucu}
              </View>
            }
            bos={<Text style={st.sonucYok}>{t.gardirop.sonucYok}</Text>}
          />
        </>
      )}

      {!bos ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.gardirop.ekle}
          onPress={() => router.push('/parca-ekle')}
          style={({ pressed }) => [st.ekle, { opacity: pressed ? 0.85 : 1 }]}
        >
          <Simge ad="arti" renk={renk.zemin} kalinlik={1.6} />
        </Pressable>
      ) : null}
    </View>
  );
}

function FiltreSatiri({ baslik, children }: { baslik: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Etiket>{baslik}</Etiket>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 24 }}>
        {children}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  ust: { paddingHorizontal: 24, gap: 22 },
  ustButonlar: { flexDirection: 'row', gap: 10 },
  rozetNokta: { position: 'absolute', top: 8, right: 8, width: 7, height: 7, borderRadius: 4, backgroundColor: renk.vurgu },
  filtre: { gap: 16, paddingTop: 4 },
  filtreAlt: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ustSatir: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  logo: { fontFamily: yazi.serifKalin, fontSize: 20, letterSpacing: 6.4, color: renk.vurgu },
  baslik: { fontFamily: yazi.serif, fontSize: 46, lineHeight: 50, color: renk.metin, letterSpacing: -0.4 },
  sayac: { fontFamily: yazi.govde, fontSize: 13, color: renk.ikincil },
  sayacSatir: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  analizBag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  arama: {
    height: 44,
    borderBottomWidth: 1,
    borderBottomColor: renk.cizgiAcik,
    color: renk.metin,
    fontFamily: yazi.govde,
    fontSize: 15,
  },
  sekmeCizgi: { borderBottomWidth: 1, borderBottomColor: renk.cizgi, marginTop: 24 },
  sekmeler: { paddingHorizontal: 24, gap: 22 },
  sekme: { height: 44, justifyContent: 'center', borderBottomWidth: 1, marginBottom: -1 },
  sekmeYazi: { fontFamily: yazi.govdeYari, fontSize: 12, letterSpacing: 1.7 },
  izgara: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 120, gap: 20 },
  ipucu: { fontFamily: yazi.govde, fontSize: 12, color: renk.soluk, textAlign: 'center' },
  sonucYok: { fontFamily: yazi.govde, fontSize: 14, color: renk.ikincil, textAlign: 'center', marginTop: 40 },
  ekle: {
    position: 'absolute',
    right: 24,
    bottom: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: renk.vurgu,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: renk.vurgu,
    shadowOpacity: 0.25,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 10 },
  },
  bos: { flex: 1, paddingHorizontal: 32, alignItems: 'center', justifyContent: 'center', gap: 12, paddingBottom: 60 },
  bosBaslik: { fontFamily: yazi.serifItalik, fontSize: 30, color: renk.metin, textAlign: 'center', marginTop: 8 },
  bosMetin: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 21, color: renk.ikincil, textAlign: 'center' },
});
