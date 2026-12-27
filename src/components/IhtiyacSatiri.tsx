// Gardırop'un başında tek satır: dolabın en çok işine yarayacak parça. Dokununca öneriler açılır.
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDil } from '@/i18n';
import { RENKLER } from '@/lib/etiketler';
import { ihtiyacAdi } from '@/lib/ihtiyac';
import { useIhtiyac } from '@/lib/ihtiyacDurum';
import { renk, yazi } from '@/theme';
import { Etiket } from './Ortak';

export function IhtiyacSatiri() {
  const { t, dil } = useDil();
  const { liste } = useIhtiyac();
  const ilk = liste[0];
  if (!ilk) return null;
  return (
    <Pressable accessibilityRole="link" onPress={() => router.push('/ihtiyac')} style={({ pressed }) => [st.satir, { opacity: pressed ? 0.75 : 1 }]}>
      <View style={[st.renk, { backgroundColor: RENKLER.find((r) => r.id === ilk.parca.renk)?.hex }]} />
      <View style={{ flex: 1, gap: 3 }}>
        <Etiket renk={renk.vurgu} boyut={10}>{t.ihtiyac.baslik}</Etiket>
        <Text style={st.ad}>{ihtiyacAdi(ilk.parca, dil)} ›</Text>
      </View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  satir: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 14, paddingBottom: 18, borderBottomWidth: 1, borderBottomColor: renk.cizgi },
  renk: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: renk.cizgiAcik },
  ad: { fontFamily: yazi.serifItalik, fontSize: 21, lineHeight: 25, color: renk.metin },
});
