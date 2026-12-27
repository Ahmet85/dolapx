// Gardırop'tan Sezon notlarına giden tek satır; her gün bu sezonun başka bir trendini gösterir (kıyafet ya da parfüm).
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDil } from '@/i18n';
import { PARFUM_TRENDLERI } from '@/lib/parfumTrend';
import { useProfil } from '@/lib/profil';
import { suankiSezon, trendUygunMu, TRENDLER, type Kime } from '@/lib/trendler';
import { renk, yazi } from '@/theme';
import { Etiket } from './Ortak';
import { Simge } from './Simge';

function gununTrendi(yalnizParfum: boolean, kime: Kime | null) {
  const simdi = new Date();
  const sezon = suankiSezon(simdi);
  const giyim = TRENDLER.filter((x) => x.sezon === sezon && trendUygunMu(x, kime));
  const parfum = PARFUM_TRENDLERI.filter((x) => x.donem === sezon || x.donem === 'yil');
  const gun = Math.floor((simdi.getTime() - simdi.getTimezoneOffset() * 60_000) / 86_400_000);
  const parfumMu = yalnizParfum || gun % 2 === 1;
  const liste = parfumMu ? parfum : giyim;
  return { parfumMu, trend: liste[Math.floor(gun / 2) % liste.length] };
}

export function TrendSatiri({ yalnizParfum = false }: { yalnizParfum?: boolean }) {
  const { t, dil } = useDil();
  const { cinsiyet } = useProfil();
  const { parfumMu, trend } = gununTrendi(yalnizParfum, cinsiyet);
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push(parfumMu ? '/sezon?bolum=parfum' : '/sezon')}
      style={({ pressed }) => [st.satir, { opacity: pressed ? 0.75 : 1 }]}
    >
      <View style={st.daire}><Simge ad="stil" boyut={16} renk={renk.vurgu} kalinlik={1.4} /></View>
      <View style={{ flex: 1, gap: 3 }}>
        <Etiket renk={renk.vurgu} boyut={10}>{parfumMu ? t.sezon.parfumModa : t.sezon.moda}</Etiket>
        <Text style={st.ad}>{trend.ad[dil]} ›</Text>
      </View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  satir: { flexDirection: 'row', alignItems: 'center', gap: 14, alignSelf: 'stretch', paddingTop: 14, paddingBottom: 18, borderBottomWidth: 1, borderBottomColor: renk.cizgi },
  daire: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: renk.cizgiAcik, alignItems: 'center', justifyContent: 'center' },
  ad: { fontFamily: yazi.serifItalik, fontSize: 21, lineHeight: 25, color: renk.metin },
});
