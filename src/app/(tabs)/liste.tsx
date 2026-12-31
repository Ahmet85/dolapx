// Alışveriş listesi: azalan bakım ürünleri, seçilen kıyafet önerileri ve elle yazılanlar. "Aldım" deyince düşer.
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IndirimKarti } from '@/components/IndirimKarti';
import { MagazaDugmeleri } from '@/components/MagazaDugmeleri';
import { Buton, Etiket } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { APP_NAME } from '@/config';
import { useDil } from '@/i18n';
import { baglantiVarMi } from '@/lib/baglanti';
import { alindi, bakimAramaSozu, bakimMagazalari, profilinListesi, urunAdi, type BakimVerisi, type ListeOgesi } from '@/lib/bakim';
import { useBasaDonen } from '@/lib/basaDon';
import { bakimDegistir, useBakim, yeniKimlik } from '@/lib/bakimDurum';
import { giydirDestekleniyor } from '@/lib/banaGiydir';
import { fotoyuSil } from '@/lib/fotoDepo';
import { gunAnahtari } from '@/lib/gardirop';
import { listeKimligi } from '@/lib/giydirilen';
import { ihtiyacAdi, magazaSozu } from '@/lib/ihtiyac';
import { bedenBul, bedenYazisi } from '@/lib/olcu';
import { useProfil } from '@/lib/profil';
import { kose, renk, yazi } from '@/theme';

