// İki fotoğrafı olan parçada hangisinin göründüğünü yazar.
import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';
import { useDil } from '@/i18n';
import { renk, ustuZemin, yazi } from '@/theme';

export function GorunumEtiketi({ ikinci, style }: { ikinci: boolean; style?: StyleProp<TextStyle> }) {
  const { t, buyuk } = useDil();
  return (
    <Text pointerEvents="none" numberOfLines={1} style={[st.rozet, style]}>
      {buyuk(ikinci ? t.ornek.ikinci : t.ornek.birinci)}  ⇄
    </Text>
  );
}

const st = StyleSheet.create({
  rozet: { fontFamily: yazi.govdeYari, fontSize: 11, letterSpacing: 1.2, color: renk.vurguAcik, backgroundColor: ustuZemin, paddingHorizontal: 8, paddingVertical: 5 },
});
