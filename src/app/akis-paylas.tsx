// Akış'ta paylaş: kombin seç → kolaj ya da kendi fotoğrafın → ad, not → önizle ve gönder.
// Parametre: kombin=id ya da ornek=id; yoksa kayıtlı kombinlerden seçilir.
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GecisScroll, KaydirmaliGecis } from '@/components/KaydirmaliGecis';
import { KombinKolaj } from '@/components/KombinKolaj';
import { Buton, Cip, Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { akisIste } from '@/lib/akis';
import { akisGorselDestekleniyor, fotoHazirla, kolajCiz } from '@/lib/akisGorsel';
import type { AkisGorseli } from '@/lib/akisGorsel';
import { fotoAdresi } from '@/lib/fotoDepo';
import { useGardirop } from '@/lib/gardirop';
import { geriDon } from '@/lib/gezinti';
import { kombinOgeleri, useKombinler } from '@/lib/kombinler';
import { ornekOgeleri, useOrnekler } from '@/lib/ornekler';
import { kose, renk, yazi } from '@/theme';

export default function AkisPaylas() {
  const { t, dil } = useDil();
  const p = useLocalSearchParams<{ kombin?: string; ornek?: string }>();
  const { parcalar } = useGardirop();
  const { kombinler } = useKombinler();
  const { ornekler } = useOrnekler();
  const { top, bottom } = useSafeAreaInsets();

  const kombin = kombinler.find((k) => k.id === p.kombin);
  const ornek = ornekler.find((o) => o.id === p.ornek);
  const ogeler = kombin ? kombinOgeleri(kombin, parcalar) : ornek ? ornekOgeleri(ornek, parcalar) : [];
  const parfum = kombin?.parfumId ? parcalar.find((x) => x.id === kombin.parfumId) : undefined;
  const anahtar = `${p.kombin ?? ''}|${p.ornek ?? ''}|${ogeler.map((o) => o.parca.id).join(',')}|${parfum?.id ?? ''}`;

  const [kolaj, setKolaj] = useState<{ anahtar: string; g: AkisGorseli } | null>(null);
  const [foto, setFoto] = useState<AkisGorseli | null>(null);
  const [fotoMu, setFotoMu] = useState(false);
  const [ad, setAd] = useState<string | null>(null);
  const [nota, setNota] = useState('');
  const [gidiyor, setGidiyor] = useState(false);
  const [hata, setHata] = useState('');

  useEffect(() => {
    if (!ogeler.length || kolaj?.anahtar === anahtar) return;
    let iptal = false;
    kolajCiz(ogeler, parfum).then((g) => !iptal && setKolaj({ anahtar, g }), () => !iptal && setHata(t.akis.resimOlmadi));
    return () => {
      iptal = true;
    };
    // ogeler her çizimde yeni dizi; değişimini anahtar taşır
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anahtar]);

  const gorsel = fotoMu ? foto : kolaj?.anahtar === anahtar ? kolaj.g : null;
  const baslik = ad ?? kombin?.ad ?? ornek?.ad ?? '';

  async function fotoKullan(uri: string | undefined) {
    if (!uri) return;
    try {
      setFoto(await fotoHazirla(uri));
      setFotoMu(true);
      setHata('');
    } catch {
      setHata(t.akis.resimOlmadi);
    }
  }
  async function galeriden() {
    const s = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (!s.canceled) fotoKullan(s.assets[0]?.uri);
  }

  async function gonder() {
    if (!gorsel) return;
    setGidiyor(true);
    setHata('');
    const r = await akisIste('paylas', {
      ad: baslik.trim(), nota: nota.trim(), ...gorsel,
      parcalar: [...ogeler.map((o) => o.parca), ...(parfum ? [parfum] : [])].map(({ ad: a, kategori, altKategori, renk: r2, desen, kumas }) => ({ ad: a, kategori, altKategori, renk: r2, desen, kumas })),
    });
    setGidiyor(false);
    if (r.hata) return setHata(t.akis.hata[r.hata]);
    router.dismissTo('/akis');
  }

  return (
    <KaydirmaliGecis onKapat={geriDon}>
      <GecisScroll style={st.ekran} contentContainerStyle={[st.icerik, { paddingTop: top + 12, paddingBottom: bottom + 40 }]} keyboardShouldPersistTaps="handled">
        <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()}>
          <Simge ad="geri" boyut={18} kalinlik={1.5} />
        </YuvarlakButon>
        <Text style={st.baslik}>{t.akis.paylas}</Text>

        {!akisGorselDestekleniyor ? (
          <Text style={st.not}>{t.akis.yalnizWeb}</Text>
        ) : !ogeler.length ? (
          <>
            <Text style={st.not}>{kombinler.length ? t.akis.kombinSec : t.akis.kombinYok}</Text>
            {!kombinler.length ? <Buton yazi={t.kombin.tarzaGit} onPress={() => router.navigate('/stil')} /> : null}
            <View style={st.izgara}>
              {kombinler.map((k) => (
                <Pressable key={k.id} accessibilityRole="button" accessibilityLabel={k.ad || t.kombin.varsayilanAd} onPress={() => router.setParams({ kombin: k.id })} style={({ pressed }) => [st.kart, { opacity: pressed ? 0.8 : 1 }]}>
                  <KombinKolaj ogeler={kombinOgeleri(k, parcalar)} yukseklik={200} />
                  <Text numberOfLines={1} style={st.kartAd}>{k.ad || t.kombin.varsayilanAd}</Text>
                </Pressable>
              ))}
              {kombinler.length % 2 ? <View style={st.kart} /> : null}
            </View>
          </>
        ) : (
          <>
            <View style={[st.gorsel, { aspectRatio: gorsel?.oran ?? 0.8 }]}>
              {gorsel ? <Image source={{ uri: gorsel.gorsel }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={t.akis.onizleme} /> : <ActivityIndicator color={renk.vurgu} />}
            </View>
            <View style={{ gap: 10 }}>
              <View style={st.cipler}>
                <Cip yazi={t.akis.kolaj} secili={!fotoMu} onPress={() => setFotoMu(false)} />
                {ornek?.gorsel ? <Cip yazi={t.akis.hazirGorsel} secili={false} onPress={() => fotoKullan(fotoAdresi(ornek.gorsel!))} /> : null}
                <Cip yazi={t.akis.fotografim} secili={fotoMu} onPress={galeriden} />
              </View>
              {fotoMu ? <Text style={st.not}>{t.akis.yuzNot}</Text> : null}
            </View>
            <View style={{ gap: 6 }}>
              <Etiket>{t.akis.ad}</Etiket>
              <TextInput value={baslik} onChangeText={setAd} maxLength={60} style={st.girdi} accessibilityLabel={t.akis.ad} />
            </View>
            <View style={{ gap: 6 }}>
              <Etiket>{t.akis.not}</Etiket>
              <TextInput value={nota} onChangeText={setNota} maxLength={300} multiline placeholder={t.akis.notYer} placeholderTextColor={renk.soluk} style={[st.girdi, { minHeight: 70, paddingTop: 10 }]} accessibilityLabel={t.akis.not} />
            </View>
            <Text style={st.not}>{t.akis.kimGorur}</Text>
            <Buton yazi={gidiyor ? t.akis.bekle : t.akis.gonder} onPress={gonder} devreDisi={gidiyor || !gorsel} simge={<Simge ad="paylas" boyut={16} renk={renk.zemin} kalinlik={1.6} />} />
          </>
        )}
        {hata ? <Text style={[st.not, { color: renk.vurgu }]}>{hata}</Text> : null}
      </GecisScroll>
    </KaydirmaliGecis>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, gap: 22 },
  baslik: { fontFamily: yazi.serif, fontSize: 40, lineHeight: 44, color: renk.metin, letterSpacing: -0.4 },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  izgara: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  kart: { flexBasis: '46%', flexGrow: 1, gap: 8 },
  kartAd: { fontFamily: yazi.serif, fontSize: 18, color: renk.metin },
  gorsel: { width: '100%', backgroundColor: renk.yuzey, borderRadius: kose.kart, overflow: 'hidden', justifyContent: 'center' },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  girdi: { minHeight: 46, borderBottomWidth: 1, borderBottomColor: renk.cizgiAcik, color: renk.metin, fontFamily: yazi.govde, fontSize: 16 },
});
