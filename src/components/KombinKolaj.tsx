// Kombin kolajı: parçalar rollerine göre vitrin gibi yerleşir (dış giyim solda, üst-alt ortada,
// ayakkabı sağ altta, aksesuarlar sağ sütunda). Arka planı silinmiş fotoğraflarla en iyi görünür.
import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { fotoAdresi } from '@/lib/fotoDepo';
import type { Parca } from '@/lib/gardirop';
import { AKSESUAR_ROLLERI, type KombinOgesi, type Rol } from '@/lib/tarz';
import { kose, renk, urunGolgesi } from '@/theme';
import { Spot } from './Ortak';

type Kutu = [sol: number, ust: number, genislik: number, yukseklik: number]; // yüzde

const YERLESIM: Record<'duz' | 'disli', Partial<Record<Rol, Kutu>> & { ekler: Kutu[]; parfum: Kutu }> = {
  duz: {
    ust: [14, 2, 50, 46],
    alt: [18, 40, 42, 58],
    tek: [12, 2, 54, 96],
    takim: [12, 2, 54, 96],
    ayakkabi: [64, 72, 32, 24],
    parfum: [3, 74, 15, 22],
    ekler: [
      [68, 4, 28, 20],
      [68, 26, 28, 20],
      [68, 48, 28, 20],
    ],
  },
  disli: {
    dis: [2, 4, 40, 62],
    ust: [34, 2, 40, 42],
    alt: [36, 38, 36, 60],
    tek: [30, 2, 46, 96],
    takim: [30, 2, 46, 96],
    ayakkabi: [70, 74, 28, 22],
    parfum: [8, 72, 18, 24],
    ekler: [
      [76, 4, 22, 20],
      [76, 26, 22, 20],
      [76, 48, 22, 20],
    ],
  },
};

// Çizim sırası: arkadakiler önce
const KATMAN: Rol[] = ['dis', 'alt', 'tek', 'takim', 'ust', 'ayakkabi', 'canta', 'bas', 'atki', 'taki', 'aksesuar'];

export function KombinKolaj({ ogeler, parfum, yukseklik = 320, style }: { ogeler: KombinOgesi[]; parfum?: Parca; yukseklik?: number; style?: StyleProp<ViewStyle> }) {
  const plan = YERLESIM[ogeler.some((o) => o.rol === 'dis') ? 'disli' : 'duz'];
  let aksesuarNo = 0;
  const yerli = [...ogeler]
    .sort((a, b) => KATMAN.indexOf(a.rol) - KATMAN.indexOf(b.rol))
    .map((o) => {
      const kutu = AKSESUAR_ROLLERI.includes(o.rol) ? plan.ekler[aksesuarNo++] : plan[o.rol];
      return kutu ? { o, kutu } : null;
    })
    .filter((x) => !!x);

  // Önerilen parfüm kombinin parçası değildir; sol alttaki boşlukta küçük durur
  const resimler = [...yerli.map(({ o, kutu }) => ({ parca: o.parca, kutu })), ...(parfum ? [{ parca: parfum, kutu: plan.parfum }] : [])];

  return (
    <View style={[st.kap, { height: yukseklik }, style]}>
      <Spot merkez="#2E2925" kenar="#161412" cy="48%" />
      {resimler.map(({ parca, kutu: [sol, ust, g, y] }) => (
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
