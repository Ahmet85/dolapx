// Parça fotoğrafı tam ekran: iki parmakla büyüt (kumaş, düğme, dikiş), çift dokun; büyütülmemişken
// sağa/sola kaydırınca geldiğin listedeki komşu parça, aşağı çekince kapanır.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { YakinlasanGorsel } from '@/components/YakinlasanGorsel';
import { useDil } from '@/i18n';
import { fotoAdresi } from '@/lib/fotoDepo';
import { useGardirop } from '@/lib/gardirop';
import { geriDon, komsular, siraAl, sonGoruleniYaz } from '@/lib/gezinti';
import { onYukle } from '@/lib/onYukle';
import { renk, yazi } from '@/theme';

export default function ParcaGorselTamEkran() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, dil } = useDil();
  const { parcalar } = useGardirop();
  const { top, bottom } = useSafeAreaInsets();
  const p = parcalar.find((x) => x.id === id);
  const sira = siraAl('parca', id, parcalar.map((x) => x.id));
  const konum = sira.indexOf(id);

  useEffect(() => {
    sonGoruleniYaz('parca', id);
    const s = siraAl('parca', id, parcalar.map((x) => x.id));
    onYukle(komsular(s, id).map((k) => fotoAdresi(parcalar.find((x) => x.id === k)?.foto)));
  }, [id, parcalar]);

  const kaydir = (yon: 1 | -1) => {
    const hedef = sira[konum + yon];
    if (!hedef) return false;
    router.setParams({ id: hedef });
    return true;
  };

  return (
    <View style={st.ekran}>
      {p ? <YakinlasanGorsel key={p.id} uri={fotoAdresi(p.foto)} onKaydir={kaydir} onKapat={geriDon} /> : null}

      <View style={[st.ust, { top: top + 4 }]} pointerEvents="box-none">
        <YuvarlakButon etiket={dil === 'tr' ? 'Kapat' : 'Close'} onPress={() => geriDon()} style={st.yuvarlak}>
          <Simge ad="kapat" boyut={18} kalinlik={1.5} />
        </YuvarlakButon>
      </View>

      <View style={[st.alt, { bottom: bottom + 16 }]} pointerEvents="none">
        {p ? <Text style={st.ad}>{p.ad}</Text> : null}
        {sira.length > 1 ? <Text style={st.ipucu}>{`${konum + 1} / ${sira.length}`}</Text> : null}
        <Text style={st.ipucu}>{t.ornek.buyutIpucu}</Text>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: '#000' },
  ust: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center' },
  yuvarlak: { borderColor: renk.cizgiAcik, backgroundColor: 'rgba(15,14,13,0.6)' },
  alt: { position: 'absolute', left: 24, right: 24, alignItems: 'center', gap: 4 },
  ad: { fontFamily: yazi.serifItalik, fontSize: 22, color: renk.metin, textShadowColor: '#000', textShadowRadius: 8 },
  ipucu: { fontFamily: yazi.govde, fontSize: 12, color: renk.ikincil, textShadowColor: '#000', textShadowRadius: 6 },
});
