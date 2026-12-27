// Parça fotoğrafı tam ekran: iki parmakla büyüt (kumaş, düğme, dikiş), çift dokun; büyütülmemişken
// sağa/sola kaydırınca geldiğin listedeki komşu parça, aşağı çekince kapanır.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GorunumEtiketi } from '@/components/GorunumEtiketi';
import { YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { TamEkranBilgi, useGeciciYazi } from '@/components/TamEkranBilgi';
import { YakinlasanGorsel } from '@/components/YakinlasanGorsel';
import { useDil } from '@/i18n';
import { fotoAdresi } from '@/lib/fotoDepo';
import { useGardirop } from '@/lib/gardirop';
import { geriDon, komsular, siraAl, sonGoruleniYaz } from '@/lib/gezinti';
import { onYukle } from '@/lib/onYukle';
import { renk, ustuZemin } from '@/theme';

export default function ParcaGorselTamEkran() {
  const { id, yan } = useLocalSearchParams<{ id: string; yan?: string }>();
  const { t, dil } = useDil();
  const { parcalar } = useGardirop();
  const { top, bottom } = useSafeAreaInsets();
  const p = parcalar.find((x) => x.id === id);
  const [yanId, setYanId] = useState<string | null>(yan ? id : null); // ikinci görünümü açık olan parça
  const yanda = !!p?.fotoYan && yanId === id;
  const cevir = p?.fotoYan ? () => setYanId(yanda ? null : id) : undefined;
  const [buyuk, setBuyuk] = useState(false);
  const yazilar = useGeciciYazi(`${id}-${yanda}`, buyuk);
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
      {p ? <YakinlasanGorsel key={`${p.id}-${yanda}`} uri={fotoAdresi(yanda ? p.fotoYan : p.foto)} onKaydir={kaydir} onKapat={geriDon} onDokun={cevir} onBuyuk={setBuyuk} /> : null}

      <View style={[st.ust, { top: top + 4 }]} pointerEvents="box-none">
        <YuvarlakButon etiket={dil === 'tr' ? 'Kapat' : 'Close'} onPress={() => geriDon()} style={st.yuvarlak}>
          <Simge ad="kapat" boyut={18} kalinlik={1.5} />
        </YuvarlakButon>
        {yazilar && cevir ? <GorunumEtiketi ikinci={yanda} /> : null}
      </View>

      {yazilar ? <TamEkranBilgi ad={p?.ad} sayac={sira.length > 1 ? `${konum + 1} / ${sira.length}` : undefined} ipuclari={[...(cevir ? [t.ornek.dokunIpucu] : []), t.ornek.buyutIpucu]} alt={bottom + 8} /> : null}
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: '#000' },
  ust: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  yuvarlak: { borderColor: renk.cizgiAcik, backgroundColor: ustuZemin },
});
