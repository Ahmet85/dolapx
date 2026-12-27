// Örnek kombin görseli tam ekran: sağa/ortaya dokununca sıradaki, sola dokununca önceki görünüm; iki parmakla / çift dokunuşla büyütme; üstten de fotoğraf / 2. fotoğraf / kart seçilir.
// Büyütülmemişken sağa/sola kaydırınca komşu örnek kombin, aşağı çekince kapanır.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Cip, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { OrnekKart } from '@/components/OrnekKart';
import { TamEkranBilgi, useGeciciYazi } from '@/components/TamEkranBilgi';
import { YakinlasanGorsel } from '@/components/YakinlasanGorsel';
import { useDil } from '@/i18n';
import { fotoAdresi } from '@/lib/fotoDepo';
import { geriDon, komsular, siraAl, sonGoruleniYaz } from '@/lib/gezinti';
import { onYukle } from '@/lib/onYukle';
import { ornekGorunumleri, useOrnekler, type OrnekGorunumu } from '@/lib/ornekler';
import { renk, ustuZemin } from '@/theme';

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
  const cevir = gorunumler.length > 1 ? (yon: 1 | -1) => setSecim(gorunumler[(gorunumler.indexOf(gorunum) + yon + gorunumler.length) % gorunumler.length]) : undefined;
  const ref = gorunum === 'ikinci' ? o?.gorsel2 : o?.gorsel;
  const adlar = { ana: o?.kolaj ? t.ornek.kolaj : t.ornek.gercekci, ikinci: t.ornek.ikinci, kart: t.ornek.kart };
  const [buyuk, setBuyuk] = useState(false);
  const yazilar = useGeciciYazi(`${id}-${gorunum}`, buyuk);
  const oran = o?.oran ?? 2 / 3;
  const kartEn = Math.min(width, (height - top - bottom - 210) * oran);

  return (
    <View style={st.ekran}>
      {/* key: görsel değişince yakınlaştırma sıfırlanır */}
      {o && gorunum === 'kart' ? (
        <YakinlasanGorsel key={`kart-${o.id}`} onKaydir={kaydir} onKapat={geriDon} onDokun={cevir} onBuyuk={setBuyuk}>
          <View style={st.kartAlan}>
            <View style={{ width: kartEn, aspectRatio: oran }}>
              <OrnekKart ornek={o} />
            </View>
          </View>
        </YakinlasanGorsel>
      ) : ref ? <YakinlasanGorsel key={ref} uri={fotoAdresi(ref)} onKaydir={kaydir} onKapat={geriDon} onDokun={cevir} onBuyuk={setBuyuk} /> : null}

      <View style={[st.ust, { top: top + 4 }]} pointerEvents="box-none">
        <YuvarlakButon etiket={dil === 'tr' ? 'Kapat' : 'Close'} onPress={() => geriDon()} style={st.yuvarlak}>
          <Simge ad="kapat" boyut={18} kalinlik={1.5} />
        </YuvarlakButon>
        {yazilar && gorunumler.length > 1 ? (
          <View style={st.cipler}>
            {gorunumler.map((g) => (
              <Cip key={g} yazi={adlar[g]} secili={g === gorunum} onPress={() => setSecim(g)} ustte />
            ))}
          </View>
        ) : null}
      </View>

      {yazilar ? <TamEkranBilgi
        ad={o?.ad}
        sayac={sira.length > 1 ? `${konum + 1} / ${sira.length}` : undefined}
        ipuclari={[...(cevir ? [t.ornek.dokunIpucu] : []), t.ornek.buyutIpucu]}
        alt={bottom + 8}
      /> : null}
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: '#000' },
  ust: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  yuvarlak: { borderColor: renk.cizgiAcik, backgroundColor: ustuZemin },
  kartAlan: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  cipler: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 },
});
