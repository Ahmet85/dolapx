// Alışveriş listesine giden çanta düğmesi; üstünde listede kaç şey olduğu yazar.
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useDil } from '@/i18n';
import { profilinListesi } from '@/lib/bakim';
import { useBakim } from '@/lib/bakimDurum';
import { useProfil } from '@/lib/profil';
import { renk, yazi } from '@/theme';
import { YuvarlakButon } from './Ortak';
import { Simge } from './Simge';

export function ListeButonu() {
  const { t } = useDil();
  const liste = profilinListesi(useBakim(), useProfil().cinsiyet);
  return (
    <YuvarlakButon etiket={`${t.liste.baslik}: ${liste.length}`} onPress={() => router.navigate('/liste')}>
      <Simge ad="sepet" boyut={18} renk={liste.length ? renk.vurgu : undefined} />
      {liste.length ? (
        <View style={st.rozet}><Text style={st.sayi}>{liste.length}</Text></View>
      ) : null}
    </YuvarlakButon>
  );
}

const st = StyleSheet.create({
  rozet: { position: 'absolute', top: -3, right: -3, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  sayi: { fontFamily: yazi.govdeKalin, fontSize: 10, color: renk.zemin },
});
