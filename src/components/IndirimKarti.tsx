// Alışveriş listesinin üstündeki giriş: favori mağazalardaki kampanya ve fiyatına bakılacak ürün sayısı.
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDil } from '@/i18n';
import { useBakim } from '@/lib/bakimDurum';
import { gunAnahtari } from '@/lib/gardirop';
import { bakmaZamani, gecerliKampanyalar } from '@/lib/indirim';
import { useIndirimler } from '@/lib/indirimDurum';
import { ayniMagaza } from '@/lib/magazalar';
import { useProfil } from '@/lib/profil';
import { kose, renk, yazi } from '@/theme';
import { Etiket } from './Ortak';
import { Simge } from './Simge';

export function IndirimKarti() {
  const { t } = useDil();
  const { magazalar } = useProfil();
  const { liste: ogeler } = useBakim();
  const { liste } = useIndirimler();
  const bugun = gunAnahtari(new Date());
  const kampanya = liste ? gecerliKampanyalar(liste, bugun).filter((k) => magazalar.some((m) => ayniMagaza(m, k.magaza))).length : 0;
  const bakilacak = ogeler.filter((o) => o.adres && bakmaZamani(o.fiyatlar, bugun)).length;
  const alt = [kampanya ? t.indirim.kampanyaSayisi(kampanya) : '', bakilacak ? t.indirim.bakilacak(bakilacak) : ''].filter(Boolean).join(' · ') || t.indirim.kartBos;
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${t.indirim.baslik}: ${alt}`} onPress={() => router.push('/indirimler')} style={({ pressed }) => [st.kart, { opacity: pressed ? 0.7 : 1 }]}>
      <View style={{ flex: 1, gap: 5 }}>
        <Etiket renk={renk.vurgu}>{t.indirim.baslik}</Etiket>
        <Text style={st.alt}>{alt}</Text>
      </View>
      <View style={{ transform: [{ rotate: '180deg' }] }}><Simge ad="geri" boyut={16} renk={renk.vurgu} kalinlik={1.6} /></View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  kart: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 1, borderColor: renk.vurgu, borderRadius: kose.buton, backgroundColor: renk.yuzey },
  alt: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.metin },
});
