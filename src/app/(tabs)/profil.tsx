// Profil: dil, gardırop (cinsiyet), tarz, şehir, yedek ve aktarma. Apple ile giriş Supabase ile gelecek.
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Buton, Cip, Etiket } from '@/components/Ortak';
import { SehirSecici, TarzSecici } from '@/components/ProfilSecicileri';
import { StilistAyari } from '@/components/StilistAyari';
import { Simge } from '@/components/Simge';
import { APP_NAME } from '@/config';
import { useDil } from '@/i18n';
import { paketOku } from '@/lib/aktarim';
import { ekleriYukle } from '@/lib/ekler';
import { bakimIceAktar } from '@/lib/bakimDurum';
import { useBasaDonen } from '@/lib/basaDon';
import { dosyaSec, dosyaSecilebilir, secileniBirak } from '@/lib/dosya';
import { useGardirop } from '@/lib/gardirop';
import { useKombinler } from '@/lib/kombinler';
import { useOrnekler } from '@/lib/ornekler';
import { bedenBul, bedenYazisi } from '@/lib/olcu';
import { useProfil } from '@/lib/profil';
import { sor as onayla } from '@/lib/sor';
import { useYedekAl, useYedekKaydi, yedektenGeldi } from '@/lib/yedek';
import { renk, yazi } from '@/theme';