export default function Liste() {
  const { t, dil } = useDil();
  const { urunler, liste, hazir } = useBakim();
  const { cinsiyet, olculer } = useProfil();
  const { top } = useSafeAreaInsets();
  const kaydirma = useBasaDonen<ScrollViewInstance>('liste');
  const [yeni, setYeni] = useState('');
  const [acikId, setAcikId] = useState<string | null>(null);
  const [bakimAcik, setBakimAcik] = useState(false);
  const [son, setSon] = useState<{ ad: string; onceki: BakimVerisi; oge: ListeOgesi } | null>(null);

  const satirlar = profilinListesi({ urunler, liste }, cinsiyet).flatMap((o) => {
    const u = o.bakimId ? urunler.find((x) => x.id === o.bakimId) : undefined;
    if (o.bakimId && !u) return [];
    const ad = u ? urunAdi(u, dil) : o.parca ? ihtiyacAdi(o.parca, dil) : (o.ad ?? '');
    const marka = u?.tur ? u.ad : undefined;
    const beden = o.parca && bedenBul(o.parca, olculer, cinsiyet);
    const magazalar = o.parca ? [] : bakimMagazalari(u ? bakimAramaSozu(u, cinsiyet) : ad);
    return [{ o, ad, alt: [beden ? `${t.olcu.bedenin}: ${bedenYazisi(beden)}` : undefined, marka, o.magaza, o.parca ? o.ad : undefined, u && u.durum !== 'var' ? t.bakim.durum[u.durum] : undefined].filter(Boolean).join(' · '), magazalar }];
  });
  const bolumler = [
    { ad: t.liste.kiyafet, satirlar: satirlar.filter((s) => s.o.parca) },
    { ad: t.liste.diger, satirlar: satirlar.filter((s) => !s.o.bakimId && !s.o.parca) },
  ].filter((b) => b.satirlar.length);
  const bakimlar = satirlar.filter((s) => s.o.bakimId);

  const al = (o: ListeOgesi, ad: string) => {
    setSon({ ad, onceki: { urunler, liste }, oge: o });
    bakimDegistir((v) => alindi(v, o.id, gunAnahtari(new Date())));
  };
  const cikar = (o: ListeOgesi) => {
    setSon(null); // "Geri al" yalnız son alınanı geri getirsin
    fotoyuSil(o.foto);
    bakimDegistir((v) => ({ ...v, liste: v.liste.filter((x) => x.id !== o.id) }));
  };
  const dolabaEkle = (p: NonNullable<ListeOgesi['parca']>, alinan: string) => {
    fotoyuSil(son?.oge.foto); // artık geri alınamaz
    setSon(null);
    router.push({ pathname: '/parca-ekle', params: { alinan, kategori: p.kategori, tur: p.altKategori, ...(p.renk ? { renk: p.renk } : {}), ...(p.kumas ? { kumas: p.kumas } : {}) } });
  };
  const ekle = () => {
    const ad = yeni.trim();
    if (!ad) return;
    if (baglantiVarMi(ad)) {
      setYeni('');
      setSon(null);
      return router.push({ pathname: '/yakisir', params: { metin: ad } });
    }
    bakimDegistir((v) => ({ ...v, liste: [...v.liste, { id: yeniKimlik(), ad }] }));
    setYeni('');
    setSon(null);
  };

  const satirCiz = ({ o, ad, alt, magazalar }: (typeof satirlar)[number]) => {
    const acik = acikId === o.id;
    return (
      <View key={o.id} style={st.satir}>
        <View style={st.satirUst}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${ad}: ${t.liste.aldim}`} onPress={() => al(o, ad)} hitSlop={8} style={({ pressed }) => [st.kutu, pressed && { backgroundColor: renk.vurgu }]}>
            <Simge ad="tik" boyut={14} renk={renk.vurgu} kalinlik={2} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: acik }} accessibilityLabel={ad} onPress={() => setAcikId(acik ? null : o.id)} style={st.satirAdi}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={st.ad}>{ad}</Text>
              {alt ? <Text style={st.not}>{alt}</Text> : null}
            </View>
            <Etiket boyut={10} renk={acik ? renk.vurgu : undefined}>{t.liste.magaza}</Etiket>
          </Pressable>
        </View>
        {acik ? (
          <View style={{ gap: 8 }}>
            {giydirDestekleniyor && o.parca ? <Buton yazi={t.giydir.ac} onPress={() => router.push({ pathname: '/giydir/[id]', params: { id: o.id } })} /> : null}
            {giydirDestekleniyor && o.parca ? <Buton yazi={t.uzerimde.birlikte} tur="ikincil" onPress={() => router.push({ pathname: '/uzerimde', params: { parcalar: listeKimligi(o.id) } })} /> : null}
            {o.adres ? <Buton yazi={t.liste.urunuAc} tur="ikincil" onPress={() => Linking.openURL(o.adres!)} /> : null}
            {o.parca ? <MagazaDugmeleri parca={o.parca} soz={magazaSozu(o.parca, cinsiyet)} ad={ad} /> : (
            <View style={st.magazalar}>
              {magazalar.map((m) => (
                <Pressable key={m.ad} accessibilityRole="link" accessibilityLabel={`${m.ad}: ${ad}`} onPress={() => Linking.openURL(m.adres)} style={({ pressed }) => [st.magaza, { opacity: pressed ? 0.7 : 1 }]}>
                  <Text style={st.magazaYazi}>{m.ad}</Text>
                </Pressable>
              ))}
            </View>
            )}
            <Pressable accessibilityRole="button" onPress={() => cikar(o)} style={st.bag}><Etiket boyut={10}>{t.liste.cikar}</Etiket></Pressable>
          </View>
        ) : null}
      </View>
    );
  };

  return (
      <ScrollView ref={kaydirma} style={st.ekran} contentContainerStyle={[st.icerik, { paddingTop: top + 16 }]} keyboardShouldPersistTaps="handled">
        <View style={st.logoSatir}><Text style={st.logo}>{APP_NAME.toUpperCase()}</Text></View>
        <View style={{ gap: 8 }}>
          <Text style={st.baslik}>{t.liste.baslik}</Text>
          <Text style={st.not}>{satirlar.length ? t.liste.giris : t.liste.bos}</Text>
        </View>

        <View style={st.yazSatir}>
          <TextInput value={yeni} onChangeText={setYeni} onSubmitEditing={ekle} placeholder={t.liste.yaz} placeholderTextColor={renk.soluk} style={st.girdi} returnKeyType="done" accessibilityLabel={t.liste.yaz} />
          <Pressable accessibilityRole="button" accessibilityLabel={t.liste.ekle} onPress={ekle} style={st.artiButon}>
            <Simge ad="arti" boyut={18} renk={yeni.trim() ? renk.vurgu : renk.soluk} />
          </Pressable>
        </View>

        <Pressable accessibilityRole="link" onPress={() => router.push('/yakisir')} style={st.bag}><Etiket renk={renk.vurgu}>{`${t.yakisir.bag} ›`}</Etiket></Pressable>

        <IndirimKarti />

        {son ? (
          <View style={st.son}>
            <Text style={st.sonYazi}>{t.liste.alindi(son.ad)}</Text>
            <View style={st.sonDugmeler}>
              {son.oge.parca ? (
                <Pressable accessibilityRole="button" onPress={() => dolabaEkle(son.oge.parca!, son.oge.id)} style={st.bag}><Etiket renk={renk.vurgu} boyut={10}>{t.liste.dolabaEkle}</Etiket></Pressable>
              ) : null}
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  const { oge, onceki } = son;
                  const urun = onceki.urunler.find((x) => x.id === oge.bakimId);
                  // Yalnız düşen kayıt geri konur: arada eklenenler silinmesin
                  bakimDegistir((v) => ({ urunler: urun ? v.urunler.map((x) => (x.id === urun.id ? urun : x)) : v.urunler, liste: v.liste.some((x) => x.id === oge.id) ? v.liste : [...v.liste, oge] }));
                  setSon(null);
                }}
                style={st.bag}
              >
                <Etiket boyut={10}>{t.liste.geriAl}</Etiket>
              </Pressable>
            </View>
          </View>
        ) : null}

        {bolumler.map((b) => (
          <View key={b.ad}>
            <Etiket renk={renk.vurgu}>{b.ad}</Etiket>
            {b.satirlar.map(satirCiz)}
          </View>
        ))}
        {hazir ? (
          <View>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: bakimAcik }} accessibilityLabel={`${t.liste.bakim}: ${bakimlar.length}`} onPress={() => setBakimAcik(!bakimAcik)} style={({ pressed }) => [st.acilir, { opacity: pressed ? 0.7 : 1 }]}>
              <Etiket renk={renk.vurgu} style={{ flex: 1 }}>{bakimlar.length ? `${t.liste.bakim} · ${bakimlar.length}` : t.liste.bakim}</Etiket>
              <View style={{ transform: [{ rotate: bakimAcik ? '90deg' : '-90deg' }] }}><Simge ad="geri" boyut={16} renk={renk.vurgu} kalinlik={1.6} /></View>
            </Pressable>
            {bakimAcik ? (
              <>
                {bakimlar.length ? bakimlar.map(satirCiz) : <Text style={[st.not, { paddingTop: 14 }]}>{t.liste.bakimBos}</Text>}
                <Pressable accessibilityRole="link" onPress={() => { setSon(null); router.navigate('/bakim'); }} style={[st.bag, { marginTop: 12 }]}><Etiket boyut={10} renk={renk.vurgu}>{`${t.liste.bakimaGit} ›`}</Etiket></Pressable>
              </>
            ) : null}
          </View>
        ) : null}
        {satirlar.length ? <Text style={st.not}>{t.liste.not}</Text> : null}
      </ScrollView>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, paddingBottom: 60, gap: 24 },
  logoSatir: { minHeight: 44, justifyContent: 'center' },
  logo: { fontFamily: yazi.serifKalin, fontSize: 20, letterSpacing: 6.4, color: renk.vurgu },
  baslik: { fontFamily: yazi.serif, fontSize: 44, lineHeight: 48, color: renk.metin, letterSpacing: -0.4 },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  yazSatir: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  girdi: { flex: 1, minHeight: 44, borderBottomWidth: 1, borderBottomColor: renk.cizgiAcik, color: renk.metin, fontFamily: yazi.govde, fontSize: 16 },
  artiButon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  son: { borderLeftWidth: 2, borderLeftColor: renk.vurgu, paddingLeft: 12, gap: 4 },
  sonYazi: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 20, color: renk.metin },
  sonDugmeler: { flexDirection: 'row', gap: 22 },
  bag: { minHeight: 36, justifyContent: 'center', alignSelf: 'flex-start' },
  satir: { paddingVertical: 14, gap: 12, borderBottomWidth: 1, borderBottomColor: renk.cizgi },
  satirUst: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  acilir: { flexDirection: 'row', alignItems: 'center', minHeight: 50, paddingHorizontal: 16, borderWidth: 1, borderColor: renk.cizgiAcik, borderRadius: kose.buton },
  kutu: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  satirAdi: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40 },
  ad: { fontFamily: yazi.serif, fontSize: 22, lineHeight: 26, color: renk.metin },
  magazalar: { flexDirection: 'row', gap: 8 },
  magaza: { flex: 1, minHeight: 44, borderRadius: kose.kart, borderWidth: 1, borderColor: renk.cizgiAcik, alignItems: 'center', justifyContent: 'center' },
  magazaYazi: { fontFamily: yazi.govdeOrta, fontSize: 12, color: renk.metin },
});
