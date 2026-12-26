// Örnek kombin görseli tam ekran: dokununca sıradaki görünüm, iki parmakla / çift dokunuşla büyütme; üstten de fotoğraf / 2. fotoğraf / kart seçilir.
// Büyütülmemişken sağa/sola kaydırınca komşu örnek kombin, aşağı çekince kapanır.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Cip, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { OrnekKart } from '@/components/OrnekKart';
import { YakinlasanGorsel } from '@/components/YakinlasanGorsel';
import { useDil } from '@/i18n';
import { fotoAdresi } from '@/lib/fotoDepo';
import { geriDon, komsular, siraAl, sonGoruleniYaz } from '@/lib/gezinti';
import { onYukle } from '@/lib/onYukle';
import { ornekGorunumleri, useOrnekler, type OrnekGorunumu } from '@/lib/ornekler';
import { renk, yazi } from '@/theme';

export default function OrnekGorselTamEkran() {
  const { id, gorunum: ilk } = useLocalSearchParams<{ id: string; gorunum?: OrnekGorunumu }>();
  const { t, dil } = useDil();
  const { ornekler } = useOrnekler();
  const { top, bottom } = useSafeAreaInsets();
  const o = ornekler.find((x) => x.id === id);
  const { width, height } = useWindowDimensions();
  const [secim, setSecim] = useState<OrnekGorunumu>(ilk ?? 'ana');
  const [sonId, setSonId] = useState(id);
  if (id !== sonId) {
    // Komşu örneğe geçildi: ana görselden başla
    setSonId(id);
    setSecim('ana');
  }
  const sira = siraAl('ornek', id, ornekler.map((x) => x.id));
  const konum = sira.indexOf(id);
  useEffect(() => {
    // Detaya dönünce o da bu örneğe geçsin; komşuların görselleri önceden yüklensin
    sonGoruleniYaz('ornek', id);
    const s = siraAl('ornek', id, ornekler.map((x) => x.id));
    onYukle(komsular(s, id).map((k) => fotoAdresi(ornekler.find((x) => x.id === k)?.gorsel)));
  }, [id, ornekler]);
  const kaydir = (yon: 1 | -1) => {
    const hedef = sira[konum + yon];
    if (!hedef) return false;
    router.setParams({ id: hedef, gorunum: 'ana' });
    return true;
  };

  const gorunumler = o ? ornekGorunumleri(o) : [];
  const gorunum = gorunumler.includes(secim) ? secim : gorunumler[0];
  const sonraki = gorunumler.length > 1 ? () => setSecim(gorunumler[(gorunumler.indexOf(gorunum) + 1) % gorunumler.length]) : undefined;
  const ref = gorunum === 'ikinci' ? o?.gorsel2 : o?.gorsel;
  const adlar = { ana: o?.kolaj ? t.ornek.kolaj : t.ornek.gercekci, ikinci: t.ornek.ikinci, kart: t.ornek.kart };
  const oran = o?.oran ?? 2 / 3;
  const kartEn = Math.min(width, (height - top - bottom - 210) * oran);

  return (
    <View style={st.ekran}>
      {/* key: görsel değişince yakınlaştırma sıfırlanır */}
      {o && gorunum === 'kart' ? (
        <YakinlasanGorsel key={`kart-${o.id}`} onKaydir={kaydir} onKapat={geriDon} onDokun={sonraki}>
          <View style={st.kartAlan}>
            <View style={{ width: kartEn, aspectRatio: oran }}>
              <OrnekKart ornek={o} />
            </View>
          </View>
        </YakinlasanGorsel>
      ) : ref ? <YakinlasanGorsel key={ref} uri={fotoAdresi(ref)} onKaydir={kaydir} onKapat={geriDon} onDokun={sonraki} /> : null}

      <View style={[st.ust, { top: top + 4 }]} pointerEvents="box-none">
        <YuvarlakButon etiket={dil === 'tr' ? 'Kapat' : 'Close'} onPress={() => geriDon()} style={st.yuvarlak}>
          <Simge ad="kapat" boyut={18} kalinlik={1.5} />
        </YuvarlakButon>
        {gorunumler.length > 1 ? (
          <View style={st.cipler}>
            {gorunumler.map((g) => (
              <Cip key={g} yazi={adlar[g]} secili={g === gorunum} onPress={() => setSecim(g)} />
            ))}
          </View>
        ) : null}
      </View>

      <View style={[st.alt, { bottom: bottom + 16 }]} pointerEvents="none">
        {o ? <Text style={st.ad}>{o.ad}</Text> : null}
        {sira.length > 1 ? <Text style={st.ipucu}>{`${konum + 1} / ${sira.length}`}</Text> : null}
        {sonraki ? <Text style={st.ipucu}>{t.ornek.dokunIpucu}</Text> : null}
        <Text style={st.ipucu}>{t.ornek.buyutIpucu}</Text>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: '#000' },
  ust: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  yuvarlak: { borderColor: renk.cizgiAcik, backgroundColor: 'rgba(15,14,13,0.6)' },
  kartAlan: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  cipler: { flexDirection: 'row', gap: 8 },
  alt: { position: 'absolute', left: 24, right: 24, alignItems: 'center', gap: 4 },
  ad: { fontFamily: yazi.serifItalik, fontSize: 22, color: renk.metin, textShadowColor: '#000', textShadowRadius: 8 },
  ipucu: { fontFamily: yazi.govde, fontSize: 12, color: renk.ikincil, textShadowColor: '#000', textShadowRadius: 6 },
});
