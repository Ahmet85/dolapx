// Profil: dil, gardırop (cinsiyet), tarz ve şehir. Apple ile giriş Supabase ile gelecek.
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Cip, Etiket } from '@/components/Ortak';
import { SehirSecici, TarzSecici } from '@/components/ProfilSecicileri';
import { Simge } from '@/components/Simge';
import { APP_NAME } from '@/config';
import { useDil } from '@/i18n';
import { useProfil } from '@/lib/profil';
import { renk, yazi } from '@/theme';

export default function Profil() {
  const { t, dil, dilDegistir } = useDil();
  const { cinsiyet, cinsiyetSec, tarzlar, sehir, tesettur, guncelle } = useProfil();
  const ust = useSafeAreaInsets().top;

  return (
    <ScrollView style={st.ekran} contentContainerStyle={[st.icerik, { paddingTop: ust + 16 }]}>
      <Text style={st.logo}>{APP_NAME.toUpperCase()}</Text>
      <Text style={st.baslik}>{t.profil.baslik}</Text>

      <View style={st.bolum}>
        <Etiket>{t.profil.dil}</Etiket>
        <View style={st.cipler}>
          <Cip yazi="Türkçe" secili={dil === 'tr'} onPress={() => dilDegistir('tr')} />
          <Cip yazi="English" secili={dil === 'en'} onPress={() => dilDegistir('en')} />
        </View>
      </View>

      <View style={st.bolum}>
        <Etiket>{t.profil.cinsiyet}</Etiket>
        <View style={st.cipler}>
          <Cip yazi={t.profil.kadin} secili={cinsiyet === 'kadin'} onPress={() => cinsiyetSec('kadin')} />
          <Cip yazi={t.profil.erkek} secili={cinsiyet === 'erkek'} onPress={() => cinsiyetSec('erkek')} />
          <Cip yazi={t.profil.belirtme} secili={cinsiyet === null} onPress={() => cinsiyetSec(null)} />
        </View>
        <Text style={st.not}>{t.profil.cinsiyetNot}</Text>
      </View>

      <View style={st.bolum}>
        <Etiket>{t.profil.tesettur}</Etiket>
        <View style={st.cipler}>
          <Cip yazi={t.profil.kapali} secili={!tesettur} onPress={() => guncelle({ tesettur: false })} />
          <Cip yazi={t.profil.acik} secili={tesettur} onPress={() => guncelle({ tesettur: true })} />
        </View>
        <Text style={st.not}>{t.profil.tesetturNot}</Text>
      </View>

      <View style={st.bolum}>
        <Etiket>{t.profil.tarz}</Etiket>
        <TarzSecici secili={tarzlar} onDegis={(x) => guncelle({ tarzlar: x })} />
        <Text style={st.not}>{t.profil.tarzNot}</Text>
      </View>

      <View style={st.bolum}>
        <Etiket>{t.profil.sehir}</Etiket>
        <SehirSecici secili={sehir} onSec={(x) => guncelle({ sehir: x })} />
        <Text style={st.not}>{t.profil.sehirNot}</Text>
      </View>

      <Pressable accessibilityRole="link" onPress={() => router.push('/analiz')} style={({ pressed }) => [st.bolum, st.satir, { opacity: pressed ? 0.7 : 1 }]}>
        <View style={{ flex: 1, gap: 4 }}>
          <Etiket>{t.analiz.etiket}</Etiket>
          <Text style={st.satirAd}>{t.analiz.baslik}</Text>
        </View>
        <View style={{ transform: [{ scaleX: -1 }] }}><Simge ad="geri" boyut={16} renk={renk.vurgu} kalinlik={1.5} /></View>
      </Pressable>

      <Pressable accessibilityRole="button" onPress={() => guncelle({ kurulumBitti: false })} hitSlop={8}>
        <Text style={[st.not, { color: renk.vurgu }]}>{t.profil.kurulum}</Text>
      </Pressable>

      <Text style={st.surum}>{t.profil.surum} {Constants.expoConfig?.version ?? '1.0.0'}</Text>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, paddingBottom: 40, gap: 22 },
  logo: { fontFamily: yazi.serifKalin, fontSize: 20, letterSpacing: 6.4, color: renk.vurgu, minHeight: 44, textAlignVertical: 'center', lineHeight: 44 },
  baslik: { fontFamily: yazi.serif, fontSize: 46, lineHeight: 50, color: renk.metin },
  bolum: { gap: 12, paddingTop: 18, borderTopWidth: 1, borderTopColor: renk.cizgi },
  satir: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  satirAd: { fontFamily: yazi.serif, fontSize: 24, color: renk.metin },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  surum: { fontFamily: yazi.govde, fontSize: 12, color: renk.soluk, marginTop: 20 },
});
