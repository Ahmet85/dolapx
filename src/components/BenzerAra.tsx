// "Benzerini daha uygun bul": hazır arama sözü (değiştirilebilir) + en yüksek fiyat → mağaza aramaları.
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useDil } from '@/i18n';
import { benzerMagazalari } from '@/lib/benzer';
import { kose, renk, yazi } from '@/theme';
import { Etiket } from './Ortak';

export function BenzerAra({ soz: ilk }: { soz: string }) {
  const { t } = useDil();
  const [soz, setSoz] = useState(ilk);
  const [fiyat, setFiyat] = useState('');
  return (
    <View style={st.kutu}>
      <Etiket renk={renk.vurgu}>{t.benzer.baslik}</Etiket>
      <Text style={st.not}>{t.benzer.giris}</Text>
      <TextInput value={soz} onChangeText={setSoz} placeholder={t.benzer.soz} placeholderTextColor={renk.soluk} style={st.girdi} accessibilityLabel={t.benzer.soz} />
      <TextInput value={fiyat} onChangeText={(m) => setFiyat(m.replace(/\D/g, '').replace(/^0+/, '').slice(0, 6))} placeholder={t.benzer.fiyat} placeholderTextColor={renk.soluk} style={st.girdi} inputMode="numeric" accessibilityLabel={t.benzer.fiyat} />
      <View style={st.magazalar}>
        {benzerMagazalari(soz.trim() || ilk, Number(fiyat) || undefined).map((m) => (
          <Pressable key={m.ad} accessibilityRole="link" accessibilityLabel={`${m.ad}: ${soz.trim() || ilk}`} onPress={() => Linking.openURL(m.adres)} style={({ pressed }) => [st.magaza, { opacity: pressed ? 0.7 : 1 }]}>
            <Text style={st.magazaYazi}>{m.ad}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={st.not}>{t.benzer.not}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  kutu: { gap: 12, paddingTop: 22, borderTopWidth: 1, borderTopColor: renk.cizgi },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  girdi: { minHeight: 44, borderBottomWidth: 1, borderBottomColor: renk.cizgiAcik, color: renk.metin, fontFamily: yazi.govde, fontSize: 16 },
  magazalar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  magaza: { flexBasis: '30%', flexGrow: 1, minHeight: 44, borderWidth: 1, borderColor: renk.cizgiAcik, borderRadius: kose.buton, alignItems: 'center', justifyContent: 'center' },
  magazaYazi: { fontFamily: yazi.govdeOrta, fontSize: 13, color: renk.metin },
});
