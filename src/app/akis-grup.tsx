// Akış grubu: üyeler, davet (yalnız sahip), engel, üyeyi çıkarma, gruptan ayrılma.
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GecisScroll, KaydirmaliGecis } from '@/components/KaydirmaliGecis';
import { Buton, Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { akisIste, ayril, davetBaglantisi, uyelikOku, type AkisUyesi } from '@/lib/akis';
import { geriDon } from '@/lib/gezinti';
import { sor } from '@/lib/sor';
import { renk, yazi } from '@/theme';

export default function AkisGrubu() {
  const { t, dil } = useDil();
  const { top, bottom } = useSafeAreaInsets();
  const [ben, setBen] = useState<AkisUyesi | null>(null);
  const [uyeler, setUyeler] = useState<AkisUyesi[] | null>(null);
  const [kod, setKod] = useState('');
  const [hata, setHata] = useState('');

  const yukle = useCallback(
    () =>
      Promise.all([uyelikOku(), akisIste<{ uyeler: AkisUyesi[] }>('uyeler')]).then(([u, r]) => {
        setBen(u?.uye ?? null);
        if (r.hata) return setHata(t.akis.hata[r.hata]);
        setHata('');
        setUyeler(r.uyeler);
      }),
    [t],
  );
  useEffect(() => { yukle(); }, [yukle]);

  async function yap(yol: string, govde: object, soru?: string) {
    if (soru && !(await sor(soru, t.akis.evet, t.ekle.vazgec))) return;
    const r = await akisIste(yol, govde);
    if (r.hata) return setHata(t.akis.hata[r.hata]);
    yukle();
  }

  async function davetEt() {
    const r = await akisIste<{ kod: string }>('davet');
    if (r.hata) return setHata(t.akis.hata[r.hata]);
    setKod(`${r.kod.slice(0, 5)}-${r.kod.slice(5)}`);
  }
  // Paylaşma penceresi olmayan tarayıcıda kod ekranda yazılı kalır
  const gonder = () => Share.share({ message: t.akis.davetMesaji(kod, davetBaglantisi(kod)) }).catch(() => {});

  async function cik() {
    if (!(await sor(t.akis.ayrilSor, t.akis.evet, t.ekle.vazgec))) return;
    if (await ayril()) geriDon();
    else setHata(t.akis.hata.baglanti);
  }

  return (
    <KaydirmaliGecis onKapat={geriDon}>
      <GecisScroll style={st.ekran} contentContainerStyle={[st.icerik, { paddingTop: top + 12, paddingBottom: bottom + 40 }]}>
        <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()}>
          <Simge ad="geri" boyut={18} kalinlik={1.5} />
        </YuvarlakButon>
        <Text style={st.baslik}>{t.akis.grup}</Text>
        {hata ? <Text style={[st.not, { color: renk.vurgu }]}>{hata}</Text> : null}

        {ben?.sahip ? (
          <View style={{ gap: 12 }}>
            {kod ? (
              <View style={st.kodKutu}>
                <Text selectable style={st.kod}>{kod}</Text>
                <Text style={[st.not, { textAlign: 'center' }]}>{t.akis.kodNot}</Text>
              </View>
            ) : null}
            {kod ? <Buton yazi={t.akis.davetGonder} onPress={gonder} simge={<Simge ad="paylas" boyut={16} renk={renk.zemin} kalinlik={1.6} />} /> : null}
            <Buton yazi={kod ? t.akis.yeniKod : t.akis.davetEt} tur={kod ? 'ikincil' : 'ana'} onPress={davetEt} />
          </View>
        ) : null}

        {!uyeler && !hata ? <ActivityIndicator color={renk.vurgu} /> : null}
        <View>
          {uyeler?.map((u) => (
            <View key={u.id} style={st.satir}>
              <View style={{ flex: 1 }}>
                <Text style={st.ad}>{u.ad}</Text>
                {u.sahip || u.id === ben?.id ? <Text style={st.not}>{[u.id === ben?.id ? t.akis.sen : '', u.sahip ? t.akis.kuran : ''].filter(Boolean).join(' · ')}</Text> : null}
              </View>
              {u.id !== ben?.id ? (
                <Pressable accessibilityRole="button" accessibilityLabel={u.engelli ? t.akis.engelKaldir(u.ad) : t.akis.engelle(u.ad)} onPress={() => yap('engelle', { id: u.id, acik: !u.engelli }, u.engelli ? undefined : t.akis.engelleSor(u.ad))} style={st.dokun}>
                  <Etiket boyut={10} renk={u.engelli ? renk.vurgu : renk.ikincil}>{u.engelli ? t.akis.engelliKisa : t.akis.engelleKisa}</Etiket>
                </Pressable>
              ) : null}
              {ben?.sahip && u.id !== ben.id ? (
                <Pressable accessibilityRole="button" accessibilityLabel={t.akis.cikar(u.ad)} onPress={() => yap('cikar', { id: u.id }, t.akis.cikarSor(u.ad))} style={st.dokun}>
                  <Simge ad="cop" boyut={17} renk={renk.ikincil} />
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>

        <Text style={st.not}>{t.akis.gizlilik}</Text>
        <Pressable accessibilityRole="button" onPress={cik} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center' }}><Etiket>{t.akis.ayril}</Etiket></Pressable>
      </GecisScroll>
    </KaydirmaliGecis>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, gap: 24 },
  baslik: { fontFamily: yazi.serif, fontSize: 40, lineHeight: 44, color: renk.metin, letterSpacing: -0.4 },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  satir: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 60, borderBottomWidth: 1, borderBottomColor: renk.cizgi },
  ad: { fontFamily: yazi.serif, fontSize: 21, color: renk.metin },
  dokun: { minWidth: 44, minHeight: 44, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  kodKutu: { borderWidth: 1, borderColor: renk.vurgu, padding: 20, gap: 8, alignItems: 'center' },
  kod: { fontFamily: yazi.govdeKalin, fontSize: 26, letterSpacing: 3, color: renk.vurgu },
});
