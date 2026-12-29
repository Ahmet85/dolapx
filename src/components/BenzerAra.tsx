// "Benzerini daha uygun bul": hazır arama sözü (değiştirilebilir) + en yüksek fiyat → mağaza aramaları.
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useDil } from '@/i18n';
import { BENZER_MAGAZALARI } from '@/lib/magazalar';
import { renk, yazi } from '@/theme';
import { MagazaDugmeleri } from './MagazaDugmeleri';
import { Etiket } from './Ortak';

export function BenzerAra({ soz: ilk, parca }: { soz: string; parca?: { kategori: string; altKategori: string } }) {
  const { t } = useDil();
  const [soz, setSoz] = useState(ilk);
  const [fiyat, setFiyat] = useState('');
  return (
    <View style={st.kutu}>
      <Etiket renk={renk.vurgu}>{t.benzer.baslik}</Etiket>
      <Text style={st.not}>{t.benzer.giris}</Text>
      <TextInput value={soz} onChangeText={setSoz} placeholder={t.benzer.soz} placeholderTextColor={renk.soluk} style={st.girdi} accessibilityLabel={t.benzer.soz} />
      <TextInput value={fiyat} onChangeText={(m) => setFiyat(m.replace(/\D/g, '').replace(/^0+/, '').slice(0, 6))} placeholder={t.benzer.fiyat} placeholderTextColor={renk.soluk} style={st.girdi} inputMode="numeric" accessibilityLabel={t.benzer.fiyat} />
      <MagazaDugmeleri parca={parca} soz={soz.trim() || ilk} ad={soz.trim() || ilk} enCok={Number(fiyat) || undefined} diger={BENZER_MAGAZALARI} />
      <Text style={st.not}>{t.benzer.not}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  kutu: { gap: 12, paddingTop: 22, borderTopWidth: 1, borderTopColor: renk.cizgi },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  girdi: { minHeight: 44, borderBottomWidth: 1, borderBottomColor: renk.cizgiAcik, color: renk.metin, fontFamily: yazi.govde, fontSize: 16 },
});
