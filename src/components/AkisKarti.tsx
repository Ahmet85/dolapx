// Akış'taki bir paylaşım: kim, resim, beğeni / yorum / kaydet, beğenenler, not, son yorum, "Kendi dolabımla kur".
// Resme iki kez dokununca beğenilir, bir kez dokununca parçaların adları çıkar.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useDil } from '@/i18n';
import { akisGorselAdresi, akisIste, gecenSure, kendiDolabimla, type Gonderi } from '@/lib/akis';
import { useGardirop } from '@/lib/gardirop';
import { sor } from '@/lib/sor';
import { renk, ustuZemin, yazi } from '@/theme';
import { AkisYuvarlak } from './AkisYuvarlak';
import { Buton } from './Ortak';
import { Simge } from './Simge';

const CIFT_ARALIK = 280; // ms

interface Ozellik {
  g: Gonderi;
  son?: string | null; // kişinin yuvarlağındaki resim
  kayitli: boolean;
  sahip: boolean;
  onDegis: (g: Gonderi) => void;
  onKaydet: () => void;
  onYenile: () => void; // silinince, şikâyet ya da engelde
  onHata: (m: string) => void;
}

export function AkisKarti({ g, son, kayitli, sahip, onDegis, onKaydet, onYenile, onHata }: Ozellik) {
  const { t } = useDil();
  const { parcalar } = useGardirop();
  const [menu, setMenu] = useState(false);
  const [bulunmadi, setBulunmadi] = useState(false);

  const [etiketler, setEtiketler] = useState(false);
  const [kalp] = useState(() => new Animated.Value(0));
  const bekleyen = useRef<ReturnType<typeof setTimeout> | null>(null);

  function dokun() {
    if (!bekleyen.current) {
      bekleyen.current = setTimeout(() => {
        bekleyen.current = null;
        setEtiketler((v) => !v);
      }, CIFT_ARALIK);
      return;
    }
    clearTimeout(bekleyen.current);
    bekleyen.current = null;
    kalp.setValue(0);
    Animated.sequence([
      Animated.timing(kalp, { toValue: 1, duration: 260, easing: Easing.out(Easing.back(2)), useNativeDriver: false }),
      Animated.delay(380),
      Animated.timing(kalp, { toValue: 0, duration: 220, useNativeDriver: false }),
    ]).start();
    if (!g.begendim) begen(); // çift dokunuş beğeniyi geri almaz
  }

  async function begen() {
    const acik = !g.begendim;
    onDegis({ ...g, begendim: acik, begeni: g.begeni + (acik ? 1 : -1) });
    const r = await akisIste('begen', { id: g.id, acik });
    if (r.hata) {
      onDegis(g);
      onHata(t.akis.hata[r.hata]);
    }
  }

  async function islem(yol: string, id: string, soru: string, evet: string) {
    setMenu(false);
    if (!(await sor(soru, evet, t.ekle.vazgec))) return;
    const r = await akisIste(yol, { id });
    if (r.hata) onHata(t.akis.hata[r.hata]);
    onYenile();
  }

  function kur() {
    const ogeler = kendiDolabimla(g.parcalar, parcalar);
    if (ogeler.length < 2) return setBulunmadi(true);
    router.push({ pathname: '/kombin-onizle', params: { parcalar: ogeler.map((o) => o.parca.id).join(','), ad: g.ad } });
  }

  const yorumlar = () => router.push({ pathname: '/akis-yorum/[id]', params: { id: g.id, ad: g.ad } });

  return (
    <View style={st.kart}>
      <View style={st.ust}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${g.ad}: ${g.uyeAd}`} onPress={() => router.push({ pathname: '/akis-uye/[id]', params: { id: g.uye } })} style={st.kisi}>
          <AkisYuvarlak ad={g.uyeAd} son={son} />
          <View style={{ flex: 1 }}>
            <Text style={st.kim}>{g.uyeAd}</Text>
            <Text style={st.soluk}>{t.akis.once(gecenSure(g.zaman))}</Text>
          </View>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`${g.ad}: ${t.akis.menu}`} accessibilityState={{ expanded: menu }} onPress={() => setMenu(!menu)} style={st.dokun}>
          <Text style={st.nokta}>···</Text>
        </Pressable>
      </View>
      {menu ? (
        <View style={st.menu}>
          {g.benim || sahip ? <MenuSatiri yazi={t.akis.sil} onPress={() => islem('sil', g.id, t.akis.silSor, t.akis.sil)} /> : null}
          {!g.benim ? <MenuSatiri yazi={t.akis.sikayet} onPress={() => islem('sikayet', g.id, t.akis.sikayetSor, t.akis.sikayet)} /> : null}
          {!g.benim ? <MenuSatiri yazi={t.akis.engelle(g.uyeAd)} onPress={() => islem('engelle', g.uye, t.akis.engelleSor(g.uyeAd), t.akis.engelle(g.uyeAd))} /> : null}
        </View>
      ) : null}
      {g.sikayet ? <Text style={st.uyari}>{t.akis.sikayetVar(g.sikayet)}</Text> : null}

      <Pressable accessibilityRole="button" accessibilityLabel={`${g.ad}: ${t.akis.parcalariGoster}`} accessibilityState={{ expanded: etiketler }} onPress={dokun}>
        <Image source={{ uri: akisGorselAdresi(g.id) }} style={[st.gorsel, { aspectRatio: g.oran }]} contentFit="cover" transition={180} accessibilityLabel={`${g.uyeAd}: ${g.ad}`} />
        <View pointerEvents="none" style={st.etiketler}>
          {etiketler ? g.parcalar.map((p, i) => <Text key={i} style={st.etiket}>{p.ad}</Text>) : <View style={st.etiketSimge}><Simge ad="etiket" boyut={14} kalinlik={1.6} /></View>}
        </View>
        <Animated.View pointerEvents="none" style={[st.buyukKalp, { opacity: kalp.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }), transform: [{ scale: kalp.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] }]}>
          <Simge ad="kalpDolu" boyut={116} renk={renk.vurgu} />
        </Animated.View>
      </Pressable>

      <View style={st.govde}>
        <View style={st.dugmeler}>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: g.begendim }} accessibilityLabel={`${g.ad}: ${t.akis.begen}`} onPress={begen} style={st.dugme}>
            <Simge ad={g.begendim ? 'kalpDolu' : 'kalp'} boyut={26} renk={g.begendim ? renk.vurgu : renk.metin} />
            {g.begeni ? <Text style={st.sayi}>{g.begeni}</Text> : null}
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`${g.ad}: ${t.akis.yorumlar}`} onPress={yorumlar} style={st.dugme}>
            <Simge ad="yorum" boyut={25} renk={renk.metin} />
            {g.yorum ? <Text style={st.sayi}>{g.yorum}</Text> : null}
          </Pressable>
          <View style={{ flex: 1 }} />
          <Pressable accessibilityRole="button" accessibilityState={{ selected: kayitli }} accessibilityLabel={`${g.ad}: ${kayitli ? t.akis.kaydedildi : t.akis.kaydet}`} onPress={onKaydet} style={[st.dugme, { justifyContent: 'flex-end' }]}>
            <Simge ad={kayitli ? 'yerimiDolu' : 'yerimi'} boyut={25} renk={kayitli ? renk.vurgu : renk.metin} />
          </Pressable>
        </View>
        {g.begeni ? <Text style={st.begenen}>{t.akis.begenenler(g.begenenler, g.begeni)}</Text> : null}
        <Text style={st.ad}>{g.ad}</Text>
        {g.nota ? <Text style={st.not}><Text style={st.kim}>{g.uyeAd}</Text>{`  ${g.nota}`}</Text> : null}
        {g.yorum > 1 ? <Pressable accessibilityRole="button" onPress={yorumlar} style={st.tumu}><Text style={st.soluk}>{t.akis.tumYorumlar(g.yorum)}</Text></Pressable> : null}
        {g.sonYorum ? <Text numberOfLines={2} style={st.not} onPress={yorumlar}><Text style={st.kim}>{g.sonYorum.uyeAd}</Text>{`  ${g.sonYorum.metin}`}</Text> : null}
        <Buton yazi={t.akis.kur} tur="ikincil" onPress={kur} simge={<Simge ad="aski" boyut={16} kalinlik={1.4} />} style={{ marginTop: 8 }} />
        {bulunmadi ? <Text style={st.soluk}>{t.akis.kurulamadi}</Text> : null}
      </View>
    </View>
  );
}

function MenuSatiri({ yazi: y, onPress }: { yazi: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [st.menuSatir, { opacity: pressed ? 0.6 : 1 }]}>
      <Text style={st.not}>{y}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  kart: { paddingBottom: 28 },
  ust: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 20, paddingRight: 10, paddingBottom: 10 },
  kisi: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  etiketler: { position: 'absolute', left: 14, right: 14, bottom: 14, flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  etiket: { fontFamily: yazi.govdeOrta, fontSize: 12, lineHeight: 17, color: renk.metin, backgroundColor: ustuZemin, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 15, overflow: 'hidden' },
  etiketSimge: { width: 30, height: 30, borderRadius: 15, backgroundColor: ustuZemin, alignItems: 'center', justifyContent: 'center' },
  buyukKalp: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  begenen: { fontFamily: yazi.govdeOrta, fontSize: 13, lineHeight: 19, color: renk.metin },
  tumu: { minHeight: 30, justifyContent: 'center' },
  kim: { fontFamily: yazi.govdeYari, fontSize: 14, color: renk.metin },
  soluk: { fontFamily: yazi.govde, fontSize: 12, lineHeight: 18, color: renk.ikincil },
  uyari: { fontFamily: yazi.govdeOrta, fontSize: 12, color: renk.vurgu, paddingHorizontal: 20, paddingBottom: 10 },
  dokun: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  nokta: { fontFamily: yazi.govdeKalin, fontSize: 18, color: renk.ikincil },
  menu: { marginHorizontal: 20, marginBottom: 12, borderWidth: 1, borderColor: renk.cizgiAcik },
  menuSatir: { minHeight: 46, paddingHorizontal: 16, justifyContent: 'center' },
  gorsel: { width: '100%', backgroundColor: renk.yuzey },
  govde: { paddingHorizontal: 20, gap: 6 },
  dugmeler: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dugme: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 48, minWidth: 44 },
  sayi: { fontFamily: yazi.govdeYari, fontSize: 14, color: renk.metin },
  ad: { fontFamily: yazi.serif, fontSize: 24, lineHeight: 28, color: renk.metin },
  not: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 21, color: renk.metin },
});
