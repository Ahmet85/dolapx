// Akış: davetli grubun paylaşımları. Üye değilse davet koduyla (sahibi kodsuz) katılma ekranı.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AkisKarti } from '@/components/AkisKarti';
import { Buton, Cip, Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { useBasaDonen } from '@/lib/basaDon';
import { akisIste, davetOku, gorulduYaz, katil, kayitDegis, kayitlilar, sahipKodu, uyelikOku, type AkisUyesi, type Gonderi } from '@/lib/akis';
import { renk, yazi } from '@/theme';

export default function Akis() {
  const { t } = useDil();
  const ust = useSafeAreaInsets().top;
  const [ben, setBen] = useState<AkisUyesi | null | undefined>(undefined); // undefined: okunuyor
  const [liste, setListe] = useState<Gonderi[] | null>(null);
  const [dahaVar, setDahaVar] = useState(false);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [hata, setHata] = useState('');
  const [kayit, setKayit] = useState<Gonderi[]>([]);
  const [yalnizKayit, setYalnizKayit] = useState(false);

  const yukle = useCallback(async () => {
    const u = await uyelikOku();
    setKayit(await kayitlilar());
    setBen(u?.uye ?? null);
    if (!u) return setListe(null);
    const r = await akisIste<{ gonderiler: Gonderi[]; dahaVar: boolean; ben: AkisUyesi }>('liste');
    if (r.hata) {
      if (r.hata === 'uye') setBen(null);
      return setHata(t.akis.hata[r.hata]);
    }
    setHata('');
    setBen(r.ben);
    setListe(r.gonderiler);
    setDahaVar(r.dahaVar);
    if (r.gonderiler[0]) gorulduYaz(r.gonderiler[0].zaman);
  }, [t]);

  const kaydirma = useBasaDonen<FlatList>('akis');
  useFocusEffect(useCallback(() => { yukle(); }, [yukle]));

  async function dahaGetir() {
    const son = liste?.[liste.length - 1];
    if (!son || !dahaVar || yukleniyor || yalnizKayit) return;
    setYukleniyor(true);
    const r = await akisIste<{ gonderiler: Gonderi[]; dahaVar: boolean }>('liste', { once: son.zaman });
    setYukleniyor(false);
    if (r.hata) return setHata(t.akis.hata[r.hata]);
    setListe((l) => [...(l ?? []), ...r.gonderiler.filter((g) => !l?.some((x) => x.id === g.id))]);
    setDahaVar(r.dahaVar);
  }

  if (ben === undefined) return <View style={st.ekran} />;
  if (!ben) return <Katilma ust={ust} onKatildi={yukle} />;

  const degistir = (g: Gonderi) => {
    setListe((l) => l?.map((x) => (x.id === g.id ? g : x)) ?? null);
    setKayit((l) => l.map((x) => (x.id === g.id ? g : x)));
  };
  // Kayıtlının güncel sayıları listede varsa oradan
  const gorunen = yalnizKayit ? kayit.map((k) => liste?.find((x) => x.id === k.id) ?? k) : (liste ?? []);

  return (
    <FlatList
      ref={kaydirma}
      style={st.ekran}
      data={gorunen}
      keyExtractor={(g) => g.id}
      contentContainerStyle={{ paddingTop: ust + 16, paddingBottom: 48 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={yukle} tintColor={renk.vurgu} />}
      onEndReached={dahaGetir}
      onEndReachedThreshold={0.6}
      ListHeaderComponent={
        <View style={st.ust}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <View style={{ gap: 6 }}>
              <Etiket renk={renk.vurgu}>{t.akis.etiket}</Etiket>
              <Text style={st.baslik}>{t.sekme.akis}</Text>
            </View>
            <YuvarlakButon etiket={t.akis.grup} onPress={() => router.push('/akis-grup')}>
              <Simge ad="kisi" boyut={18} kalinlik={1.5} />
            </YuvarlakButon>
          </View>
          <Buton yazi={t.akis.paylas} onPress={() => router.push('/akis-paylas')} simge={<Simge ad="arti" boyut={16} renk={renk.zemin} kalinlik={1.8} />} />
          {kayit.length ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Cip yazi={t.akis.hepsi} secili={!yalnizKayit} onPress={() => setYalnizKayit(false)} />
              <Cip yazi={t.akis.kayitlilar} secili={yalnizKayit} onPress={() => setYalnizKayit(true)} />
            </View>
          ) : null}
          {hata ? (
            <Pressable accessibilityRole="button" onPress={yukle}><Text style={[st.not, { color: renk.vurgu }]}>{`${hata} ${t.akis.yeniden}`}</Text></Pressable>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        liste ? (
          <View style={st.bos}>
            <Text style={st.bosBaslik}>{t.akis.bosBaslik}</Text>
            <Text style={[st.not, { textAlign: 'center' }]}>{ben.sahip ? t.akis.bosSahip : t.akis.bosMetin}</Text>
          </View>
        ) : hata ? undefined : <ActivityIndicator color={renk.vurgu} style={{ marginTop: 40 }} />
      }
      ListFooterComponent={yukleniyor ? <ActivityIndicator color={renk.vurgu} /> : undefined}
      renderItem={({ item }) => (
        <AkisKarti g={item} sahip={ben.sahip} kayitli={kayit.some((k) => k.id === item.id)} onDegis={degistir} onKaydet={async () => {
          const yeni = await kayitDegis(item);
          setKayit(yeni);
          if (!yeni.length) setYalnizKayit(false);
        }} onYenile={async () => {
          if (kayit.some((k) => k.id === item.id)) await kayitDegis(item);
          setYalnizKayit(false);
          yukle();
        }} onHata={setHata} />
      )}
    />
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
  ust: { paddingHorizontal: 20, paddingBottom: 26, gap: 18 },
  baslik: { fontFamily: yazi.serif, fontSize: 44, lineHeight: 48, color: renk.metin, letterSpacing: -0.4 },
  giris: { fontFamily: yazi.govde, fontSize: 15, lineHeight: 23, color: renk.metin },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  girdi: { minHeight: 46, borderBottomWidth: 1, borderBottomColor: renk.cizgiAcik, color: renk.metin, fontFamily: yazi.govde, fontSize: 17 },
  bos: { paddingHorizontal: 32, paddingTop: 30, gap: 10, alignItems: 'center' },
  bosBaslik: { fontFamily: yazi.serifItalik, fontSize: 28, color: renk.metin, textAlign: 'center' },
});
