// İlk açılış akışı: hoş geldin (dil) → kimin gardırobu → tarz → şehir. Profil'den yeniden açılabilir.
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Buton, Cip, Etiket, Spot } from '@/components/Ortak';
import { SehirSecici, TarzSecici } from '@/components/ProfilSecicileri';
import { Simge } from '@/components/Simge';
import { APP_NAME } from '@/config';
import { useDil } from '@/i18n';
import type { Cinsiyet } from '@/lib/kategoriler';
import { useProfil } from '@/lib/profil';
import { kose, renk, yazi } from '@/theme';

const ADIM_SAYISI = 4;

export default function Hosgeldin() {
  const { t, dil, dilDegistir } = useDil();
  const profil = useProfil();
  const { top, bottom } = useSafeAreaInsets();
  const [adim, setAdim] = useState(0);

  function bitir() {
    profil.guncelle({ kurulumBitti: true });
    router.replace('/');
  }
  const ileri = () => (adim < ADIM_SAYISI - 1 ? setAdim(adim + 1) : bitir());

  const secenekler: { id: Cinsiyet | null; ad: string }[] = [
    { id: 'kadin', ad: t.profil.kadin },
    { id: 'erkek', ad: t.profil.erkek },
    { id: null, ad: t.profil.belirtme },
  ];

  return (
    <KeyboardAvoidingView style={st.ekran} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {adim === 0 ? (
        <View style={[st.sahne, { paddingTop: top }]}>
          <Spot merkez="#2E2925" kenar="#0F0E0D" cy="50%" />
          <View>
            <Simge ad="aski" boyut={120} renk={renk.vurgu} kalinlik={0.7} />
          </View>
          <Text style={st.logo}>{APP_NAME.toUpperCase()}</Text>
        </View>
      ) : (
        <View style={[st.ust, { paddingTop: top + 16 }]}>
          <Text style={st.logoKucuk}>{APP_NAME.toUpperCase()}</Text>
          <View style={st.noktalar}>
            {Array.from({ length: ADIM_SAYISI }, (_, i) => (
              <View key={i} style={[st.nokta, i <= adim && { backgroundColor: renk.vurgu }]} />
            ))}
          </View>
        </View>
      )}

      <ScrollView style={{ flex: 1 }} contentContainerStyle={st.icerik} keyboardShouldPersistTaps="handled">
        {adim === 0 ? (
          <>
            <Etiket renk={renk.vurgu}>{t.hosgeldin.etiket}</Etiket>
            <Text style={st.baslik}>{t.hosgeldin.baslik}</Text>
            <Text style={st.metin}>{t.hosgeldin.metin}</Text>
            <View style={st.cipler}>
              <Cip yazi="Türkçe" secili={dil === 'tr'} onPress={() => dilDegistir('tr')} />
              <Cip yazi="English" secili={dil === 'en'} onPress={() => dilDegistir('en')} />
            </View>
          </>
        ) : null}

        {adim === 1 ? (
          <>
            <Text style={st.baslik}>{t.hosgeldin.gardiropBaslik}</Text>
            <Text style={st.metin}>{t.hosgeldin.gardiropMetin}</Text>
            <View style={{ gap: 10 }}>
              {secenekler.map((s) => {
                const sec = profil.cinsiyet === s.id;
                return (
                  <Pressable
                    key={String(s.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: sec }}
                    onPress={() => profil.cinsiyetSec(s.id)}
                    style={({ pressed }) => [st.secenek, sec && st.secenekSecili, { opacity: pressed ? 0.8 : 1 }]}
                  >
                    <Text style={[st.secenekAd, sec && { color: renk.vurgu }]}>{s.ad}</Text>
                    {sec ? <Simge ad="tik" boyut={16} renk={renk.vurgu} kalinlik={2} /> : null}
                  </Pressable>
                );
              })}
            </View>
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: profil.tesettur }}
              onPress={() => profil.guncelle({ tesettur: !profil.tesettur })}
              style={({ pressed }) => [st.anahtar, profil.tesettur && st.secenekSecili, { opacity: pressed ? 0.8 : 1 }]}
            >
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[st.anahtarAd, profil.tesettur && { color: renk.vurgu }]}>{t.profil.tesettur}</Text>
                <Text style={st.anahtarNot}>{t.profil.tesetturNot}</Text>
              </View>
              <View style={[st.kutu, profil.tesettur && { backgroundColor: renk.vurgu, borderColor: renk.vurgu }]}>
                {profil.tesettur ? <Simge ad="tik" boyut={12} renk={renk.zemin} kalinlik={2.2} /> : null}
              </View>
            </Pressable>
          </>
        ) : null}

        {adim === 2 ? (
          <>
            <Text style={st.baslik}>{t.hosgeldin.tarzBaslik}</Text>
            <Text style={st.metin}>{t.hosgeldin.tarzMetin}</Text>
            <TarzSecici secili={profil.tarzlar} onDegis={(tarzlar) => profil.guncelle({ tarzlar })} />
          </>
        ) : null}

        {adim === 3 ? (
          <>
            <Text style={st.baslik}>{t.hosgeldin.sehirBaslik}</Text>
            <Text style={st.metin}>{t.hosgeldin.sehirMetin}</Text>
            <SehirSecici secili={profil.sehir} onSec={(sehir) => profil.guncelle({ sehir })} />
          </>
        ) : null}
      </ScrollView>

      <View style={[st.butonlar, { paddingBottom: bottom + 16 }]}>
        {adim > 0 ? <Buton yazi={t.hosgeldin.geri} tur="ikincil" onPress={() => setAdim(adim - 1)} style={{ flex: 1 }} /> : null}
        <Buton
          yazi={adim === 0 ? t.hosgeldin.basla : adim === ADIM_SAYISI - 1 ? t.hosgeldin.bitir : t.hosgeldin.devam}
          onPress={ileri}
          style={{ flex: 1.6 }}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  sahne: { height: 360, alignItems: 'center', justifyContent: 'center', gap: 18, overflow: 'hidden' },
  logo: { fontFamily: yazi.serifKalin, fontSize: 28, letterSpacing: 10, color: renk.vurgu },
  ust: { paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  logoKucuk: { fontFamily: yazi.serifKalin, fontSize: 18, letterSpacing: 6, color: renk.vurgu },
  noktalar: { flexDirection: 'row', gap: 6 },
  nokta: { width: 18, height: 2, backgroundColor: renk.cizgiAcik },
  icerik: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 40, gap: 16 },
  baslik: { fontFamily: yazi.serif, fontSize: 40, lineHeight: 44, color: renk.metin, letterSpacing: -0.3 },
  metin: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 21, color: renk.ikincil, marginBottom: 8 },
  cipler: { flexDirection: 'row', gap: 10, marginTop: 8 },
  secenek: {
    minHeight: 64,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: renk.cizgi,
    borderRadius: kose.kart,
  },
  secenekSecili: { borderColor: renk.vurgu, backgroundColor: 'rgba(201,169,110,0.08)' },
  secenekAd: { fontFamily: yazi.serif, fontSize: 26, color: renk.metin },
  anahtar: {
    marginTop: 8,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderColor: renk.cizgi,
    borderRadius: kose.kart,
  },
  anahtarAd: { fontFamily: yazi.govdeOrta, fontSize: 15, color: renk.metin },
  anahtarNot: { fontFamily: yazi.govde, fontSize: 12, lineHeight: 17, color: renk.ikincil },
  kutu: { width: 22, height: 22, borderRadius: 4, borderWidth: 1, borderColor: renk.cizgiAcik, alignItems: 'center', justifyContent: 'center' },
  butonlar: { flexDirection: 'row', gap: 12, paddingHorizontal: 24, paddingTop: 12, borderTopWidth: 1, borderTopColor: renk.cizgi },
});
