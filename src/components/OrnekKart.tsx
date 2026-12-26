// Örnek kombinin açıklama kartı: krem zeminde düzenli ızgarada parçalar ve adları, kombinin adı, renkleri, stilist notu.
// Resim değil, dolaptaki parça fotoğraflarından çizilir; her örnekte aynı düzendedir. 360 birimlik tasarım, kutunun enine ölçeklenir.
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useDil } from '@/i18n';
import { RENKLER, secenekAdi } from '@/lib/etiketler';
import { fotoAdresi } from '@/lib/fotoDepo';
import { useGardirop } from '@/lib/gardirop';
import { kombinOgeleri } from '@/lib/kombinler';
import type { OrnekKombin } from '@/lib/ornekler';
import { etkinlikBul } from '@/lib/tarz';
import { yazi } from '@/theme';

const EN = 360;
const EN_COK_PARCA = 9;

/** kompakt: küçük ızgara kartında okunabilsin diye adlar altta büyük liste olur, stilist notu yazılmaz. */
export function OrnekKart({ ornek, kompakt }: { ornek: OrnekKombin; kompakt?: boolean }) {
  const { t, dil } = useDil();
  const { parcalar } = useGardirop();
  const [en, setEn] = useState(0);
  const olcek = en / EN;
  const boy = EN / (ornek.oran ?? 2 / 3);
  const liste = kombinOgeleri(ornek, parcalar).map((o) => o.parca).slice(0, EN_COK_PARCA);
  const sutun = liste.length <= 4 ? 2 : 3;
  const satirlar = Array.from({ length: Math.ceil(liste.length / sutun) }, (_, i) => liste.slice(i * sutun, i * sutun + sutun));
  const renkler = [...new Set(liste.map((p) => p.renk).filter((r): r is string => !!r))].slice(0, 4);

  return (
    <View style={StyleSheet.absoluteFill} onLayout={(e) => setEn(e.nativeEvent.layout.width)}>
      {en ? (
        <View style={[st.kart, { height: boy, transform: [{ scale: olcek }] }]}>
          <View style={[st.bant, kompakt ? { height: 56 } : null]}>
            <Text numberOfLines={1} style={[st.bolum, kompakt ? { fontSize: 28 } : null]}>{ornek.bolum || ornek.seckin}</Text>
            {!kompakt ? <Text style={st.resmiyet}>{`${t.alan.resmiyet} ${etkinlikBul(ornek.etkinlik).resmiyet}/5`}</Text> : null}
          </View>
          <View style={st.izgara}>
            {satirlar.map((s, i) => (
              <View key={i} style={st.satir}>
                {s.map((p) => (
                  <View key={p.id} style={st.hucre}>
                    <View style={st.fotoAlan}>
                      <Image source={{ uri: fotoAdresi(p.foto) }} style={StyleSheet.absoluteFill} contentFit="contain" transition={150} accessibilityLabel={p.ad} />
                    </View>
                    {!kompakt ? <Text numberOfLines={2} style={st.parcaAd}>{p.ad}</Text> : null}
                  </View>
                ))}
              </View>
            ))}
          </View>
          <View style={[st.alt, kompakt ? { paddingBottom: 62 } : null]}>
            <Text numberOfLines={2} style={[st.ad, kompakt ? { fontSize: 36, lineHeight: 38 } : null]}>{ornek.ad}</Text>
            {kompakt ? (
              <Text numberOfLines={3} style={st.kisaListe}>{liste.map((p) => p.ad).join(' · ')}</Text>
            ) : (
              <>
                <View style={st.renkler}>
                  {renkler.map((r) => (
                    <View key={r} style={st.renk}>
                      <View style={[st.nokta, { backgroundColor: RENKLER.find((x) => x.id === r)?.hex }]} />
                      <Text style={st.renkAd}>{secenekAdi(RENKLER, r, dil)}</Text>
                    </View>
                  ))}
                </View>
                {ornek.aciklama ? <Text numberOfLines={5} style={st.aciklama}>{ornek.aciklama}</Text> : null}
              </>
            )}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  kart: { position: 'absolute', left: 0, top: 0, width: EN, backgroundColor: '#FBF9F5', transformOrigin: 'top left' },
  bant: { height: 44, paddingLeft: 20, paddingRight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#3E0C18' },
  bolum: { fontFamily: yazi.serifKalin, fontSize: 20, color: '#F3EEE6' },
  resmiyet: { fontFamily: yazi.govde, fontSize: 11, color: '#D9C7C4' },
  izgara: { flex: 1, margin: 14, marginBottom: 8, padding: 10, gap: 8, backgroundColor: '#F1EDE5' },
  satir: { flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 10 },
  hucre: { flex: 1, maxWidth: '50%', gap: 4 },
  fotoAlan: { flex: 1 },
  parcaAd: { fontFamily: yazi.govdeOrta, fontSize: 9.5, lineHeight: 12, minHeight: 24, textAlign: 'center', color: '#4B443D' },
  alt: { paddingHorizontal: 20, paddingBottom: 46, gap: 6 },
  ad: { fontFamily: yazi.serifItalik, fontSize: 28, lineHeight: 31, color: '#17120F' },
  renkler: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 4 },
  renk: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  nokta: { width: 9, height: 9, borderRadius: 5, borderWidth: 0.5, borderColor: '#B9B1A6' },
  renkAd: { fontFamily: yazi.govde, fontSize: 10.5, color: '#6D655C' },
  aciklama: { fontFamily: yazi.govde, fontSize: 11.5, lineHeight: 16.5, color: '#231D19' },
  kisaListe: { fontFamily: yazi.govdeOrta, fontSize: 19, lineHeight: 24, color: '#4B443D' },
});
