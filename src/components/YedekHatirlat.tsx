// Gardırobun üstünde, dolabın yedeği yokken ya da eskiyken çıkan küçük kart.
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Etiket } from '@/components/Ortak';
import { useDil } from '@/i18n';
import { useYedekAl, useYedekGerekli, useYedekKaydi, yedegiErtele } from '@/lib/yedek';
import { renk, yazi } from '@/theme';

export function YedekHatirlat() {
  const { t } = useDil();
  const gerekli = useYedekGerekli();
  const kayit = useYedekKaydi();
  const { al, hazirlaniyor } = useYedekAl();
  const [sonuc, setSonuc] = useState('');
  if (!gerekli && !sonuc && !hazirlaniyor) return null;

  async function yedekle() {
    const s = await al();
    setSonuc(s.durum !== 'tamam' ? t.yedek.hata : s.eksik ? t.yedek.eksik(s.eksik) : t.yedek.nereye);
  }

  return (
    <View style={st.kart} accessibilityLiveRegion="polite">
      <Text style={st.metin}>{sonuc || (kayit?.tarih ? t.yedek.eski : t.yedek.yok)}</Text>
      <View style={st.dugmeler}>
        {sonuc ? (
          <Dugme yazi={t.yedek.tamam} onPress={() => setSonuc('')} />
        ) : (
          <>
            <Dugme yazi={t.yedek.sonra} onPress={yedegiErtele} soluk />
            {hazirlaniyor ? <ActivityIndicator size="small" color={renk.vurgu} /> : <Dugme yazi={t.yedek.al} onPress={yedekle} />}
          </>
        )}
      </View>
    </View>
  );
}

function Dugme({ yazi: y, onPress, soluk }: { yazi: string; onPress: () => void; soluk?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={y} onPress={onPress} hitSlop={6} style={st.dugme}>
      <Etiket renk={soluk ? renk.ikincil : renk.vurgu}>{y}</Etiket>
    </Pressable>
  );
}

const st = StyleSheet.create({
  kart: { marginHorizontal: 24, marginTop: 16, paddingLeft: 16, paddingRight: 8, paddingTop: 12, borderWidth: 1, borderColor: renk.cizgiAcik },
  metin: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.metin, paddingRight: 8 },
  dugmeler: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 },
  dugme: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
});
