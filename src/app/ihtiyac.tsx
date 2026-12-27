// "Gardırobunun şuna ihtiyacı var": en çok işe yarayacak üç parça, nedeni, dolaptan örnek kombinleri ve mağaza aramaları.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GecisScroll, KaydirmaliGecis } from '@/components/KaydirmaliGecis';
import { Etiket, YuvarlakButon } from '@/components/Ortak';
import { ListeButonu } from '@/components/ListeButonu';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { RENKLER } from '@/lib/etiketler';
import { fotoAdresi } from '@/lib/fotoDepo';
import { useGardirop } from '@/lib/gardirop';
import { geriDon } from '@/lib/gezinti';
import { ihtiyacAdi, ihtiyacKombinleri, magazaAramalari, type Ihtiyac } from '@/lib/ihtiyac';
import { bakimDegistir, useBakim } from '@/lib/bakimDurum';
import { useIhtiyac } from '@/lib/ihtiyacDurum';
import { altKategoriBul } from '@/lib/kategoriler';
import { useProfil } from '@/lib/profil';
import { ANA_ROLLER } from '@/lib/tarz';
import { KAYNAKLAR } from '@/lib/trendler';
import { kose, renk, yazi } from '@/theme';

export default function IhtiyacEkrani() {
  const { t, dil } = useDil();
  const { top, bottom } = useSafeAreaInsets();
  const { hazir, liste, gecilenSayisi, gec, geriGetir } = useIhtiyac();

  return (
    <KaydirmaliGecis onKapat={geriDon}>
      <GecisScroll style={st.ekran} contentContainerStyle={[st.icerik, { paddingTop: top + 12, paddingBottom: bottom + 40 }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()}>
            <Simge ad="geri" boyut={18} kalinlik={1.5} />
          </YuvarlakButon>
          <ListeButonu />
        </View>
        <View style={{ gap: 10 }}>
          <Text style={st.baslik}>{t.ihtiyac.baslik}</Text>
          <Text style={st.metin}>{t.ihtiyac.giris}</Text>
        </View>
        {!hazir ? <ActivityIndicator color={renk.vurgu} /> : null}
        {liste.slice(0, 3).map((x) => (
          <IhtiyacKarti key={x.id} x={x} onGec={() => gec(x.id)} />
        ))}
        {hazir && !liste.length ? <Text style={st.neden}>{gecilenSayisi ? t.ihtiyac.hepsiGecildi : t.ihtiyac.yok}</Text> : null}
        {gecilenSayisi ? (
          <Pressable accessibilityRole="button" onPress={geriGetir} style={st.bag}>
            <Etiket renk={renk.vurgu}>{t.ihtiyac.geriGetir(gecilenSayisi)}</Etiket>
          </Pressable>
        ) : null}
        {liste.length ? <Text style={st.metin}>{t.ihtiyac.not}</Text> : null}
      </GecisScroll>
    </KaydirmaliGecis>
  );
}

function IhtiyacKarti({ x, onGec }: { x: Ihtiyac; onGec: () => void }) {
  const { t, dil } = useDil();
  const { parcalar } = useGardirop();
  const { cinsiyet, tarzlar, tesettur } = useProfil();
  const kombinler = useMemo(() => ihtiyacKombinleri(x, parcalar, tarzlar, tesettur), [x, parcalar, tarzlar, tesettur]);
  const ad = ihtiyacAdi(x.parca, dil);
  const listede = useBakim().liste.some((o) => o.id === x.id);
  const listeDegis = () =>
    bakimDegistir((v) => {
      const kalan = v.liste.filter((o) => o.id !== x.id);
      const { kategori, altKategori, renk: r, kumas } = x.parca;
      return { ...v, liste: kalan.length < v.liste.length ? kalan : [...kalan, { id: x.id, parca: { kategori, altKategori, renk: r, kumas } }] };
    });
  const tur = altKategoriBul(x.parca.kategori, x.parca.altKategori)?.ad[dil] ?? ad;
  const hex = RENKLER.find((r) => r.id === x.parca.renk)?.hex;
  const nedenler = [
    x.turYok ? t.ihtiyac.turYok(tur.toLocaleLowerCase(dil)) : t.ihtiyac.renkYok(ad.toLocaleLowerCase(dil)),
    t.ihtiyac.uyan(x.uyanlar.length),
    ...(!x.turYok && ANA_ROLLER.includes(x.dar.rol) && x.dar.secenek <= 3 ? [t.ihtiyac.dar(t.stil.havaKisa[x.dar.hava], t.stil.etkinlikAd[x.dar.etkinlik], x.dar.secenek)] : []),
    ...(x.trend ? [t.ihtiyac.trend(x.trend.ad[dil], KAYNAKLAR[x.trend.kaynaklar[0]].yayin)] : []),
  ];

  return (
    <View style={st.kart}>
      <View style={st.kartUst}>
        <View style={[st.renk, { backgroundColor: hex }]} />
        <Text style={st.ad}>{ad}</Text>
      </View>
      <Text style={st.neden}>{nedenler.join(' ')}</Text>

      {kombinler.length ? (
        <View style={{ gap: 10 }}>
          <Etiket boyut={10}>{t.ihtiyac.ornek}</Etiket>
          {kombinler.map((ogeler, i) => {
            const digerleri = ogeler.filter((o) => o.parca.id !== x.id && ANA_ROLLER.includes(o.rol)).slice(0, 4);
            return (
              <View key={i} style={st.sira}>
                <View style={[st.kutu, st.yeni, { backgroundColor: hex }]} accessibilityLabel={ad}>
                  <View style={st.yeniEtiket}><Text style={st.yeniYazi}>{t.ihtiyac.yeni}</Text></View>
                </View>
                {digerleri.map((o) => (
                  <Pressable
                    key={o.parca.id}
                    accessibilityRole="link"
                    accessibilityLabel={o.parca.ad}
                    onPress={() => router.push({ pathname: '/parca/[id]', params: { id: o.parca.id } })}
                    style={st.kutu}
                  >
                    <Image source={{ uri: fotoAdresi(o.parca.foto) }} style={st.foto} contentFit="contain" />
                  </Pressable>
                ))}
              </View>
            );
          })}
        </View>
      ) : null}

      <View style={{ gap: 10 }}>
        <Etiket boyut={10}>{t.ihtiyac.magaza}</Etiket>
        <View style={st.magazalar}>
          {magazaAramalari(x.parca, cinsiyet).map((m) => (
            <Pressable
              key={m.ad}
              accessibilityRole="link"
              accessibilityLabel={`${m.ad}: ${ad}`}
              onPress={() => Linking.openURL(m.adres)}
              style={({ pressed }) => [st.magaza, { opacity: pressed ? 0.7 : 1 }]}
            >
              <Text style={st.magazaYazi}>{m.ad}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16 }}>
        <Pressable accessibilityRole="button" accessibilityState={{ selected: listede }} accessibilityLabel={`${ad}: ${listede ? t.ihtiyac.listede : t.ihtiyac.listeye}`} onPress={listeDegis} style={[st.bag, { flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
          <Simge ad={listede ? 'tik' : 'sepet'} boyut={15} renk={renk.vurgu} kalinlik={1.6} />
          <Etiket renk={renk.vurgu}>{listede ? t.ihtiyac.listede : t.ihtiyac.listeye}</Etiket>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`${ad}: ${t.ihtiyac.gec}`} onPress={onGec} style={st.bag}>
          <Etiket>{t.ihtiyac.gec}</Etiket>
        </Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, gap: 26 },
  baslik: { fontFamily: yazi.serif, fontSize: 40, lineHeight: 44, color: renk.metin, letterSpacing: -0.4 },
  metin: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  kart: { gap: 16, paddingTop: 22, borderTopWidth: 1, borderTopColor: renk.cizgi },
  kartUst: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  renk: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: renk.cizgiAcik },
  ad: { flex: 1, fontFamily: yazi.serifItalik, fontSize: 28, lineHeight: 32, color: renk.metin },
  neden: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 21, color: renk.metin },
  sira: { flexDirection: 'row', gap: 8 },
  kutu: { flex: 1, maxWidth: 82, aspectRatio: 0.82, borderRadius: kose.kart, backgroundColor: renk.yuzey, overflow: 'hidden' },
  yeni: { borderWidth: 1, borderColor: renk.vurgu, justifyContent: 'flex-end' },
  yeniEtiket: { backgroundColor: renk.vurgu, alignItems: 'center', paddingVertical: 3 },
  yeniYazi: { fontFamily: yazi.govdeYari, fontSize: 11, color: renk.zemin },
  foto: { flex: 1, margin: 6 },
  magazalar: { flexDirection: 'row', gap: 8 },
  magaza: { flex: 1, minHeight: 44, borderRadius: kose.kart, borderWidth: 1, borderColor: renk.cizgiAcik, alignItems: 'center', justifyContent: 'center' },
  magazaYazi: { fontFamily: yazi.govdeOrta, fontSize: 13, color: renk.metin },
  bag: { alignSelf: 'flex-start', minHeight: 36, justifyContent: 'center' },
});