export default function Profil() {
  const { t, dil, dilDegistir } = useDil();
  const { cinsiyet, cinsiyetSec, tarzlar, magazalar, sehir, tesettur, olculer, guncelle } = useProfil();
  const ust = useSafeAreaInsets().top;
  const kaydirma = useBasaDonen<ScrollViewInstance>('profil');
  const gardirop = useGardirop();
  const kombin = useKombinler();
  const ornek = useOrnekler();
  const [islem, setIslem] = useState<'ice' | null>(null);
  const { al: yedekAl, hazirlaniyor } = useYedekAl();
  const sonYedek = useYedekKaydi();
  const [yukleme, setYukleme] = useState(0); // yedek yüklenince stilist bağlantısı yeniden okunsun
  const [aktarimNotu, setAktarimNotu] = useState('');

  const bedenler = ([['ust', 'gomlek'], ['alt', 'pantolon'], ['alt', 'jean'], ['ayakkabi', 'bot']] as const)
    .flatMap(([kategori, altKategori]) => {
      const b = bedenBul({ kategori, altKategori }, olculer, cinsiyet);
      return b ? [`${t.olcu.sonucAd[altKategori]} ${bedenYazisi(b)}`] : [];
    })
    .join(' · ');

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
    const s = await yedekAl();
    if (s.durum === 'bos') return uyar(t.aktarim.bos);
    if (s.durum === 'hata') return uyar(t.yedek.hata);
    if (s.eksik) return uyar(t.yedek.eksik(s.eksik));
    setAktarimNotu(t.yedek.nereye);
  }

  async function iceAktar() {
    if (!dosyaSecilebilir) return uyar(t.aktarim.telefonda);
    const icerik = await dosyaSec();
    if (icerik === null) return;
    const paket = paketOku(icerik);
    if (!paket) return uyar(t.aktarim.gecersiz);
    const varolan = new Set(gardirop.parcalar.map((p) => p.id));
    const ortak = paket.parcalar.filter((p) => varolan.has(p.id)).length;
    const yenile = ortak > 0 && (await sor(t.aktarim.guncelleSor(ortak)));
    setIslem('ice');
    try {
      // Önce ekler: yarıda kalırsa dolap hâlâ boştur, dosya baştan yüklenebilir
      const { ekler } = paket;
      const bosDolap = !gardirop.parcalar.length;
      const ekVar = !!ekler.profil;
      await ekleriYukle(ekler, bosDolap);
      if (bosDolap && ekler.profil) guncelle(ekler.profil);
      if (bosDolap && ekler.dil) dilDegistir(ekler.dil);
      kombin.begenileriEkle(ekler.begenilen ?? [], ekler.begenilmeyen ?? [], ekler.nedenler ?? {});
      setYukleme((n) => n + 1);
      const { eklenen, guncellenen, atlanan } = await gardirop.iceAktar(paket.parcalar, yenile);
      if (bosDolap && ekVar && paket.tarih && !paket.hatali) yedektenGeldi(paket.tarih, eklenen.length);
      const idler = new Set([...gardirop.parcalar, ...eklenen].map((p) => p.id));
      kombin.iceAktar(paket.kombinler.filter((k) => k.parcaIdler.every((id) => idler.has(id))));
      const bakimVar = paket.bakim.urunler.length || paket.bakim.liste.length;
      const { urun: bakimSayisi, kiyafet: listeSayisi } = bakimVar ? await bakimIceAktar(paket.bakim) : { urun: 0, kiyafet: 0 };
      const ornekSayisi = paket.ornekler.length ? await ornek.iceAktar(paket.ornekler) : 0;
      const yalnizBakim = !paket.parcalar.length && !paket.hatali && bakimVar > 0;
      uyar([yalnizBakim ? '' : t.aktarim.sonuc(eklenen.length, atlanan, paket.hatali, guncellenen), ornekSayisi ? t.aktarim.ornek(ornekSayisi) : '', listeSayisi || (yalnizBakim && !paket.bakim.urunler.length) ? t.aktarim.liste(listeSayisi) : '', bakimSayisi || (yalnizBakim && paket.bakim.urunler.length && !listeSayisi) ? t.aktarim.bakim(bakimSayisi) : '', bosDolap && ekVar ? t.aktarim.ekler : ''].filter(Boolean).join(' '));
    } catch {
      uyar(t.aktarim.hata);
    } finally {
      secileniBirak();
      setIslem(null);
    }
  }

  return (
    <ScrollView ref={kaydirma} style={st.ekran} contentContainerStyle={[st.icerik, { paddingTop: ust + 16 }]}>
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

      {/* Erkek seçiliyken gereksiz; açık kalmışsa kapatılabilsin diye yine görünür */}
      {cinsiyet !== 'erkek' || tesettur ? (
      <View style={st.bolum}>
        <Etiket>{t.profil.tesettur}</Etiket>
        <View style={st.cipler}>
          <Cip yazi={t.profil.kapali} secili={!tesettur} onPress={() => guncelle({ tesettur: false })} />
          <Cip yazi={t.profil.acik} secili={tesettur} onPress={() => guncelle({ tesettur: true })} />
        </View>
        <Text style={st.not}>{t.profil.tesetturNot}</Text>
      </View>
      ) : null}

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

      <Pressable accessibilityRole="link" onPress={() => router.push('/olculer')} style={({ pressed }) => [st.bolum, st.satir, { opacity: pressed ? 0.7 : 1 }]}>
        <View style={{ flex: 1, gap: 4 }}>
          <Etiket>{t.olcu.etiket}</Etiket>
          <Text style={st.satirAd}>{t.olcu.baslik}</Text>
          <Text style={st.not}>{bedenler || t.olcu.profilNot}</Text>
        </View>
        <View style={{ transform: [{ scaleX: -1 }] }}><Simge ad="geri" boyut={16} renk={renk.vurgu} kalinlik={1.5} /></View>
      </Pressable>

      <Pressable accessibilityRole="link" onPress={() => router.push('/magazalar')} style={({ pressed }) => [st.bolum, st.satir, { opacity: pressed ? 0.7 : 1 }]}>
        <View style={{ flex: 1, gap: 4 }}>
          <Etiket>{t.magazalar.etiket}</Etiket>
          <Text style={st.satirAd}>{t.magazalar.baslik}</Text>
          <Text style={st.not}>{magazalar.length ? magazalar.join(', ') : t.magazalar.profilNot}</Text>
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

      <View style={st.bolum}>
        <Etiket>{t.aktarim.etiket}</Etiket>
        <Buton
          yazi={hazirlaniyor ? t.aktarim.disaHazirlaniyor : t.aktarim.disa}
          tur="ikincil"
          onPress={disaAktar}
          devreDisi={!!islem || hazirlaniyor}
          simge={hazirlaniyor ? <ActivityIndicator size="small" color={renk.vurgu} /> : <Simge ad="paylas" boyut={16} kalinlik={1.4} />}
        />
        <Buton
          yazi={islem === 'ice' ? t.aktarim.iceOkunuyor : t.aktarim.ice}
          tur="ikincil"
          onPress={iceAktar}
          devreDisi={!!islem || hazirlaniyor}
          simge={islem === 'ice' ? <ActivityIndicator size="small" color={renk.vurgu} /> : <Simge ad="galeri" boyut={16} kalinlik={1.4} />}
        />
        <Text style={st.not}>{sonYedek?.tarih ? t.yedek.son(new Date(sonYedek.tarih).toLocaleDateString(dil === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), sonYedek.parca ?? 0) : t.yedek.hic}</Text>
        {aktarimNotu ? <Text style={[st.not, { color: renk.metin }]}>{aktarimNotu}</Text> : null}
        <Text style={st.not}>{t.aktarim.not}</Text>
      </View>

      {Object.keys(kombin.nedenler).length ? (
        <View style={st.bolum}>
          <Etiket>{t.neden.profilEtiket}</Etiket>
          <Text style={st.not}>{t.neden.profilNot(Object.keys(kombin.nedenler).length)}</Text>
          <Buton
            yazi={t.neden.unut}
            tur="ikincil"
            onPress={async () => {
              if (await onayla(t.neden.unutSor, t.neden.unut, t.aktarim.guncelleHayir)) kombin.nedenleriUnut();
            }}
          />
        </View>
      ) : null}

      <StilistAyari key={yukleme} />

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
