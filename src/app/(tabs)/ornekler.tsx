// Örnek hazır kombinler: seçkiler (Kış, İlkbahar/Yaz…) ve bölümler (İş, Günlük…) halinde, giyilmiş görselleriyle.
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { OrnekGorsel } from '@/components/OrnekGorsel';
import { Buton, Cip, Etiket } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { siraKaydet } from '@/lib/gezinti';
import { ALINACAKLAR, useOrnekler, type OrnekKombin } from '@/lib/ornekler';
import { renk, yazi } from '@/theme';

export default function Ornekler() {
  const { t } = useDil();
  const { ornekler } = useOrnekler();
  const ust = useSafeAreaInsets().top;

  const seckinler = useMemo(() => [...new Set(ornekler.map((o) => o.seckin))], [ornekler]);
  const [secili, setSecili] = useState<string | null>(null);
  const seckin = secili && seckinler.includes(secili) ? secili : seckinler[0];

  // Seçkideki kombinler, bölüm sırası ilk görünüşe göre; bölüm içinde numaraya göre.
  const bolumler = useMemo(() => {
    const liste = ornekler.filter((o) => o.seckin === seckin).sort((a, b) => a.no - b.no);
    const sira: string[] = [];
    const grup = new Map<string, OrnekKombin[]>();
    for (const o of liste) {
      if (!grup.has(o.bolum)) {
        grup.set(o.bolum, []);
        sira.push(o.bolum);
      }
      grup.get(o.bolum)!.push(o);
    }
    return sira.map((ad) => ({ ad, kombinler: grup.get(ad)! }));
  }, [ornekler, seckin]);

  return (
    <ScrollView style={st.ekran} contentContainerStyle={[st.icerik, { paddingTop: ust + 16 }]}>
      <View style={{ gap: 6 }}>
        <View style={st.satir}>
          <Simge ad="yildiz" boyut={14} renk={renk.vurgu} kalinlik={1.6} />
          <Etiket renk={renk.vurgu}>{t.sekme.ornekler}</Etiket>
        </View>
        <Text style={st.baslik}>{t.ornek.baslik}</Text>
        {ornekler.length ? <Text style={st.not}>{t.ornek.not}</Text> : null}
      </View>

      {seckinler.length > 1 || seckin === ALINACAKLAR ? (
        <View style={st.cipler}>
          {seckinler.map((s) => (
            <Cip key={s} yazi={t.ornek.seckinAd[s] ?? s} secili={s === seckin} onPress={() => setSecili(s)} />
          ))}
        </View>
      ) : null}

      {!ornekler.length ? (
        <View style={st.bos}>
          <Simge ad="yildiz" boyut={44} renk={renk.vurgu} kalinlik={1} />
          <Text style={st.bosBaslik}>{t.ornek.bosBaslik}</Text>
          <Text style={st.bosMetin}>{t.ornek.bosMetin}</Text>
          <View style={{ alignSelf: 'stretch', marginTop: 12 }}>
            <Buton yazi={t.ornek.profileGit} onPress={() => router.navigate('/profil')} simge={<Simge ad="kisi" boyut={16} renk={renk.zemin} kalinlik={1.6} />} />
          </View>
        </View>
      ) : null}

      {bolumler.map((b) => (
        <View key={b.ad} style={{ gap: 14 }}>
          <View style={st.bolumBaslik}>
            <Text style={st.bolumAd}>{b.ad}</Text>
            <Etiket>{String(b.kombinler.length)}</Etiket>
          </View>
          <View style={st.izgara}>
            {b.kombinler.map((o) => (
              <View key={o.id} style={st.kart}>
                <OrnekGorsel ornek={o} kompakt />
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={o.ad}
                  onPress={() => {
                    siraKaydet('ornek', bolumler.flatMap((x) => x.kombinler.map((y) => y.id)));
                    router.push({ pathname: '/ornek/[id]', params: { id: o.id } });
                  }}
                  style={({ pressed }) => [{ gap: 3, opacity: pressed ? 0.7 : 1 }]}
                >
                  <Etiket>{String(o.no).padStart(2, '0')}</Etiket>
                  <Text numberOfLines={2} style={st.ad}>{`${o.ad}\u00a0›`}</Text>
                </Pressable>
              </View>
            ))}
            {b.kombinler.length % 2 === 1 ? <View style={st.kart} /> : null}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, paddingBottom: 48, gap: 26 },
  satir: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  baslik: { fontFamily: yazi.serif, fontSize: 44, lineHeight: 48, color: renk.metin, letterSpacing: -0.4 },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  bolumBaslik: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: renk.cizgi, paddingBottom: 8 },
  bolumAd: { fontFamily: yazi.serifItalik, fontSize: 28, color: renk.metin },
  izgara: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  kart: { flexBasis: '46%', flexGrow: 1, gap: 10 },
  ad: { fontFamily: yazi.serif, fontSize: 19, lineHeight: 22, color: renk.metin },
  bos: { alignItems: 'center', gap: 12, paddingTop: 24 },
  bosBaslik: { fontFamily: yazi.serifItalik, fontSize: 30, color: renk.metin, textAlign: 'center', marginTop: 8 },
  bosMetin: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 21, color: renk.ikincil, textAlign: 'center' },
});
