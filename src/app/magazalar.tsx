// Favori mağazalar: listeden dokunarak seçilir, olmayan marka yazılarak eklenir. Aramalarda bunlar önce gelir.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GecisScroll, KaydirmaliGecis } from '@/components/KaydirmaliGecis';
import { Cip, Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { geriDon } from '@/lib/gezinti';
import { ayniMagaza, EN_COK_FAVORI, magazaAdi, MAGAZALAR } from '@/lib/magazalar';
import { useProfil } from '@/lib/profil';
import { renk, yazi } from '@/theme';

export default function Magazalar() {
  const { t, dil } = useDil();
  const { magazalar, guncelle } = useProfil();
  const { top, bottom } = useSafeAreaInsets();
  const [yeni, setYeni] = useState('');
  const dolu = magazalar.length >= EN_COK_FAVORI;
  const cikar = (ad: string) => guncelle({ magazalar: magazalar.filter((m) => m !== ad) });
  const ekle = (ad: string) => {
    if (!dolu && !magazalar.some((m) => ayniMagaza(m, ad))) guncelle({ magazalar: [...magazalar, ad] });
  };
  const yazilaniEkle = () => {
    const ad = magazaAdi(yeni);
    if (!ad || dolu) return;
    ekle(ad);
    setYeni('');
  };

  return (
    <KaydirmaliGecis onKapat={geriDon}>
      <GecisScroll style={st.ekran} contentContainerStyle={[st.icerik, { paddingTop: top + 12, paddingBottom: bottom + 40 }]} keyboardShouldPersistTaps="handled">
        <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()}>
          <Simge ad="geri" boyut={18} kalinlik={1.5} />
        </YuvarlakButon>
        <View style={{ gap: 10 }}>
          <Text style={st.baslik}>{t.magazalar.baslik}</Text>
          <Text style={st.not}>{t.magazalar.giris}</Text>
        </View>

        <View style={{ gap: 12 }}>
          <Etiket renk={renk.vurgu}>{t.magazalar.favoriler}</Etiket>
          {magazalar.length ? (
            <View style={st.cipler}>{magazalar.map((m) => <Cip key={m} yazi={`${m}  ×`} secili onPress={() => cikar(m)} />)}</View>
          ) : <Text style={st.not}>{t.magazalar.bos}</Text>}
          {dolu ? <Text style={st.not}>{t.magazalar.dolu(EN_COK_FAVORI)}</Text> : null}
        </View>

        <View style={{ gap: 12 }}>
          <Etiket>{t.magazalar.sec}</Etiket>
          <View style={st.cipler}>{MAGAZALAR.filter((m) => !magazalar.includes(m)).map((m) => <Cip key={m} yazi={m} secili={false} onPress={() => ekle(m)} />)}</View>
        </View>

        <View style={{ gap: 8 }}>
          <Etiket>{t.magazalar.baska}</Etiket>
          <View style={st.yazSatir}>
            <TextInput value={yeni} onChangeText={setYeni} onSubmitEditing={yazilaniEkle} maxLength={30} placeholder={t.magazalar.yer} placeholderTextColor={renk.soluk} style={st.girdi} returnKeyType="done" autoCorrect={false} accessibilityLabel={t.magazalar.baska} />
            <Pressable accessibilityRole="button" accessibilityLabel={t.magazalar.ekleDugme} onPress={yazilaniEkle} style={st.artiButon}>
              <Simge ad="arti" boyut={18} renk={yeni.trim() ? renk.vurgu : renk.soluk} />
            </Pressable>
          </View>
          <Text style={st.not}>{t.magazalar.baskaNot}</Text>
        </View>
      </GecisScroll>
    </KaydirmaliGecis>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, gap: 28 },
  baslik: { fontFamily: yazi.serif, fontSize: 40, lineHeight: 44, color: renk.metin, letterSpacing: -0.4 },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  yazSatir: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  girdi: { flex: 1, minHeight: 44, borderBottomWidth: 1, borderBottomColor: renk.cizgiAcik, color: renk.metin, fontFamily: yazi.govde, fontSize: 16 },
  artiButon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
