// Aranacak sözle mağaza düğmeleri: önce kullanıcının favorileri. "Mağaza ekle" favori seçme ekranını açar.
import { router } from 'expo-router';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useDil } from '@/i18n';
import { magazaBaglantilari, ONERI_MAGAZALARI } from '@/lib/magazalar';
import { useProfil } from '@/lib/profil';
import { kose, renk, yazi } from '@/theme';
import { Etiket } from './Ortak';

/** diger: favorilerin altında ayrıca gösterilecekler; verilmezse favori varken yalnız favoriler görünür. */
export function MagazaDugmeleri({ soz, ad, enCok, diger }: { soz: string; ad: string; enCok?: number; diger?: string[] }) {
  const { t } = useDil();
  const { magazalar } = useProfil();
  const kalan = (diger ?? (magazalar.length ? [] : ONERI_MAGAZALARI)).filter((m) => !magazalar.includes(m));
  const grup = (adlar: string[], favori: boolean) => (
    <View style={st.magazalar}>
      {magazaBaglantilari(adlar, soz, enCok).map((m) => (
        <Pressable key={m.ad} accessibilityRole="link" accessibilityLabel={`${m.ad}: ${ad}`} onPress={() => Linking.openURL(m.adres)} style={({ pressed }) => [st.magaza, favori && { borderColor: renk.vurgu }, { opacity: pressed ? 0.7 : 1 }]}>
          <Text numberOfLines={1} style={st.magazaYazi}>{m.ad}</Text>
        </Pressable>
      ))}
    </View>
  );
  return (
    <View style={{ gap: 10 }}>
      {magazalar.length && diger ? <Etiket boyut={10}>{t.magazalar.favoriler}</Etiket> : null}
      {magazalar.length ? grup(magazalar, true) : null}
      {magazalar.length && kalan.length ? <Etiket boyut={10}>{t.magazalar.digerleri}</Etiket> : null}
      {kalan.length ? grup(kalan, false) : null}
      <Pressable accessibilityRole="link" onPress={() => router.push('/magazalar')} style={st.bag}>
        <Etiket boyut={10} renk={renk.vurgu}>{magazalar.length ? t.magazalar.duzenle : t.magazalar.ekle}</Etiket>
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  magazalar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  magaza: { flexBasis: '30%', flexGrow: 1, minHeight: 44, paddingHorizontal: 8, borderWidth: 1, borderColor: renk.cizgiAcik, borderRadius: kose.buton, alignItems: 'center', justifyContent: 'center' },
  magazaYazi: { fontFamily: yazi.govdeOrta, fontSize: 13, color: renk.metin },
  bag: { alignSelf: 'flex-start', minHeight: 36, justifyContent: 'center' },
});
