// Profil: dil, gardırop (cinsiyet), tarz, şehir, yedek ve aktarma. Apple ile giriş Supabase ile gelecek.
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Buton, Cip, Etiket } from '@/components/Ortak';
import { SehirSecici, TarzSecici } from '@/components/ProfilSecicileri';
import { StilistAyari } from '@/components/StilistAyari';
import { Simge } from '@/components/Simge';
import { APP_NAME } from '@/config';
import { useDil } from '@/i18n';
import { dosyaAdi, paketHazirla, paketOku } from '@/lib/aktarim';
import { bakimIceAktar, bakimVerisi } from '@/lib/bakimDurum';
import { dosyaKaydet, dosyaSec, dosyaSecilebilir } from '@/lib/dosya';
import { useGardirop } from '@/lib/gardirop';
import { useKombinler } from '@/lib/kombinler';
import { useOrnekler } from '@/lib/ornekler';
import { useProfil } from '@/lib/profil';
import { renk, yazi } from '@/theme';

export default function Profil() {
  const { t, dil, dilDegistir } = useDil();
  const { cinsiyet, cinsiyetSec, tarzlar, magazalar, sehir, tesettur, guncelle } = useProfil();
  const ust = useSafeAreaInsets().top;
  const gardirop = useGardirop();
  const kombin = useKombinler();
  const ornek = useOrnekler();
  const [islem, setIslem] = useState<'disa' | 'ice' | null>(null);
  const [aktarimNotu, setAktarimNotu] = useState('');

  function uyar(m: string) {
    setAktarimNotu(m);
    if (Platform.OS === 'web') window.alert(m);
    else Alert.alert(m);
  }

  function sor(m: string): Promise<boolean> {
    if (Platform.OS === 'web') return Promise.resolve(window.confirm(m));
    return new Promise((coz) =>
      Alert.alert(m, undefined, [
        { text: t.aktarim.guncelleHayir, style: 'cancel', onPress: () => coz(false) },
        { text: t.aktarim.guncelleEvet, onPress: () => coz(true) },
      ], { cancelable: true, onDismiss: () => coz(false) }),
    );
  }

  async function disaAktar() {
    if (!gardirop.parcalar.length) return uyar(t.aktarim.bos);
    setIslem('disa');
    try {
      const paket = await paketHazirla(gardirop.parcalar, kombin.kombinler, ornek.ornekler, await bakimVerisi());
      await dosyaKaydet(dosyaAdi(), JSON.stringify(paket));
    } catch {
      uyar(t.aktarim.hata);
    } finally {
      setIslem(null);
    }
  }

  async function iceAktar() {
    if (!dosyaSecilebilir) return uyar(t.aktarim.telefonda);
    const icerik = await dosyaSec();
    if (icerik === null) return;
    const paket = paketOku(icerik);
    if (!paket) return uyar(t.aktarim.gecersiz);
    const varolan = new Set(gardirop.parcalar.map((p) => p.id));
    const ortak = paket.parcalar.filter((p) => varolan.has(p.id)).length;
    const guncelle = ortak > 0 && (await sor(t.aktarim.guncelleSor(ortak)));
    setIslem('ice');
    try {
      const { eklenen, guncellenen, atlanan } = await gardirop.iceAktar(paket.parcalar, guncelle);
      const idler = new Set([...gardirop.parcalar, ...eklenen].map((p) => p.id));
      kombin.iceAktar(paket.kombinler.filter((k) => k.parcaIdler.every((id) => idler.has(id))));
      if (paket.bakim.urunler.length || paket.bakim.liste.length) await bakimIceAktar(paket.bakim);
      const ornekSayisi = paket.ornekler.length ? await ornek.iceAktar(paket.ornekler) : 0;
      uyar([t.aktarim.sonuc(eklenen.length, atlanan, paket.hatali, guncellenen), ornekSayisi ? t.aktarim.ornek(ornekSayisi) : ''].filter(Boolean).join(' '));
    } catch {
      uyar(t.aktarim.hata);
    } finally {
      setIslem(null);
    }
  }

  return (
    <ScrollView style={st.ekran} contentContainerStyle={[st.icerik, { paddingTop: ust + 16 }]}>
      <Text style={st.logo}>{APP_NAME.toUpperCase()}</Text>
      <Text style={st.baslik}>{t.profil.baslik}</Text>

      <View style={st.bolum}>
        <Etiket>{t.profil.dil}</Etiket>
        <View style={st.cipler}>
          <Cip yazi="Türkçe" secili={dil === 'tr'} onPress={() => dilDegistir('tr')} />
          <Cip yazi="English" secili={dil === 'en'} onPress={() => dilDegistir('en')} />
        </View>
      </View>

      <View style={st.bolum}>
        <Etiket>{t.profil.cinsiyet}</Etiket>
        <View style={st.cipler}>
          <Cip yazi={t.profil.kadin} secili={cinsiyet === 'kadin'} onPress={() => cinsiyetSec('kadin')} />
          <Cip yazi={t.profil.erkek} secili={cinsiyet === 'erkek'} onPress={() => cinsiyetSec('erkek')} />
          <Cip yazi={t.profil.belirtme} secili={cinsiyet === null} onPress={() => cinsiyetSec(null)} />
        </View>
        <Text style={st.not}>{t.profil.cinsiyetNot}</Text>
      </View>

      <View style={st.bolum}>
        <Etiket>{t.profil.tesettur}</Etiket>
        <View style={st.cipler}>
          <Cip yazi={t.profil.kapali} secili={!tesettur} onPress={() => guncelle({ tesettur: false })} />
          <Cip yazi={t.profil.acik} secili={tesettur} onPress={() => guncelle({ tesettur: true })} />
        </View>
        <Text style={st.not}>{t.profil.tesetturNot}</Text>
      </View>

      <View style={st.bolum}>
        <Etiket>{t.profil.tarz}</Etiket>
        <TarzSecici secili={tarzlar} onDegis={(x) => guncelle({ tarzlar: x })} />
        <Text style={st.not}>{t.profil.tarzNot}</Text>
      </View>

      <View style={st.bolum}>
        <Etiket>{t.profil.sehir}</Etiket>
        <SehirSecici secili={sehir} onSec={(x) => guncelle({ sehir: x })} />
        <Text style={st.not}>{t.profil.sehirNot}</Text>
      </View>

      <Pressable accessibilityRole="link" onPress={() => router.push('/magazalar')} style={({ pressed }) => [st.bolum, st.satir, { opacity: pressed ? 0.7 : 1 }]}>
        <View style={{ flex: 1, gap: 4 }}>
          <Etiket>{t.magazalar.etiket}</Etiket>
          <Text style={st.satirAd}>{t.magazalar.baslik}</Text>
          <Text style={st.not}>{magazalar.length ? magazalar.join(', ') : t.magazalar.profilNot}</Text>
        </View>
        <View style={{ transform: [{ scaleX: -1 }] }}><Simge ad="geri" boyut={16} renk={renk.vurgu} kalinlik={1.5} /></View>
      </Pressable>

      <Pressable accessibilityRole="link" onPress={() => router.push('/analiz')} style={({ pressed }) => [st.bolum, st.satir, { opacity: pressed ? 0.7 : 1 }]}>
        <View style={{ flex: 1, gap: 4 }}>
          <Etiket>{t.analiz.etiket}</Etiket>
          <Text style={st.satirAd}>{t.analiz.baslik}</Text>
        </View>
        <View style={{ transform: [{ scaleX: -1 }] }}><Simge ad="geri" boyut={16} renk={renk.vurgu} kalinlik={1.5} /></View>
      </Pressable>

      <Pressable accessibilityRole="link" onPress={() => router.push('/uzerimde')} style={({ pressed }) => [st.bolum, st.satir, { opacity: pressed ? 0.7 : 1 }]}>
        <View style={{ flex: 1, gap: 4 }}>
          <Etiket>{t.uzerimde.etiket}</Etiket>
          <Text style={st.satirAd}>{t.uzerimde.baslik}</Text>
          <Text style={st.not}>{t.uzerimde.profilNot}</Text>
        </View>
        <View style={{ transform: [{ scaleX: -1 }] }}><Simge ad="geri" boyut={16} renk={renk.vurgu} kalinlik={1.5} /></View>
      </Pressable>

      <StilistAyari />

      <View style={st.bolum}>
        <Etiket>{t.aktarim.etiket}</Etiket>
        <Buton
          yazi={islem === 'disa' ? t.aktarim.disaHazirlaniyor : t.aktarim.disa}
          tur="ikincil"
          onPress={disaAktar}
          devreDisi={!!islem}
          simge={islem === 'disa' ? <ActivityIndicator size="small" color={renk.vurgu} /> : <Simge ad="paylas" boyut={16} kalinlik={1.4} />}
        />
        <Buton
          yazi={islem === 'ice' ? t.aktarim.iceOkunuyor : t.aktarim.ice}
          tur="ikincil"
          onPress={iceAktar}
          devreDisi={!!islem}
          simge={islem === 'ice' ? <ActivityIndicator size="small" color={renk.vurgu} /> : <Simge ad="galeri" boyut={16} kalinlik={1.4} />}
        />
        {aktarimNotu ? <Text style={[st.not, { color: renk.metin }]}>{aktarimNotu}</Text> : null}
        <Text style={st.not}>{t.aktarim.not}</Text>
      </View>

      <Pressable accessibilityRole="button" onPress={() => guncelle({ kurulumBitti: false })} hitSlop={8}>
        <Text style={[st.not, { color: renk.vurgu }]}>{t.profil.kurulum}</Text>
      </Pressable>

      <Text style={st.surum}>{t.profil.surum} {Constants.expoConfig?.version ?? '1.0.0'}
        {process.env.EXPO_PUBLIC_YAYIN ? ` · ${process.env.EXPO_PUBLIC_YAYIN}` : ''}
      </Text>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, paddingBottom: 40, gap: 22 },
  logo: { fontFamily: yazi.serifKalin, fontSize: 20, letterSpacing: 6.4, color: renk.vurgu, minHeight: 44, textAlignVertical: 'center', lineHeight: 44 },
  baslik: { fontFamily: yazi.serif, fontSize: 46, lineHeight: 50, color: renk.metin },
  bolum: { gap: 12, paddingTop: 18, borderTopWidth: 1, borderTopColor: renk.cizgi },
  satir: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  satirAd: { fontFamily: yazi.serif, fontSize: 24, color: renk.metin },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  surum: { fontFamily: yazi.govde, fontSize: 12, color: renk.soluk, marginTop: 20 },
});
