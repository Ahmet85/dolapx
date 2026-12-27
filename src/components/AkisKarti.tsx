// Akış'taki bir paylaşım: kim, ne zaman, resim, beğeni / yorum / kaydet, not, parçalar, "Kendi dolabımla kur".
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDil } from '@/i18n';
import { akisGorselAdresi, akisIste, gecenSure, kendiDolabimla, type Gonderi } from '@/lib/akis';
import { useGardirop } from '@/lib/gardirop';
import { sor } from '@/lib/sor';
import { renk, yazi } from '@/theme';
import { Buton, Etiket } from './Ortak';
import { Simge } from './Simge';

interface Ozellik {
  g: Gonderi;
  kayitli: boolean;
  sahip: boolean;
  onDegis: (g: Gonderi) => void;
  onKaydet: () => void;
  onYenile: () => void; // silinince, şikâyet ya da engelde
  onHata: (m: string) => void;
}

export function AkisKarti({ g, kayitli, sahip, onDegis, onKaydet, onYenile, onHata }: Ozellik) {
  const { t } = useDil();
  const { parcalar } = useGardirop();
  const [menu, setMenu] = useState(false);
  const [bulunmadi, setBulunmadi] = useState(false);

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
        <View style={st.harf}><Text style={st.harfYazi}>{g.uyeAd.slice(0, 1).toLocaleUpperCase('tr')}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={st.kim}>{g.uyeAd}</Text>
          <Text style={st.soluk}>{t.akis.once(gecenSure(g.zaman))}</Text>
        </View>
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

      <Image source={{ uri: akisGorselAdresi(g.id) }} style={[st.gorsel, { aspectRatio: g.oran }]} contentFit="cover" transition={180} accessibilityLabel={`${g.uyeAd}: ${g.ad}`} />

      <View style={st.govde}>
        <View style={st.dugmeler}>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: g.begendim }} accessibilityLabel={`${g.ad}: ${t.akis.begen}`} onPress={begen} style={st.dugme}>
            <Simge ad={g.begendim ? 'kalpDolu' : 'kalp'} boyut={23} renk={g.begendim ? renk.vurgu : renk.metin} />
            {g.begeni ? <Text style={st.sayi}>{g.begeni}</Text> : null}
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`${g.ad}: ${t.akis.yorumlar}`} onPress={yorumlar} style={st.dugme}>
            <Simge ad="yorum" boyut={22} renk={renk.metin} />
            {g.yorum ? <Text style={st.sayi}>{g.yorum}</Text> : null}
          </Pressable>
          <View style={{ flex: 1 }} />
          <Pressable accessibilityRole="button" accessibilityState={{ selected: kayitli }} accessibilityLabel={`${g.ad}: ${t.akis.kaydet}`} onPress={onKaydet} style={st.dugme}>
            <Etiket boyut={10} renk={kayitli ? renk.vurgu : renk.ikincil}>{kayitli ? t.akis.kaydedildi : t.akis.kaydet}</Etiket>
          </Pressable>
        </View>
        <Text style={st.ad}>{g.ad}</Text>
        {g.nota ? <Text style={st.not}>{g.nota}</Text> : null}
        <Text style={st.soluk}>{g.parcalar.map((p) => p.ad).join(' · ')}</Text>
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
  ust: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingBottom: 12 },
  harf: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  harfYazi: { fontFamily: yazi.serif, fontSize: 20, lineHeight: 24, color: renk.vurgu },
  kim: { fontFamily: yazi.govdeYari, fontSize: 14, color: renk.metin },
  soluk: { fontFamily: yazi.govde, fontSize: 12, lineHeight: 18, color: renk.ikincil },
  uyari: { fontFamily: yazi.govdeOrta, fontSize: 12, color: renk.vurgu, paddingHorizontal: 20, paddingBottom: 10 },
  dokun: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  nokta: { fontFamily: yazi.govdeKalin, fontSize: 18, color: renk.ikincil },
  menu: { marginHorizontal: 20, marginBottom: 12, borderWidth: 1, borderColor: renk.cizgiAcik },
  menuSatir: { minHeight: 46, paddingHorizontal: 16, justifyContent: 'center' },
  gorsel: { width: '100%', backgroundColor: renk.yuzey },
  govde: { paddingHorizontal: 20, gap: 6 },
  dugmeler: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  dugme: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 48, minWidth: 34 },
  sayi: { fontFamily: yazi.govdeYari, fontSize: 14, color: renk.metin },
  ad: { fontFamily: yazi.serif, fontSize: 24, lineHeight: 28, color: renk.metin },
  not: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 21, color: renk.metin },
});
