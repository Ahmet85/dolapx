// Kombinin parfümü: şişe, ad ve notalar. onSec verilirse altında gardıroptaki parfümlerden seçilir ya da kaldırılır.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDil } from '@/i18n';
import { fotoAdresi } from '@/lib/fotoDepo';
import { useGardirop, type Parca } from '@/lib/gardirop';
import { notaMetni, parfumBilgisi } from '@/lib/parfum';
import { renk, urunGolgesi, yazi } from '@/theme';
import { Cip, Etiket } from './Ortak';

export function KombinParfumu({ parfum, onSec }: { parfum?: Parca; onSec?: (id: string | undefined) => void }) {
  const { t, dil } = useDil();
  const { parcalar } = useGardirop();
  const secenekler = onSec ? parcalar.filter((p) => p.kategori === 'parfum') : [];
  if (!parfum && !secenekler.length) return null;
  const bilgi = parfum && parfumBilgisi(parfum);
  return (
    <View style={{ gap: 14 }}>
      <Etiket>{t.stil.parfum}</Etiket>
      {parfum ? (
        <Pressable accessibilityRole="link" accessibilityLabel={parfum.ad} onPress={() => router.push({ pathname: '/parca/[id]', params: { id: parfum.id } })} style={({ pressed }) => [st.satir, { opacity: pressed ? 0.7 : 1 }]}>
          <Image source={{ uri: fotoAdresi(parfum.foto) }} style={st.foto} contentFit="contain" />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={st.ad}>{parfum.ad}</Text>
            {bilgi ? <Text style={st.nota}>{notaMetni(bilgi, dil) || bilgi.aile[dil]}</Text> : null}
          </View>
        </Pressable>
      ) : null}
      {onSec && secenekler.length ? (
        <View style={st.cipler}>
          <Cip yazi={t.kombin.parfumsuz} secili={!parfum} onPress={() => onSec(undefined)} />
          {secenekler.map((p) => <Cip key={p.id} yazi={p.ad} secili={p.id === parfum?.id} onPress={() => onSec(p.id)} />)}
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  satir: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  foto: { width: 64, height: 92, ...urunGolgesi(4, 6, 0.5) },
  ad: { fontFamily: yazi.serif, fontSize: 20, color: renk.metin },
  nota: { fontFamily: yazi.govde, fontSize: 12, lineHeight: 17, color: renk.ikincil },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
