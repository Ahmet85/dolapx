// Henüz dolapta olmayan parça (renk kutusu, "Yeni") ve yanında dolaptan giyilecekler; küçük kareler.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDil } from '@/i18n';
import { RENKLER } from '@/lib/etiketler';
import { fotoAdresi } from '@/lib/fotoDepo';
import type { Parca } from '@/lib/gardirop';
import { ANA_ROLLER, type KombinOgesi } from '@/lib/tarz';
import { kose, renk, yazi } from '@/theme';

export function OrnekSirasi({ yeni, ad, ogeler }: { yeni: Parca; ad: string; ogeler: KombinOgesi[] }) {
  const { t } = useDil();
  const hex = RENKLER.find((r) => r.id === yeni.renk)?.hex;
  const digerleri = ogeler.filter((o) => o.parca.id !== yeni.id && ANA_ROLLER.includes(o.rol)).slice(0, 4);
  return (
    <View style={st.sira}>
      <View style={[st.kutu, st.yeni, { backgroundColor: hex }]} accessibilityLabel={ad}>
        {yeni.foto ? <Image source={{ uri: fotoAdresi(yeni.foto) }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
        <View style={st.yeniEtiket}><Text style={st.yeniYazi}>{t.ihtiyac.yeni}</Text></View>
      </View>
      {digerleri.map((o) => <ParcaKutusu key={o.parca.id} parca={o.parca} />)}
    </View>
  );
}

export function ParcaKutusu({ parca }: { parca: Parca }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={parca.ad} onPress={() => router.push({ pathname: '/parca/[id]', params: { id: parca.id } })} style={st.kutu}>
      <Image source={{ uri: fotoAdresi(parca.foto) }} style={st.foto} contentFit="contain" />
    </Pressable>
  );
}

const st = StyleSheet.create({
  sira: { flexDirection: 'row', gap: 8 },
  kutu: { flex: 1, maxWidth: 82, aspectRatio: 0.82, borderRadius: kose.kart, backgroundColor: renk.yuzey, overflow: 'hidden' },
  yeni: { borderWidth: 1, borderColor: renk.vurgu, justifyContent: 'flex-end' },
  yeniEtiket: { backgroundColor: renk.vurgu, alignItems: 'center', paddingVertical: 3 },
  yeniYazi: { fontFamily: yazi.govdeYari, fontSize: 11, color: renk.zemin },
  foto: { flex: 1, margin: 6 },
});
