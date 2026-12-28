// Kombin detayı: büyük kolaj (giyilmiş görseli varsa o), parçalar, bugün giydim, düzenle, sil.
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KombinKolaj } from '@/components/KombinKolaj';
import { OrnekGorsel } from '@/components/OrnekGorsel';
import { KombinParfumu } from '@/components/KombinParfumu';
import { Buton, Etiket, YuvarlakButon } from '@/components/Ortak';
import { GecisScroll, KaydirmaliGecis } from '@/components/KaydirmaliGecis';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { fotoAdresi } from '@/lib/fotoDepo';
import { ayniGun, useGardirop } from '@/lib/gardirop';
import { geriDon, komsular, siraAl, siraKaydet } from '@/lib/gezinti';
import { onYukle } from '@/lib/onYukle';
import { kombinOgeleri, useKombinler } from '@/lib/kombinler';
import { kombinGorseli, useOrnekler } from '@/lib/ornekler';
import { AKIS_ACIK } from '@/lib/akis';
import { akistaPaylas } from '@/lib/akisGit';
import { bedenDestekleniyor } from '@/lib/beden';
import { altKategoriBul } from '@/lib/kategoriler';
import { renk, urunGolgesi, ustuZemin, yazi } from '@/theme';

export default function KombinDetay() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, dil } = useDil();
  const { parcalar, bugunGiydim } = useGardirop();
  const { kombinler, giydim, sil, guncelle } = useKombinler();
  const { ornekler } = useOrnekler();
  const { top, bottom } = useSafeAreaInsets();
  const k = kombinler.find((x) => x.id === id);

  // Kaydırınca gelecek kombinlerin parça fotoğrafları önceden yüklensin
  useEffect(() => {
    const s = siraAl('kombin', id, kombinler.map((x) => x.id));
    const idler = komsular(s, id).flatMap((kid) => kombinler.find((x) => x.id === kid)?.parcaIdler ?? []);
    onYukle(idler.map((pid) => fotoAdresi(parcalar.find((x) => x.id === pid)?.foto)));
  }, [id, kombinler, parcalar]);

  if (!k) {
    return (
      <View style={[st.ekran, { paddingTop: top + 60, alignItems: 'center' }]}>
        <Text style={st.bilgi}>{t.kombin.bulunamadi}</Text>
      </View>
    );
  }

  const kombin = k;
  const ogeler = kombinOgeleri(kombin, parcalar);
  const giyilmis = kombinGorseli(kombin.parcaIdler, ornekler);
  const eksik = ogeler.length < kombin.parcaIdler.length;
  const parfum = kombin.parfumId ? parcalar.find((p) => p.id === kombin.parfumId) : undefined;
  const giyildi = ayniGun(kombin.sonGiyilme);

  function giy() {
    ogeler.forEach((o) => bugunGiydim(o.parca.id));
    if (parfum) bugunGiydim(parfum.id);
    giydim(kombin.id);
  }

  function silSor() {
    const yap = () => {
      sil(kombin.id);
      geriDon();
    };
    if (Platform.OS === 'web') {
      if (window.confirm(t.kombin.silSoru)) yap();
      return;
    }
    Alert.alert(t.kombin.sil, t.kombin.silSoru, [
      { text: t.detay.vazgec, style: 'cancel' },
      { text: t.detay.silEvet, style: 'destructive', onPress: yap },
    ]);
  }

  const sira = siraAl('kombin', kombin.id, kombinler.map((x) => x.id));

  return (
    <View style={st.ekran}>
      <KaydirmaliGecis liste={sira} id={kombin.id} onGit={(yeni) => router.setParams({ id: yeni })} onKapat={geriDon} sayacUst={top + 12}>
      <GecisScroll key={kombin.id} contentContainerStyle={{ paddingBottom: bottom + 32 }}>
        <View style={{ paddingTop: top + 60, paddingHorizontal: 16 }}>
          {giyilmis ? <OrnekGorsel ornek={giyilmis} /> : <KombinKolaj ogeler={ogeler} parfum={parfum} yukseklik={440} />}
          <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()} style={[st.yuvarlak, st.sol, { top: top + 4 }]}>
            <Simge ad="geri" boyut={18} kalinlik={1.5} />
          </YuvarlakButon>
          <YuvarlakButon etiket={t.kombin.sil} onPress={silSor} style={[st.yuvarlak, st.sag, { top: top + 4 }]}>
            <Simge ad="cop" boyut={18} kalinlik={1.4} />
          </YuvarlakButon>
        </View>

        <View style={st.icerik}>
          <View style={{ gap: 6 }}>
            <Etiket renk={renk.vurgu}>{t.detay.giyilme(kombin.giyilmeSayisi)}</Etiket>
            <Text style={st.ad}>{kombin.ad || t.kombin.varsayilanAd}</Text>
            {eksik ? <Text style={st.bilgi}>{t.kombin.eksikParca}</Text> : null}
          </View>

          <View style={st.liste}>
            <View style={st.satir}>
              <Etiket>{t.kombin.parcalar}</Etiket>
            </View>
            {ogeler.map((o) => (
              <Pressable
                key={o.parca.id}
                accessibilityRole="link"
                onPress={() => {
                  siraKaydet('parca', ogeler.map((x) => x.parca.id));
                  router.push({ pathname: '/parca/[id]', params: { id: o.parca.id } });
                }}
                style={({ pressed }) => [st.satir, { opacity: pressed ? 0.7 : 1 }]}
              >
                <View style={st.parcaSol}>
                  <Image source={{ uri: fotoAdresi(o.parca.foto) }} style={st.parcaFoto} contentFit="contain" />
                  <Text style={st.parcaAd} numberOfLines={1}>{o.parca.ad}</Text>
                </View>
                <Text style={st.deger}>{altKategoriBul(o.parca.kategori, o.parca.altKategori)?.ad[dil] ?? ''}</Text>
              </Pressable>
            ))}
          </View>

          <KombinParfumu parfum={parfum} onSec={(parfumId) => guncelle(kombin.id, { parfumId })} />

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
                onPress={() => router.push({ pathname: '/uzerimde', params: { parcalar: kombin.parcaIdler.join(',') } })}
                simge={<Simge ad="kisi" boyut={16} kalinlik={1.4} />}
              />
            ) : null}
            <Buton
              yazi={t.kombin.duzenle}
              tur="ikincil"
              onPress={() => router.push({ pathname: '/kombin-kur', params: { id: kombin.id } })}
              simge={<Simge ad="kalem" boyut={16} kalinlik={1.4} />}
            />
            {AKIS_ACIK && ogeler.length > 1 ? (
              <Buton yazi={t.akis.akistaPaylas} tur="ikincil" onPress={() => akistaPaylas({ kombin: kombin.id })} simge={<Simge ad="paylas" boyut={16} kalinlik={1.4} />} />
            ) : null}
          </View>
        </View>
      </GecisScroll>
      </KaydirmaliGecis>
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  yuvarlak: { position: 'absolute', borderColor: renk.cizgiAcik, backgroundColor: ustuZemin },
  sol: { left: 20 },
  sag: { right: 20 },
  icerik: { paddingHorizontal: 24, paddingTop: 24, gap: 24 },
  ad: { fontFamily: yazi.serif, fontSize: 38, lineHeight: 42, color: renk.metin },
  liste: { borderTopWidth: 1, borderTopColor: renk.cizgi },
  satir: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, borderBottomWidth: 1, borderBottomColor: renk.cizgi },
  parcaSol: { flexDirection: 'row', alignItems: 'center', gap: 12, flexShrink: 1 },
  parcaFoto: { width: 40, height: 40, ...urunGolgesi(3, 5, 0.5) },
  parcaAd: { fontFamily: yazi.serif, fontSize: 20, color: renk.metin, flexShrink: 1 },
  deger: { fontFamily: yazi.govde, fontSize: 13, color: renk.ikincil },
  bilgi: { fontFamily: yazi.govde, fontSize: 13, color: renk.ikincil },
});
