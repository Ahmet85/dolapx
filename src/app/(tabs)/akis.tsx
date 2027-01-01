// Akış: davetli grubun paylaşımları. Üstte kişi şeridi, altında paylaşımlar.
// Üye değilse davet koduyla (sahibi kodsuz) katılma ekranı.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AkisKarti } from '@/components/AkisKarti';
import { AkisYuvarlak } from '@/components/AkisYuvarlak';
import { Buton, Etiket } from '@/components/Ortak';
import { Simge, type SimgeAdi } from '@/components/Simge';
import { useDil } from '@/i18n';
import { useBasaDonen } from '@/lib/basaDon';
import { akisIste, akisYenilikleri, davetOku, gorulduYaz, katil, kisiGorulenOku, sahipKodu, uyelikOku, type AkisUyesi, type Gonderi, type KisiGorulen, type UyeOzeti } from '@/lib/akis';
import { useAkisEylemleri } from '@/lib/akisEylem';
import { renk, yazi } from '@/theme';

interface Sayfa { gonderiler: Gonderi[]; dahaVar: boolean; ben: AkisUyesi }

export default function Akis() {
  const { t } = useDil();
  const ust = useSafeAreaInsets().top;
  const [ben, setBen] = useState<AkisUyesi | null | undefined>(undefined); // undefined: okunuyor
  const [liste, setListe] = useState<Gonderi[] | null>(null);
  const [dahaVar, setDahaVar] = useState(false);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [hata, setHata] = useState('');
  const [uyeler, setUyeler] = useState<UyeOzeti[]>([]);
  const [gorulen, setGorulen] = useState<KisiGorulen>({});
  const [hareket, setHareket] = useState(false);
  const acikListe = useRef<{ liste: Gonderi[]; dahaVar: boolean }>({ liste: [], dahaVar: false });
  useEffect(() => {
    acikListe.current = { liste: liste ?? [], dahaVar };
  }, [liste, dahaVar]);

  const yukle = useCallback(async () => {
    const u = await uyelikOku();
    setBen(u?.uye ?? null);
    if (!u) return setListe(null);
    const [r, k, y, g] = await Promise.all([akisIste<Sayfa>('liste'), akisIste<{ uyeler: UyeOzeti[] }>('uyeler'), akisYenilikleri(), kisiGorulenOku()]);
    if (r.hata) {
      if (r.hata === 'uye') setBen(null);
      return setHata(t.akis.hata[r.hata]);
    }
    // Aşağılara inilmişken yorumdan dönünce liste kısalıp yer kaymasın: eski sayfalar da yenilenir
    const sonu = r.gonderiler[r.gonderiler.length - 1]?.zaman ?? 0;
    const eski = r.dahaVar ? acikListe.current.liste.filter((x) => x.zaman < sonu) : [];
    const e = eski.length ? await akisIste<Sayfa>('liste', { idler: eski.slice(0, 100).map((x) => x.id) }) : null;
    const devami = e && !e.hata ? e.gonderiler : [];
    setHata('');
    setBen(r.ben);
    setListe([...r.gonderiler, ...devami]);
    setDahaVar(devami.length ? acikListe.current.dahaVar || eski.length > 100 : r.dahaVar);
    if (!k.hata) setUyeler(k.uyeler);
    setHareket(y.hareket);
    setGorulen(g);
    if (r.gonderiler[0]) gorulduYaz(r.gonderiler[0].zaman);
  }, [t]);

  const { kayitOku, kart } = useAkisEylemleri(setListe, yukle, setHata);
  const kaydirma = useBasaDonen<FlatList>('akis');
  useFocusEffect(useCallback(() => {
    yukle();
    kayitOku();
    // Uygulamaya geri dönünce de tazelensin
    const a = AppState.addEventListener('change', (d) => { if (d === 'active') yukle(); });
    return () => a.remove();
  }, [yukle, kayitOku]));

  async function dahaGetir() {
    const son = liste?.[liste.length - 1];
    if (!son || !dahaVar || yukleniyor) return;
    setYukleniyor(true);
    const r = await akisIste<Sayfa>('liste', { once: son.zaman });
    setYukleniyor(false);
    if (r.hata) return setHata(t.akis.hata[r.hata]);
    setListe((l) => [...(l ?? []), ...r.gonderiler.filter((g) => !l?.some((x) => x.id === g.id))]);
    setDahaVar(r.dahaVar);
  }

  if (ben === undefined) return <View style={st.ekran} />;
  if (!ben) return <Katilma ust={ust} onKatildi={yukle} />;

  const benimki = uyeler.find((u) => u.id === ben.id);
  const yeniMi = (u: UyeOzeti) => (u.sonZaman ?? 0) > (gorulen[u.id] ?? 0);
  // Görmediklerin önde, sonra son paylaşana göre
  const digerleri = uyeler.filter((u) => u.id !== ben.id && !u.engelli).sort((a, b) => Number(yeniMi(b)) - Number(yeniMi(a)) || (b.sonZaman ?? 0) - (a.sonZaman ?? 0));
  const kisiyeGit = (id: string) => router.push({ pathname: '/akis-uye/[id]', params: { id } });

  return (
    <FlatList
      ref={kaydirma}
      style={st.ekran}
      data={liste ?? []}
      keyExtractor={(g) => g.id}
      contentContainerStyle={{ paddingTop: ust + 10, paddingBottom: 48 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={yukle} tintColor={renk.vurgu} />}
      onEndReached={dahaGetir}
      onEndReachedThreshold={0.6}
      ListHeaderComponent={
        <View style={{ paddingBottom: 18 }}>
          <View style={st.ust}>
            <Pressable accessibilityRole="button" accessibilityLabel={t.akis.yenile} onPress={yukle} style={{ flex: 1 }}>
              <Text style={st.ustBaslik}>{t.sekme.akis}</Text>
            </Pressable>
            <UstSimge ad="arti" etiket={t.akis.paylas} onPress={() => router.push('/akis-paylas')} />
            <UstSimge ad="kalp" etiket={t.akis.hareketler} nokta={hareket} onPress={() => router.push('/akis-hareket')} />
            <UstSimge ad="kisi" etiket={t.akis.grup} onPress={() => router.push('/akis-grup')} />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.serit}>
            <Kisi ad={t.akis.sen} harf={ben.ad} son={benimki?.son} arti={!benimki?.son} onPress={() => (benimki?.son ? kisiyeGit(ben.id) : router.push('/akis-paylas'))} />
            {digerleri.map((u) => <Kisi key={u.id} ad={u.ad} harf={u.ad} son={u.son} yeni={yeniMi(u)} onPress={() => kisiyeGit(u.id)} />)}
            {ben.sahip ? <Kisi ad={t.akis.davetKisa} harf="" onPress={() => router.push('/akis-grup')} /> : null}
          </ScrollView>
          {hata ? (
            <Pressable accessibilityRole="button" onPress={yukle} style={{ paddingHorizontal: 20, paddingTop: 16 }}><Text style={[st.not, { color: renk.vurgu }]}>{`${hata} ${t.akis.yeniden}`}</Text></Pressable>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        liste ? (
          <View style={st.bos}>
            <Text style={st.bosBaslik}>{t.akis.bosBaslik}</Text>
            <Text style={[st.not, { textAlign: 'center' }]}>{ben.sahip ? t.akis.bosSahip : t.akis.bosMetin}</Text>
            <Buton yazi={t.akis.paylas} onPress={() => router.push('/akis-paylas')} simge={<Simge ad="arti" boyut={16} renk={renk.zemin} kalinlik={1.8} />} style={{ alignSelf: 'stretch', marginTop: 12 }} />
          </View>
        ) : hata ? undefined : <ActivityIndicator color={renk.vurgu} style={{ marginTop: 40 }} />
      }
      ListFooterComponent={yukleniyor ? <ActivityIndicator color={renk.vurgu} /> : undefined}
      renderItem={({ item }) => <AkisKarti {...kart(item)} sahip={ben.sahip} son={uyeler.find((u) => u.id === item.uye)?.son} />}
    />
  );
}

function UstSimge({ ad, etiket, nokta, onPress }: { ad: SimgeAdi; etiket: string; nokta?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={etiket} onPress={onPress} style={({ pressed }) => [st.ustSimge, { opacity: pressed ? 0.6 : 1 }]}>
      <Simge ad={ad} boyut={25} renk={renk.metin} />
      {nokta ? <View style={st.nokta} /> : null}
    </Pressable>
  );
}

function Kisi({ ad, harf, son, yeni, arti, onPress }: { ad: string; harf: string; son?: string | null; yeni?: boolean; arti?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={ad} onPress={onPress} style={({ pressed }) => [st.kisi, { opacity: pressed ? 0.7 : 1 }]}>
      <AkisYuvarlak ad={harf} son={son} boyut={68} yeni={yeni} arti={arti} />
      <Text numberOfLines={1} style={[st.kisiAd, yeni ? { color: renk.metin } : null]}>{ad}</Text>
    </Pressable>
  );
}

function Katilma({ ust, onKatildi }: { ust: number; onKatildi: () => void }) {
  const { t } = useDil();
  const [ad, setAd] = useState('');
  const [kod, setKod] = useState('');
  const [kurabilir, setKurabilir] = useState(false);
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState('');

  useFocusEffect(useCallback(() => {
    Promise.all([davetOku(), sahipKodu()]).then(([d, s]) => {
      if (d) setKod((k) => k || d);
      setKurabilir(!!s);
    });
  }, []));

  const sahipMi = kurabilir && !kod.trim();
  async function gir() {
    if (ad.trim().length < 2) return setHata(t.akis.hata.ad);
    if (!sahipMi && !kod.trim()) return setHata(t.akis.hata.davet);
    setBekliyor(true);
    const h = await katil(ad.trim(), sahipMi ? null : (kod.match(/davet=([\w-]+)/)?.[1] ?? kod));
    setBekliyor(false);
    if (h) return setHata(t.akis.hata[h]);
    onKatildi();
  }

  return (
    <FlatList
      style={st.ekran}
      data={[]}
      renderItem={() => null}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingTop: ust + 16, paddingHorizontal: 24, paddingBottom: 48 }}
      ListHeaderComponent={
        <View style={{ gap: 22 }}>
          <View style={{ gap: 6 }}>
            <Etiket renk={renk.vurgu}>{t.akis.etiket}</Etiket>
            <Text style={st.baslik}>{t.sekme.akis}</Text>
          </View>
          <Text style={st.giris}>{t.akis.giris}</Text>
          <View style={{ gap: 6 }}>
            <Etiket>{t.akis.adin}</Etiket>
            <TextInput value={ad} onChangeText={setAd} maxLength={24} placeholder={t.akis.adYer} placeholderTextColor={renk.soluk} style={st.girdi} accessibilityLabel={t.akis.adin} autoCorrect={false} />
          </View>
          <View style={{ gap: 6 }}>
            <Etiket>{t.akis.kod}</Etiket>
            <TextInput value={kod} onChangeText={setKod} maxLength={120} placeholder="XXXXX-XXXXX" placeholderTextColor={renk.soluk} style={st.girdi} accessibilityLabel={t.akis.kod} autoCapitalize="characters" autoCorrect={false} />
            {kurabilir ? <Text style={st.not}>{t.akis.kurNot}</Text> : null}
          </View>
          <Buton yazi={bekliyor ? t.akis.bekle : sahipMi ? t.akis.grubuKur : t.akis.katil} onPress={gir} devreDisi={bekliyor} />
          {hata ? <Text style={[st.not, { color: renk.vurgu }]}>{hata}</Text> : null}
          <Text style={st.not}>{t.akis.gizlilik}</Text>
        </View>
      }
    />
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  ust: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 10, paddingBottom: 12 },
  ustBaslik: { fontFamily: yazi.serif, fontSize: 36, lineHeight: 44, color: renk.metin, letterSpacing: -0.4 },
  ustSimge: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  nokta: { position: 'absolute', top: 9, right: 8, width: 9, height: 9, borderRadius: 5, backgroundColor: renk.vurgu, borderWidth: 1.5, borderColor: renk.zemin },
  serit: { paddingHorizontal: 14, gap: 4 },
  kisi: { width: 80, alignItems: 'center', gap: 6, paddingTop: 2 },
  kisiAd: { fontFamily: yazi.govde, fontSize: 11, color: renk.ikincil, maxWidth: 76 },
  baslik: { fontFamily: yazi.serif, fontSize: 44, lineHeight: 48, color: renk.metin, letterSpacing: -0.4 },
  giris: { fontFamily: yazi.govde, fontSize: 15, lineHeight: 23, color: renk.metin },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  girdi: { minHeight: 46, borderBottomWidth: 1, borderBottomColor: renk.cizgiAcik, color: renk.metin, fontFamily: yazi.govde, fontSize: 17 },
  bos: { paddingHorizontal: 32, paddingTop: 30, gap: 10, alignItems: 'center' },
  bosBaslik: { fontFamily: yazi.serifItalik, fontSize: 28, color: renk.metin, textAlign: 'center' },
});
