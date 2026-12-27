// Kaydedilmemiş bir kombinin büyük görünümü (ör. günün kombini): büyük kolaj, parçalar, giydim, üzerimde gör, kaydet.
// Parametre: parcalar=id,id,... ve isteğe bağlı ad.
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KombinKolaj } from '@/components/KombinKolaj';
import { KombinParfumu } from '@/components/KombinParfumu';
import { Buton, Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { GecisScroll, KaydirmaliGecis } from '@/components/KaydirmaliGecis';
import { useDil } from '@/i18n';
import { bedenDestekleniyor } from '@/lib/beden';
import { fotoAdresi } from '@/lib/fotoDepo';
import { giyimGunleri, gunAnahtari, useGardirop } from '@/lib/gardirop';
import { geriDon, siraKaydet } from '@/lib/gezinti';
import { altKategoriBul } from '@/lib/kategoriler';
import { kombinOgeleri, useKombinler } from '@/lib/kombinler';
import { renk, urunGolgesi, yazi } from '@/theme';

export default function KombinOnizle() {
  const { parcalar: ham, ad, parfum: parfumId } = useLocalSearchParams<{ parcalar?: string; ad?: string; parfum?: string }>();
  const { t, dil } = useDil();
  const { parcalar, bugunGiydim } = useGardirop();
  const { kombinler, kaydet } = useKombinler();
  const { top, bottom } = useSafeAreaInsets();

  const parfum = parfumId ? parcalar.find((p) => p.id === parfumId) : undefined;
  const idler = (ham ?? '').split(',').filter(Boolean);
  const ogeler = kombinOgeleri({ parcaIdler: idler }, parcalar);
  const bugun = gunAnahtari(new Date());
  const giyildi = ogeler.length > 0 && ogeler.every((o) => giyimGunleri(o.parca).includes(bugun));
  const anahtar = ogeler.map((o) => o.parca.id).sort().join(',');
  const kayitli = kombinler.find((k) => [...k.parcaIdler].sort().join(',') === anahtar);
  const baslik = ad || t.kombin.varsayilanAd;

  return (
    <View style={st.ekran}>
      <KaydirmaliGecis onKapat={geriDon}>
      <GecisScroll contentContainerStyle={{ paddingBottom: bottom + 32 }}>
        <View style={{ paddingTop: top + 60, paddingHorizontal: 16 }}>
          <KombinKolaj ogeler={ogeler} parfum={parfum} yukseklik={460} />
          <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()} style={[st.yuvarlak, { top: top + 4 }]}>
            <Simge ad="geri" boyut={18} kalinlik={1.5} />
          </YuvarlakButon>
        </View>

        <View style={st.icerik}>
          <Text style={st.ad}>{baslik}</Text>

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

          <KombinParfumu parfum={parfum} />

          <View style={{ gap: 12 }}>
            <Buton
              yazi={giyildi ? t.gunun.giyildi : t.gunun.giyecegim}
              onPress={() => [...ogeler.map((o) => o.parca), ...(parfum ? [parfum] : [])].forEach((p) => bugunGiydim(p.id))}
              devreDisi={giyildi || ogeler.length === 0}
              simge={<Simge ad="tik" boyut={16} renk={renk.zemin} kalinlik={2} />}
            />
            {bedenDestekleniyor && ogeler.length ? (
              <Buton
                yazi={t.uzerimde.ac}
                tur="ikincil"
                onPress={() => router.push({ pathname: '/uzerimde', params: { parcalar: ogeler.map((o) => o.parca.id).join(',') } })}
                simge={<Simge ad="kisi" boyut={16} kalinlik={1.4} />}
              />
            ) : null}
            <Buton
              yazi={kayitli ? t.ornek.kaydedildi : t.ornek.kaydet}
              tur="ikincil"
              devreDisi={ogeler.length < 2}
              onPress={() => {
                const k = kayitli ?? kaydet({ parcaIdler: ogeler.map((o) => o.parca.id), parfumId: parfum?.id, ad: baslik, etkinlik: 'gunluk', kaynak: 'tarz' });
                router.push({ pathname: '/kombin/[id]', params: { id: k.id } });
              }}
              simge={<Simge ad={kayitli ? 'kalpDolu' : 'kalp'} boyut={16} kalinlik={1.4} />}
            />
          </View>
        </View>
      </GecisScroll>
      </KaydirmaliGecis>
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  yuvarlak: { position: 'absolute', left: 20, borderColor: renk.cizgiAcik, backgroundColor: 'rgba(15,14,13,0.6)' },
  icerik: { paddingHorizontal: 24, paddingTop: 24, gap: 24 },
  ad: { fontFamily: yazi.serif, fontSize: 38, lineHeight: 42, color: renk.metin },
  liste: { borderTopWidth: 1, borderTopColor: renk.cizgi },
  satir: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, borderBottomWidth: 1, borderBottomColor: renk.cizgi },
  parcaSol: { flexDirection: 'row', alignItems: 'center', gap: 12, flexShrink: 1 },
  parcaFoto: { width: 40, height: 40, ...urunGolgesi(3, 5, 0.5) },
  parcaAd: { fontFamily: yazi.serif, fontSize: 20, color: renk.metin, flexShrink: 1 },
  deger: { fontFamily: yazi.govde, fontSize: 13, color: renk.ikincil },
});
