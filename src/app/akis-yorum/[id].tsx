// Bir paylaşımın yorumları.
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GecisScroll, KaydirmaliGecis } from '@/components/KaydirmaliGecis';
import { Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { akisIste, gecenSure, type AkisYorumu } from '@/lib/akis';
import { geriDon } from '@/lib/gezinti';
import { sor } from '@/lib/sor';
import { renk, yazi } from '@/theme';

export default function AkisYorumlari() {
  const { id, ad } = useLocalSearchParams<{ id: string; ad?: string }>();
  const { t, dil } = useDil();
  const { top, bottom } = useSafeAreaInsets();
  const [liste, setListe] = useState<AkisYorumu[] | null>(null);
  const [metin, setMetin] = useState('');
  const [gidiyor, setGidiyor] = useState(false);
  const [hata, setHata] = useState('');

  const yukle = useCallback(
    () =>
      akisIste<{ yorumlar: AkisYorumu[] }>('yorumlar', { id }).then((r) => {
        if (r.hata) return setHata(t.akis.hata[r.hata]);
        setHata('');
        setListe(r.yorumlar);
      }),
    [id, t],
  );
  useEffect(() => { yukle(); }, [yukle]);

  async function gonder() {
    if (!metin.trim() || gidiyor) return;
    setGidiyor(true);
    const r = await akisIste('yorum', { id, metin });
    setGidiyor(false);
    if (r.hata) return setHata(t.akis.hata[r.hata]);
    setMetin('');
    yukle();
  }

  async function sil(y: AkisYorumu) {
    if (!(await sor(t.akis.yorumSilSor, t.akis.sil, t.ekle.vazgec))) return;
    const r = await akisIste('yorumSil', { id: y.id });
    if (r.hata) return setHata(t.akis.hata[r.hata]);
    yukle();
  }

  return (
    <KeyboardAvoidingView style={st.ekran} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <KaydirmaliGecis onKapat={geriDon}>
        <GecisScroll style={{ flex: 1 }} contentContainerStyle={[st.icerik, { paddingTop: top + 12 }]} keyboardShouldPersistTaps="handled">
          <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()}>
            <Simge ad="geri" boyut={18} kalinlik={1.5} />
          </YuvarlakButon>
          <View style={{ gap: 6 }}>
            <Etiket renk={renk.vurgu}>{t.akis.yorumlar}</Etiket>
            {ad ? <Text style={st.baslik}>{ad}</Text> : null}
          </View>
          {hata ? <Text style={[st.zaman, { color: renk.vurgu }]}>{hata}</Text> : null}
          {!liste && !hata ? <ActivityIndicator color={renk.vurgu} /> : null}
          {liste && !liste.length ? <Text style={st.zaman}>{t.akis.yorumYok}</Text> : null}
          {liste?.map((y) => (
            <View key={y.id} style={st.yorum}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={st.zaman}><Text style={st.kim}>{y.uyeAd}</Text>{`  ${t.akis.once(gecenSure(y.zaman))}`}</Text>
                <Text style={st.metin}>{y.metin}</Text>
              </View>
              {y.silebilir ? (
                <Pressable accessibilityRole="button" accessibilityLabel={`${t.akis.sil}: ${y.metin}`} onPress={() => sil(y)} style={st.dokun}>
                  <Simge ad="cop" boyut={16} renk={renk.soluk} />
                </Pressable>
              ) : null}
            </View>
          ))}
        </GecisScroll>
        <View style={[st.alt, { paddingBottom: Math.max(bottom, 12) }]}>
          <TextInput value={metin} onChangeText={setMetin} onSubmitEditing={gonder} maxLength={300} placeholder={t.akis.yorumYaz} placeholderTextColor={renk.soluk} style={st.girdi} accessibilityLabel={t.akis.yorumYaz} returnKeyType="send" />
          <Pressable accessibilityRole="button" accessibilityLabel={t.akis.gonder} disabled={gidiyor || !metin.trim()} onPress={gonder} style={st.dokun}>
            <Etiket renk={metin.trim() && !gidiyor ? renk.vurgu : renk.soluk} boyut={11}>{t.akis.gonder}</Etiket>
          </Pressable>
        </View>
      </KaydirmaliGecis>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, paddingBottom: 24, gap: 20 },
  baslik: { fontFamily: yazi.serif, fontSize: 32, lineHeight: 36, color: renk.metin },
  yorum: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  kim: { fontFamily: yazi.govdeYari, fontSize: 13, color: renk.metin },
  zaman: { fontFamily: yazi.govde, fontSize: 12, lineHeight: 18, color: renk.ikincil },
  metin: { fontFamily: yazi.govde, fontSize: 15, lineHeight: 22, color: renk.metin },
  dokun: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  alt: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingTop: 10, borderTopWidth: 1, borderTopColor: renk.cizgi, backgroundColor: renk.zemin },
  girdi: { flex: 1, minHeight: 44, color: renk.metin, fontFamily: yazi.govde, fontSize: 16 },
});
