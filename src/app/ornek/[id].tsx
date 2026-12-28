// Örnek kombin detayı (sağa/sola: komşu örnek): büyük görsel (dokun: 2. seçenek), stilist notu, parçalar, bugün giydim, üzerimde gör, kombinlerime kaydet.
// Giyilen ya da kaydedilen örnek, Kombinler'e normal kayıtlı kombin olarak girer (giyilme sayısı orada tutulur).
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { Alert, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { OrnekGorsel } from '@/components/OrnekGorsel';
import { Buton, Etiket, YuvarlakButon } from '@/components/Ortak';
import { GecisScroll, KaydirmaliGecis } from '@/components/KaydirmaliGecis';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { AKIS_ACIK } from '@/lib/akis';
import { akistaPaylas } from '@/lib/akisGit';
import { bedenDestekleniyor } from '@/lib/beden';
import { fotoAdresi } from '@/lib/fotoDepo';
import { ayniGun, useGardirop } from '@/lib/gardirop';
import { geriDon, komsular, siraAl, siraKaydet, sonGoruleniAl } from '@/lib/gezinti';
import { onYukle } from '@/lib/onYukle';
import { altKategoriBul } from '@/lib/kategoriler';
import { alinacaklari, kendiGorseli, ornekOgeleri, useOrnekler, type Alinacak } from '@/lib/ornekler';
import { bakimDegistir } from '@/lib/bakimDurum';
import { giydirDestekleniyor } from '@/lib/banaGiydir';
import { listeKimligi } from '@/lib/giydirilen';
import { useKombinler } from '@/lib/kombinler';
import { renk, urunGolgesi, ustuZemin, yazi } from '@/theme';

export default function OrnekDetay() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, dil } = useDil();
  const { ornekler, sil } = useOrnekler();
  const { parcalar, bugunGiydim } = useGardirop();
  const { kombinler, kaydet, giydim } = useKombinler();
  const { top, bottom } = useSafeAreaInsets();
  const o = ornekler.find((x) => x.id === id);

  // Tam ekranda başka örneğe kaydırılıp kapatıldıysa burası da ona geçer
  useFocusEffect(
    useCallback(() => {
      const son = sonGoruleniAl('ornek');
      if (son && son !== id) router.setParams({ id: son });
    }, [id]),
  );
  // Kaydırınca gelecek örneklerin görselleri önceden yüklensin
  useEffect(() => {
    const s = siraAl('ornek', id, ornekler.map((x) => x.id));
    onYukle(komsular(s, id).map((k) => fotoAdresi(ornekler.find((x) => x.id === k)?.gorsel)));
  }, [id, ornekler]);

  if (!o) {
    return (
      <View style={[st.ekran, { paddingTop: top + 60, alignItems: 'center' }]}>
        <Text style={st.bilgi}>{t.ornek.bulunamadi}</Text>
      </View>
    );
  }

  const ornek = o;
  const al = alinacaklari(ornek);
  const alinacakMi = (foto: string) => al.some((a) => a.foto === foto);
  const hepsi = ornekOgeleri(ornek, parcalar);
  const ogeler = hepsi.filter((x) => !alinacakMi(x.parca.foto)); // dolaptakiler
  const eksik = ogeler.length < ornek.parcaIdler.length;
  const anahtar = [...ornek.parcaIdler].sort().join(',');
  const kayitli = kombinler.find((k) => [...k.parcaIdler].sort().join(',') === anahtar);

  const giyildi = ayniGun(kayitli?.sonGiyilme);
  const kayitliKombin = () =>
    kayitli ?? kaydet({ parcaIdler: ogeler.map((x) => x.parca.id), ad: ornek.ad, etkinlik: ornek.etkinlik, kaynak: 'elle' });

  function giy() {
    ogeler.forEach((x) => bugunGiydim(x.parca.id));
    giydim(kayitliKombin().id);
  }

  function aldim(al: Alinacak) {
    bakimDegistir((v) => ({ ...v, liste: v.liste.filter((x) => x.id !== al.listeId) }));
    router.push({ pathname: '/parca-ekle', params: { alinan: al.listeId, kategori: al.kategori, tur: al.altKategori, ...(al.renk ? { renk: al.renk } : {}), ...(al.kumas ? { kumas: al.kumas } : {}) } });
  }

  function gorseliSil() {
    const yap = () => {
      sil(ornek.id);
      geriDon();
    };
    if (Platform.OS === 'web') return window.confirm(t.giydir.silSor) && yap();
    Alert.alert(t.giydir.silSor, undefined, [{ text: t.ekle.vazgec, style: 'cancel' }, { text: t.giydir.sil, style: 'destructive', onPress: yap }]);
  }

  const sira = siraAl('ornek', ornek.id, ornekler.map((x) => x.id));

  return (
    <View style={st.ekran}>
      <KaydirmaliGecis liste={sira} id={ornek.id} onGit={(yeni) => router.setParams({ id: yeni })} onKapat={geriDon} sayacUst={top + 12}>
      <GecisScroll key={ornek.id} contentContainerStyle={{ paddingBottom: bottom + 32 }}>
        <View style={{ paddingTop: top + 60, paddingHorizontal: 16 }}>
          <OrnekGorsel ornek={ornek} />
          <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()} style={[st.yuvarlak, { top: top + 4 }]}>
            <Simge ad="geri" boyut={18} kalinlik={1.5} />
          </YuvarlakButon>
        </View>

        <View style={st.icerik}>
          <View style={{ gap: 6 }}>
            <Etiket renk={renk.vurgu}>{`${t.ornek.seckinAd[ornek.seckin] ?? ornek.seckin} · ${ornek.bolum}`}</Etiket>
            <Text style={st.ad}>{ornek.ad}</Text>
            {ornek.aciklama ? <Text style={st.aciklama}>{ornek.aciklama}</Text> : null}
            {ornek.trend ? <Text style={st.bilgi}>{`${t.ornek.trend}: ${ornek.trend}`}</Text> : null}
            {eksik ? <Text style={st.bilgi}>{t.kombin.eksikParca}</Text> : null}
          </View>

          <View style={st.liste}>
            <View style={st.satir}>
              <Etiket>{t.kombin.parcalar}</Etiket>
            </View>
            {hepsi.map((x) => (
              <Pressable
                key={x.parca.id}
                accessibilityRole="link"
                disabled={alinacakMi(x.parca.foto)}
                onPress={() => {
                  siraKaydet('parca', ogeler.map((y) => y.parca.id));
                  router.push({ pathname: '/parca/[id]', params: { id: x.parca.id } });
                }}
                style={({ pressed }) => [st.satir, { opacity: pressed ? 0.7 : 1 }]}
              >
                <View style={st.parcaSol}>
                  <Image source={{ uri: fotoAdresi(x.parca.foto) }} style={st.parcaFoto} contentFit="contain" />
                  <Text style={st.parcaAd} numberOfLines={1}>{x.parca.ad}</Text>
                </View>
                <Text style={[st.deger, alinacakMi(x.parca.foto) && { color: renk.vurgu }]}>{alinacakMi(x.parca.foto) ? t.giydir.alinacak : (altKategoriBul(x.parca.kategori, x.parca.altKategori)?.ad[dil] ?? '')}</Text>
              </Pressable>
            ))}
          </View>

          {al.length ? (
            <View style={{ gap: 12 }}>
              <Text style={st.bilgi}>{t.giydir.yapayNot}</Text>
              {al.map((a) => (
                <View key={a.listeId} style={{ gap: 8, paddingBottom: al.length > 1 ? 10 : 0 }}>
                  {al.length > 1 ? <Text style={st.parcaAd}>{a.ad}</Text> : null}
                  {a.adres ? <Buton yazi={t.liste.urunuAc} onPress={() => Linking.openURL(a.adres!)} /> : null}
                  <Buton yazi={t.giydir.aldim} tur="ikincil" onPress={() => aldim(a)} simge={<Simge ad="tik" boyut={16} kalinlik={2} />} />
                </View>
              ))}
              {giydirDestekleniyor ? (
                <Buton
                  yazi={t.uzerimde.birlikte}
                  tur="ikincil"
                  onPress={() => router.push({ pathname: '/uzerimde', params: { parcalar: [...ogeler.map((x) => x.parca.id), ...al.map((a) => listeKimligi(a.listeId))].join(',') } })}
                  simge={<Simge ad="kisi" boyut={16} kalinlik={1.4} />}
                />
              ) : null}
            </View>
          ) : (
          <View style={{ gap: 12 }}>
            <Buton
              yazi={giyildi ? t.stil.giyildi : t.stil.giydim}
              onPress={giy}
              devreDisi={giyildi || ogeler.length === 0}
              simge={<Simge ad="tik" boyut={16} renk={renk.zemin} kalinlik={2} />}
            />
            {bedenDestekleniyor && ogeler.length ? (
              <Buton
                yazi={t.uzerimde.ac}
                tur="ikincil"
                onPress={() => router.push({ pathname: '/uzerimde', params: { parcalar: ogeler.map((x) => x.parca.id).join(',') } })}
                simge={<Simge ad="kisi" boyut={16} kalinlik={1.4} />}
              />
            ) : null}
            <Buton
              yazi={kayitli ? t.ornek.kaydedildi : t.ornek.kaydet}
              tur="ikincil"
              onPress={() => router.push({ pathname: '/kombin/[id]', params: { id: kayitliKombin().id } })}
              devreDisi={ogeler.length === 0}
              simge={<Simge ad={kayitli ? 'kalpDolu' : 'kalp'} boyut={16} kalinlik={1.4} />}
            />
            {AKIS_ACIK && ogeler.length > 1 ? (
              <Buton yazi={t.akis.akistaPaylas} tur="ikincil" onPress={() => akistaPaylas({ ornek: ornek.id })} simge={<Simge ad="paylas" boyut={16} kalinlik={1.4} />} />
            ) : null}
          </View>
          )}
          {kendiGorseli(ornek) ? (
            <Pressable accessibilityRole="button" onPress={gorseliSil} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center' }}><Etiket>{t.giydir.sil}</Etiket></Pressable>
          ) : null}
        </View>
      </GecisScroll>
      </KaydirmaliGecis>
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  yuvarlak: { position: 'absolute', left: 20, borderColor: renk.cizgiAcik, backgroundColor: ustuZemin },
  icerik: { paddingHorizontal: 24, paddingTop: 24, gap: 24 },
  ad: { fontFamily: yazi.serif, fontSize: 38, lineHeight: 42, color: renk.metin },
  aciklama: { fontFamily: yazi.govde, fontSize: 15, lineHeight: 23, color: renk.metin, marginTop: 4 },
  liste: { borderTopWidth: 1, borderTopColor: renk.cizgi },
  satir: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, borderBottomWidth: 1, borderBottomColor: renk.cizgi },
  parcaSol: { flexDirection: 'row', alignItems: 'center', gap: 12, flexShrink: 1 },
  parcaFoto: { width: 40, height: 40, ...urunGolgesi(3, 5, 0.5) },
  parcaAd: { fontFamily: yazi.serif, fontSize: 20, color: renk.metin, flexShrink: 1 },
  deger: { fontFamily: yazi.govde, fontSize: 13, color: renk.ikincil },
  bilgi: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
});
