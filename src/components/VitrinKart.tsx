// Gardırop ızgarasındaki vitrin kartı: spot ışıklı zemin, gölgeli ürün, serif ad, küçük etiket.
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDil } from '@/i18n';
import { fotoAdresi } from '@/lib/fotoDepo';
import type { Parca } from '@/lib/gardirop';
import { parcaOzeti } from '@/lib/ozet';
import { kose, renk, urunGolgesi, yazi } from '@/theme';
import { Etiket, Spot } from './Ortak';

export function VitrinKart({ parca, onPress }: { parca: Parca; onPress: () => void }) {
  const { dil, t } = useDil();
  const temizlemede = parca.durum === 'temizlemede';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={parca.ad} onPress={onPress} style={({ pressed }) => [st.kart, { opacity: pressed ? 0.85 : 1 }]}>
      <View style={st.vitrin}>
        <Spot />
        <Image source={{ uri: fotoAdresi(parca.foto) }} style={[st.foto, temizlemede && { opacity: 0.45 }]} contentFit="contain" transition={200} />
        {temizlemede ? (
          <View style={st.rozet}>
            <Etiket renk={renk.vurgu} boyut={9}>{t.detay.temizlemede}</Etiket>
          </View>
        ) : null}
      </View>
      <View style={st.yazilar}>
        <Text numberOfLines={2} style={st.ad}>{parca.ad}</Text>
        <Etiket satir={2} style={{ lineHeight: 14 }}>{parcaOzeti(parca, dil, t)}</Etiket>
      </View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  kart: { flex: 1, gap: 10 },
  vitrin: {
    height: 188,
    borderRadius: kose.kart,
    borderWidth: 1,
    borderColor: renk.cizgiKoyu,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  foto: {
    width: '78%',
    height: '78%',
    ...urunGolgesi(14, 16, 0.55),
  },
  rozet: {
    position: 'absolute',
    top: 10,
    left: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(15,14,13,0.75)',
    borderWidth: 1,
    borderColor: renk.cizgiAcik,
    borderRadius: kose.buton,
  },
  yazilar: { gap: 3 },
  ad: { fontFamily: yazi.serif, fontSize: 19, lineHeight: 22, color: renk.metin },
});
