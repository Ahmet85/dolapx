// Kırışıklığı azalt: ütüsüz fotoğraf üzerinde filtre, önce/sonra karşılaştırma, kaydet ya da geri al.
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Buton, Cip, Etiket, Spot, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { fotoAdresi } from '@/lib/fotoDepo';
import { useGardirop } from '@/lib/gardirop';
import { geriDon } from '@/lib/gezinti';
import { kirisikligiAzalt, type UtuGucu } from '@/lib/utu';
import { renk, urunGolgesi, yazi } from '@/theme';

const GUCLER: UtuGucu[] = ['hafif', 'orta', 'guclu'];

export default function UtuEkrani() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, dil } = useDil();
  const { parcalar, hazir, utuUygula, utuGeriAl } = useGardirop();
  const { top, bottom } = useSafeAreaInsets();
  const [guc, setGuc] = useState<UtuGucu>('orta');
  const [sonuc, setSonuc] = useState<{ guc: UtuGucu; uri: string | null } | null>(null);
  const [once, setOnce] = useState(false);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const p = parcalar.find((x) => x.id === id);
  // Filtre her zaman ütüsüz fotoğrafa uygulanır (üst üste ütü bozulma yapmasın)
  const kaynak = p ? fotoAdresi(p.fotoUtusuz ?? p.foto) : '';

  useEffect(() => {
    if (!kaynak) return;
    let iptal = false;
    kirisikligiAzalt(kaynak, guc)
      .catch(() => null)
      .then((uri) => !iptal && setSonuc({ guc, uri }));
    return () => {
      iptal = true;
    };
  }, [kaynak, guc]);

  if (!p) {
    return (
      <View style={st.ekran}>
        {hazir ? <Text style={[st.kucuk, { marginTop: top + 60, textAlign: 'center' }]}>{t.detay.bulunamadi}</Text> : null}
      </View>
    );
  }
  const parca = p;
  const hesaplaniyor = !sonuc || sonuc.guc !== guc;
  const olmadi = !hesaplaniyor && !sonuc?.uri;
  const gosterilen = once || hesaplaniyor || !sonuc?.uri ? kaynak : sonuc.uri;

  async function kaydet() {
    if (!sonuc?.uri) return;
    setKaydediliyor(true);
    try {
      await utuUygula(parca.id, sonuc.uri);
      geriDon();
    } catch {
      setKaydediliyor(false);
    }
  }

  return (
    <View style={st.ekran}>
      <View style={[st.sahne, { height: 440 + top, paddingTop: top }]}>
        <Spot merkez="#2E2925" kenar="#161412" cy="52%" />
        <Image source={{ uri: gosterilen }} style={st.foto} contentFit="contain" transition={150} />
        <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()} style={[st.geri, { top: top + 4 }]}>
          <Simge ad="geri" boyut={18} kalinlik={1.5} />
        </YuvarlakButon>
        {hesaplaniyor ? (
          <View style={[st.rozet, { top: top + 14 }]}>
            <ActivityIndicator size="small" color={renk.vurgu} />
          </View>
        ) : null}
        {!olmadi ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.utu.basiliTut}
            onPressIn={() => setOnce(true)}
            onPressOut={() => setOnce(false)}
            style={st.onceSonra}
            hitSlop={8}
          >
            <Etiket renk={renk.vurgu} boyut={10}>{once ? t.utu.once : t.utu.basiliTut}</Etiket>
          </Pressable>
        ) : null}
      </View>

      <View style={[st.alt, { paddingBottom: bottom + 20 }]}>
        <View style={{ gap: 6 }}>
          <Etiket renk={renk.vurgu}>{t.utu.etiket}</Etiket>
          <Text style={st.baslik}>{parca.ad}</Text>
          <Text style={st.kucuk}>{olmadi ? t.utu.olmadi : t.utu.metin}</Text>
        </View>
        <View style={st.cipler}>
          {GUCLER.map((x) => (
            <Cip key={x} yazi={t.utu.guc[x]} secili={x === guc} onPress={() => setGuc(x)} />
          ))}
        </View>
        <View style={{ gap: 12, marginTop: 'auto' }}>
          <Buton
            yazi={t.utu.kaydet}
            onPress={kaydet}
            devreDisi={hesaplaniyor || olmadi || kaydediliyor}
            simge={<Simge ad="tik" boyut={16} renk={renk.zemin} kalinlik={2} />}
          />
          {parca.fotoUtusuz ? (
            <Buton
              yazi={t.utu.geriAl}
              tur="ikincil"
              onPress={() => {
                utuGeriAl(parca.id);
                geriDon();
              }}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  sahne: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  foto: { width: '80%', height: 340, marginTop: 30, ...urunGolgesi(22, 26, 0.6) },
  geri: { position: 'absolute', left: 20, borderColor: renk.cizgiAcik, backgroundColor: 'rgba(15,14,13,0.6)' },
  rozet: { position: 'absolute', right: 24 },
  onceSonra: {
    position: 'absolute',
    bottom: 14,
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: renk.cizgiAcik,
    borderRadius: 20,
    backgroundColor: 'rgba(15,14,13,0.6)',
  },
  alt: { flex: 1, paddingHorizontal: 24, paddingTop: 20, gap: 18 },
  baslik: { fontFamily: yazi.serif, fontSize: 30, lineHeight: 34, color: renk.metin },
  kucuk: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
