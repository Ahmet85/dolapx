// Kombin kolajı: parçalar rollerine göre vitrin gibi yerleşir (dış giyim solda, üst-alt ortada,
// ayakkabı sağ altta, aksesuarlar sağ sütunda). Arka planı silinmiş fotoğraflarla en iyi görünür.
import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { fotoAdresi } from '@/lib/fotoDepo';
import type { Parca } from '@/lib/gardirop';
import { kolajYerlesimi } from '@/lib/kolajYerlesim';
import type { KombinOgesi } from '@/lib/tarz';
import { kose, renk, urunGolgesi } from '@/theme';
import { Spot } from './Ortak';

export function KombinKolaj({ ogeler, parfum, yukseklik = 320, style }: { ogeler: KombinOgesi[]; parfum?: Parca; yukseklik?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[st.kap, { height: yukseklik }, style]}>
      <Spot merkez="#2E2925" kenar="#161412" cy="48%" />
      {kolajYerlesimi(ogeler, parfum).map(({ parca, kutu: [sol, ust, g, y] }) => (
        <Image
          key={parca.id}
          source={{ uri: fotoAdresi(parca.foto) }}
          contentFit="contain"
          transition={150}
          accessibilityLabel={parca.ad}
          style={[st.foto, { left: `${sol}%`, top: `${ust}%`, width: `${g}%`, height: `${y}%` }]}
        />
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  kap: { borderRadius: kose.kart, borderWidth: 1, borderColor: renk.cizgiKoyu, overflow: 'hidden' },
  foto: { position: 'absolute', ...urunGolgesi(8, 12, 0.5) },
});
