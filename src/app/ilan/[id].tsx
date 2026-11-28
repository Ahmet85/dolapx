// Satışa çıkar: parçanın etiketlerinden hazır ilan metni; kopyala / paylaş, satılınca gardıroptan kaldır.
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Buton, Cip, Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { fotoAdresi } from '@/lib/fotoDepo';
import { useGardirop } from '@/lib/gardirop';
import { geriDon } from '@/lib/gezinti';
import { fiyatOner, ILAN_DURUMLARI, ilanBasligi, ilanMetni, varsayilanDurum, type IlanDurumu } from '@/lib/ilan';
import { fiyatOku, para } from '@/lib/ozet';
import { kose, renk, urunGolgesi, yazi } from '@/theme';

export default function IlanEkrani() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, dil } = useDil();
  const { parcalar, sil, hazir } = useGardirop();
  const { top, bottom } = useSafeAreaInsets();
  // null: kullanıcı değiştirmedi, parçadan hesaplanan varsayılan kullanılır
  const [durumSecim, setDurumSecim] = useState<IlanDurumu | null>(null);
  const [fiyatYazi, setFiyatYazi] = useState<string | null>(null);
  const [beden, setBeden] = useState('');
  const [not, setNot] = useState('');
  const [kopyalandi, setKopyalandi] = useState(false);
  const p = parcalar.find((x) => x.id === id);

  if (!p && !hazir) return <View style={st.ekran} />; // depo yüklenirken "bulunamadı" yanıp sönmesin
  if (!p) {
    return (
      <View style={[st.ekran, { paddingTop: top + 60, alignItems: 'center' }]}>
        <Text style={st.kucuk}>{t.detay.bulunamadi}</Text>
      </View>
    );
  }
  const parca = p;
  const durum = durumSecim ?? varsayilanDurum(parca);
  const oneri = fiyatOner(parca, durum);
  const fiyatMetni = fiyatYazi ?? (oneri ? String(oneri) : '');
  const fiyat = fiyatOku(fiyatMetni);
  const metin = ilanMetni(parca, { dil, t, durum, beden, fiyat, not });

  async function kopyala() {
    await Clipboard.setStringAsync(metin);
    setKopyalandi(true);
    setTimeout(() => setKopyalandi(false), 2000);
  }

  async function paylas() {
    try {
      await Share.share({ message: metin, title: ilanBasligi(parca, dil) });
    } catch {
      await kopyala(); // tarayıcı paylaşmayı desteklemiyorsa panoya al
    }
  }

  function satildi() {
    const yap = () => {
      sil(parca.id);
      router.dismissTo('/');
    };
    if (Platform.OS === 'web') {
      if (window.confirm(t.ilan.satildiSoru)) yap();
      return;
    }
    Alert.alert(t.ilan.satildi, t.ilan.satildiSoru, [
      { text: t.detay.vazgec, style: 'cancel' },
      { text: t.ilan.satildiEvet, style: 'destructive', onPress: yap },
    ]);
  }

  return (
    <KeyboardAvoidingView style={st.ekran} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[st.icerik, { paddingTop: top + 12, paddingBottom: bottom + 40 }]} keyboardShouldPersistTaps="handled">
        <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()} style={st.geri}>
          <Simge ad="geri" boyut={18} kalinlik={1.5} />
        </YuvarlakButon>

        <View style={st.ust}>
          <Image source={{ uri: fotoAdresi(parca.foto) }} style={st.foto} contentFit="contain" />
          <View style={{ flex: 1, gap: 6 }}>
            <Etiket renk={renk.vurgu}>{t.ilan.etiket}</Etiket>
            <Text style={st.baslik}>{ilanBasligi(parca, dil) || parca.ad}</Text>
            <Text style={st.kucuk}>{t.ilan.metin}</Text>
          </View>
        </View>

        <View style={st.bolum}>
          <Etiket>{t.ilan.alan.durum}</Etiket>
          <View style={st.cipler}>
            {ILAN_DURUMLARI.map((d) => (
              <Cip key={d} yazi={t.ilan.durumAd[d]} secili={d === durum} onPress={() => setDurumSecim(d)} />
            ))}
          </View>
        </View>

        <View style={st.ikili}>
          <View style={[st.bolum, { flex: 1 }]}>
            <Etiket>{t.ilan.alan.beden}</Etiket>
            <TextInput value={beden} onChangeText={setBeden} placeholder={t.ilan.bedenYer} placeholderTextColor={renk.bosNokta} style={st.girdi} accessibilityLabel={t.ilan.alan.beden} />
          </View>
          <View style={[st.bolum, { flex: 1 }]}>
            <Etiket>{t.ilan.alan.fiyat}</Etiket>
            <TextInput
              value={fiyatMetni}
              onChangeText={setFiyatYazi}
              placeholder="₺"
              placeholderTextColor={renk.bosNokta}
              keyboardType="numeric"
              style={st.girdi}
              accessibilityLabel={t.ilan.alan.fiyat}
            />
          </View>
        </View>
        <Text style={st.kucuk}>
          {parca.fiyat ? t.ilan.fiyatNot(para(parca.fiyat, dil), oneri ? para(oneri, dil) : '—') : t.ilan.fiyatYok}
        </Text>

        <View style={st.bolum}>
          <Etiket>{t.ilan.alan.not}</Etiket>
          <TextInput
            value={not}
            onChangeText={setNot}
            placeholder={t.ilan.notYer}
            placeholderTextColor={renk.bosNokta}
            multiline
            style={[st.girdi, { minHeight: 70, textAlignVertical: 'top' }]}
            accessibilityLabel={t.ilan.alan.not}
          />
        </View>

        <View style={st.bolum}>
          <Etiket>{t.ilan.onizleme}</Etiket>
          <View style={st.onizleme}>
            <Text style={st.onizlemeYazi} selectable>{metin}</Text>
          </View>
        </View>

        <View style={{ gap: 12 }}>
          <Buton yazi={kopyalandi ? t.ilan.kopyalandi : t.ilan.kopyala} onPress={kopyala} simge={<Simge ad="tik" boyut={16} renk={renk.zemin} kalinlik={2} />} />
          <Buton yazi={t.ilan.paylas} tur="ikincil" onPress={paylas} simge={<Simge ad="paylas" boyut={16} kalinlik={1.4} />} />
          <Text style={[st.kucuk, { textAlign: 'center' }]}>{t.ilan.ipucu}</Text>
          <Buton yazi={t.ilan.satildi} tur="ikincil" onPress={satildi} simge={<Simge ad="etiket" boyut={16} kalinlik={1.4} />} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, gap: 22 },
  geri: { alignSelf: 'flex-start' },
  ust: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  foto: { width: 110, height: 140, ...urunGolgesi(12, 16, 0.5) },
  baslik: { fontFamily: yazi.serif, fontSize: 28, lineHeight: 32, color: renk.metin },
  kucuk: { fontFamily: yazi.govde, fontSize: 12, lineHeight: 18, color: renk.ikincil },
  bolum: { gap: 10 },
  ikili: { flexDirection: 'row', gap: 12 },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  girdi: {
    fontFamily: yazi.govde,
    fontSize: 15,
    color: renk.metin,
    borderWidth: 1,
    borderColor: renk.cizgi,
    borderRadius: kose.kart,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  onizleme: { borderWidth: 1, borderColor: renk.cizgi, borderRadius: kose.kart, padding: 16, backgroundColor: 'rgba(255,255,255,0.02)' },
  onizlemeYazi: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 20, color: renk.metin },
});
