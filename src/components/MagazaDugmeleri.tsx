// Aranacak sözle mağaza düğmeleri: önce kullanıcının favorileri. "Mağaza ekle" favori seçme ekranını açar.
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useDil } from '@/i18n';
import { BEDENLI_MAGAZALAR, magazaBaglantilari, ONERI_MAGAZALARI } from '@/lib/magazalar';
import { bedenBul, bedenTuru, bedenYazisi } from '@/lib/olcu';
import { useProfil } from '@/lib/profil';
import { kose, renk, yazi } from '@/theme';
import { Cip, Etiket } from './Ortak';

/** parca verilirse kullanıcının bedeni de söylenir ve destekleyen mağaza o bedenle açılır.
 * diger: favorilerin altında ayrıca gösterilecekler; verilmezse favori varken yalnız favoriler görünür. */
export function MagazaDugmeleri({ soz, ad, enCok, diger, parca }: { parca?: { kategori: string; altKategori: string }; soz: string; ad: string; enCok?: number; diger?: string[] }) {
  const { t } = useDil();
  const { magazalar, olculer, cinsiyet } = useProfil();
  const [bedenle, setBedenle] = useState(true);
  const beden = parca ? bedenBul(parca, olculer, cinsiyet) : null;
  // Beden biliniyorsa onunla açılan bir mağaza hep bulunsun
  const ek = diger ?? (!magazalar.length ? ONERI_MAGAZALARI : beden && !magazalar.some((m) => BEDENLI_MAGAZALAR.includes(m)) ? ['Trendyol'] : []);
  const kalan = ek.filter((m) => !magazalar.includes(m));
  const bedenli = [...magazalar, ...kalan].filter((m) => BEDENLI_MAGAZALAR.includes(m));
  const grup = (adlar: string[], favori: boolean) => (
    <View style={st.magazalar}>
      {magazaBaglantilari(adlar, soz, enCok, bedenle ? beden?.beden : undefined).map((m) => (
        <Pressable key={m.ad} accessibilityRole="link" accessibilityLabel={`${m.ad}: ${ad}`} onPress={() => Linking.openURL(m.adres)} style={({ pressed }) => [st.magaza, favori && { borderColor: renk.vurgu }, { opacity: pressed ? 0.7 : 1 }]}>
          <Text numberOfLines={1} style={st.magazaYazi}>{m.ad}</Text>
        </Pressable>
      ))}
    </View>
  );
  return (
    <View style={{ gap: 10 }}>
      {beden ? (
        <View style={{ gap: 8, alignItems: 'flex-start' }}>
          <Cip yazi={`${t.olcu.bedenin}: ${bedenYazisi(beden)}`} secili={bedenle} onPress={() => setBedenle(!bedenle)} />
          <Text style={st.not}>{!bedenle ? t.olcu.kapali : bedenli.length ? t.olcu.bedenli(bedenli.join(', '), beden.beden) : t.olcu.sayfada(beden.beden)}</Text>
        </View>
      ) : parca && bedenTuru(parca) ? (
        <Pressable accessibilityRole="link" onPress={() => router.push('/olculer')} style={st.bag}>
          <Etiket boyut={10} renk={renk.vurgu}>{`${t.olcu.ekle} ›`}</Etiket>
        </Pressable>
      ) : null}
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
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  bag: { alignSelf: 'flex-start', minHeight: 36, justifyContent: 'center' },
});
