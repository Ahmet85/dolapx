// Kombinler sekmesi: üstte "Kaydettiklerim / Örnekler" seçimi. Bölüm değişince de liste baştan başlar.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { KombinListesi } from '@/components/KombinListesi';
import { OrnekListesi } from '@/components/OrnekListesi';
import { Cip } from '@/components/Ortak';
import { useDil } from '@/i18n';
import { basaDon } from '@/lib/basaDon';
import { useKombinler } from '@/lib/kombinler';
import { useOrnekler } from '@/lib/ornekler';
import { renk } from '@/theme';

type Bolum = 'kayitli' | 'ornek';

export default function Kombinler() {
  const { t } = useDil();
  const { bolum: istenen } = useLocalSearchParams<{ bolum?: Bolum }>();
  const { kombinler, hazir: kombinHazir } = useKombinler();
  const { ornekler, hazir: ornekHazir } = useOrnekler();
  const [secim, setSecim] = useState<Bolum | null>(null);
  const [acilan, setAcilan] = useState<Bolum[]>([]);
  // Hiç kaydı olmayan ama örneği olan doğrudan örnekleri görür
  const bolum = istenen ?? secim ?? (!kombinler.length && ornekler.length ? 'ornek' : 'kayitli');

  useEffect(() => basaDon('kombinler'), [bolum]);

  if (!kombinHazir || !ornekHazir) return <View style={st.ekran} />;
  const sec = (b: Bolum) => {
    setAcilan((x) => [...new Set([...x, bolum, b])]);
    setSecim(b);
    if (istenen) router.setParams({ bolum: undefined });
  };
  const secici = (
    <View style={st.secici}>
      <Cip yazi={t.kombin.kayitlilar(kombinler.length)} secili={bolum === 'kayitli'} onPress={() => sec('kayitli')} />
      <Cip yazi={t.kombin.ornekler(ornekler.length)} secili={bolum === 'ornek'} onPress={() => sec('ornek')} />
    </View>
  );
  const goster = (b: Bolum) => bolum === b || acilan.includes(b);
  return (
    <View style={st.ekran}>
      {goster('kayitli') ? <View style={bolum === 'kayitli' ? st.ekran : st.gizli}><KombinListesi secici={secici} /></View> : null}
      {goster('ornek') ? <View style={bolum === 'ornek' ? st.ekran : st.gizli}><OrnekListesi secici={secici} /></View> : null}
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  gizli: { display: 'none' },
  secici: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
});
