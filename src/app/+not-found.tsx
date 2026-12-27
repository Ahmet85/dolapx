// Olmayan bir adres açılınca (eski ya da yanlış bağlantı): kısa bilgi ve gardıroba dönüş.
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Buton } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { renk, yazi } from '@/theme';

export default function SayfaYok() {
  const { t } = useDil();
  return (
    <View style={st.ekran}>
      <Simge ad="aski" boyut={44} renk={renk.vurgu} kalinlik={1} />
      <Text style={st.baslik}>{t.sayfaYok.baslik}</Text>
      <Text style={st.metin}>{t.sayfaYok.metin}</Text>
      <Buton yazi={t.sayfaYok.don} onPress={() => router.replace('/')} style={st.buton} />
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 24 },
  baslik: { fontFamily: yazi.serifItalik, fontSize: 30, color: renk.metin, textAlign: 'center', marginTop: 8 },
  metin: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 21, color: renk.ikincil, textAlign: 'center' },
  buton: { alignSelf: 'stretch', marginTop: 12 },
});
