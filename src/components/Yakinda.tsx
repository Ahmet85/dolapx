// Henüz yapılmamış sekmeler için zarif "yakında" ekranı.
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDil } from '@/i18n';
import { renk, yazi } from '@/theme';
import { Etiket } from './Ortak';
import { Simge, type SimgeAdi } from './Simge';

export function Yakinda({ simge, baslik, metin }: { simge: SimgeAdi; baslik: string; metin: string }) {
  const { t } = useDil();
  const ust = useSafeAreaInsets().top;
  return (
    <View style={[st.ekran, { paddingTop: ust + 16 }]}>
      <View style={st.orta}>
        <Simge ad={simge} boyut={40} renk={renk.vurgu} kalinlik={1} />
        <Etiket renk={renk.vurgu}>{t.yakinda.etiket}</Etiket>
        <Text style={st.baslik}>{baslik}</Text>
        <Text style={st.metin}>{metin}</Text>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin, paddingHorizontal: 32 },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  baslik: { fontFamily: yazi.serifItalik, fontSize: 38, color: renk.metin, textAlign: 'center' },
  metin: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 21, color: renk.ikincil, textAlign: 'center' },
});
