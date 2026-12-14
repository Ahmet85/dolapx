// Valiz modu: gün sayısı + hava + etkinlikler → en az parçayla her güne bir kombin ve işaretlenebilir valiz listesi.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KombinKolaj } from '@/components/KombinKolaj';
import { Buton, Cip, Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { GecisScroll, KaydirmaliGecis } from '@/components/KaydirmaliGecis';
import { useDil } from '@/i18n';
import { fotoAdresi } from '@/lib/fotoDepo';
import { useGardirop, type Parca } from '@/lib/gardirop';
import { geriDon } from '@/lib/gezinti';
import { useProfil } from '@/lib/profil';
import { AKSESUAR_ROLLERI, ETKINLIKLER, ORTULER, HAVA_IDLERI, mevsimHavasi, roleGoreSirala, rolu, type EtkinlikId, type HavaId } from '@/lib/tarz';
import { valizHazirla, type ValizPlani } from '@/lib/valiz';
import { kose, renk, urunGolgesi, yazi } from '@/theme';

const ANAHTAR = 'dolapx.valiz';
const EN_FAZLA_GUN = 14;

interface Depo {
  gun: number;
  hava: HavaId;
  etkinlikler: EtkinlikId[];
  tohum: number;
  plan: ValizPlani | null;
  toplanan: string[];
}

export default function Valiz() {
  const { t, dil, buyuk } = useDil();
  const { parcalar } = useGardirop();
  const { tarzlar, tesettur } = useProfil();
  const { top, bottom } = useSafeAreaInsets();
  const [d, setD] = useState<Depo>(() => ({ gun: 4, hava: mevsimHavasi(), etkinlikler: ['gunluk'], tohum: 1, plan: null, toplanan: [] }));
  const kaydirma = useRef<ScrollViewInstance>(null);
  const planaKaydir = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(ANAHTAR)
      .then((v) => v && setD((o) => ({ ...o, ...(JSON.parse(v) as Depo) })))
      .catch(() => {});
  }, []);

  function degis(yeni: Partial<Depo>) {
    setD((o) => {
      const s = { ...o, ...yeni };
      AsyncStorage.setItem(ANAHTAR, JSON.stringify(s)).catch(() => {});
      return s;
    });
  }

  function hazirla(tohum: number) {
    const plan = valizHazirla(parcalar, { gun: d.gun, hava: d.hava, etkinlikler: d.etkinlikler, tarzlar, tesettur, tohum });
    degis({ plan, tohum, toplanan: [] });
    planaKaydir.current = true;
  }

  const bul = (id: string) => parcalar.find((p) => p.id === id);
  const plan = d.plan;
  const valizParcalari = (plan?.parcaIdler ?? []).map(bul).filter((p): p is Parca => !!p);
  const kurulamayan = plan ? plan.gunler.filter((g) => g.ids.length === 0).length : 0;
  const toplanan = valizParcalari.filter((p) => d.toplanan.includes(p.id)).length;

  // Valiz listesi rol gruplarına ayrılır; aksesuarlar tek grupta
  const grupAdi = (p: Parca) => {
    const r = rolu(p);
    if (ORTULER.includes(p.altKategori)) return 'ortu';
    return AKSESUAR_ROLLERI.includes(r) ? 'aksesuar' : r;
  };
  const gruplar: { ad: string; parcalar: Parca[] }[] = [];
  for (const p of valizParcalari) {
    const ad = grupAdi(p);
    const g = gruplar.find((x) => x.ad === ad);
    if (g) g.parcalar.push(p);
    else gruplar.push({ ad, parcalar: [p] });
  }

  return (
    <KaydirmaliGecis onKapat={geriDon}>
    <GecisScroll ref={kaydirma} style={st.ekran} contentContainerStyle={[st.icerik, { paddingTop: top + 12, paddingBottom: bottom + 40 }]}>
      <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()}>
        <Simge ad="geri" boyut={18} kalinlik={1.5} />
      </YuvarlakButon>
      <View style={{ gap: 8 }}>
        <Etiket renk={renk.vurgu}>{t.valiz.etiket}</Etiket>
        <Text style={st.baslik}>{t.valiz.baslik}</Text>
        <Text style={st.metin}>{t.valiz.metin}</Text>
      </View>

      <View style={st.bolum}>
        <Etiket>{t.valiz.kacGun}</Etiket>
        <View style={st.sayac}>
          <YuvarlakButon etiket={t.valiz.azalt} onPress={() => degis({ gun: Math.max(1, d.gun - 1) })}>
            <Text style={st.isaret}>−</Text>
          </YuvarlakButon>
          <Text style={st.gun}>{t.valiz.gun(d.gun)}</Text>
          <YuvarlakButon etiket={t.valiz.arttir} onPress={() => degis({ gun: Math.min(EN_FAZLA_GUN, d.gun + 1) })}>
            <Simge ad="arti" boyut={16} kalinlik={1.5} />
          </YuvarlakButon>
        </View>
      </View>

      <View style={st.bolum}>
        <Etiket>{t.valiz.hava}</Etiket>
        <View style={st.cipler}>
          {HAVA_IDLERI.map((h) => (
            <Cip key={h} yazi={t.stil.havaAd[h]} secili={h === d.hava} onPress={() => degis({ hava: h })} />
          ))}
        </View>
      </View>

      <View style={st.bolum}>
        <Etiket>{t.valiz.etkinlikler}</Etiket>
        <Text style={st.kucuk}>{t.valiz.etkinlikNot}</Text>
        <View style={st.cipler}>
          {[...ETKINLIKLER.filter((e) => !e.ozel && !e.ev), ...ETKINLIKLER.filter((e) => e.ozel)].map((e) => {
            const sec = d.etkinlikler.includes(e.id);
            return (
              <Cip
                key={e.id}
                yazi={t.stil.etkinlikAd[e.id]}
                secili={sec}
                onPress={() => {
                  if (sec && d.etkinlikler.length === 1) return; // en az bir etkinlik kalsın
                  degis({ etkinlikler: sec ? d.etkinlikler.filter((x) => x !== e.id) : [...d.etkinlikler, e.id] });
                }}
              />
            );
          })}
        </View>
      </View>

      <Buton yazi={t.valiz.hazirla} onPress={() => hazirla(d.tohum)} simge={<Simge ad="tik" boyut={16} renk={renk.zemin} kalinlik={1.8} />} />

      {plan ? (
        <View
          style={{ gap: 26 }}
          onLayout={(e) => {
            if (!planaKaydir.current) return;
            planaKaydir.current = false;
            kaydirma.current?.scrollTo({ y: e.nativeEvent.layout.y - 12, animated: true });
          }}
        >
          {valizParcalari.length === 0 ? (
            <Text style={st.uyari}>{t.valiz.yetersiz}</Text>
          ) : (
            <>
              <View style={st.bolum}>
                <View style={st.listeBaslik}>
                  <Etiket>{t.valiz.liste}</Etiket>
                  <Etiket renk={toplanan === valizParcalari.length ? renk.vurgu : undefined} boyut={10}>
                    {t.valiz.toplanan(toplanan, valizParcalari.length)}
                  </Etiket>
                </View>
                <Text style={st.ozet}>{t.valiz.listeMetin(valizParcalari.length, plan.gunler.length)}</Text>
                {kurulamayan ? <Text style={st.uyari}>{t.valiz.eksikGun(kurulamayan)}</Text> : null}
                {gruplar.map((g) => (
                  <View key={g.ad} style={{ gap: 4 }}>
                    <Text style={st.grup}>{buyuk(t.valiz.rolAd[g.ad] ?? g.ad)}</Text>
                    {g.parcalar.map((p) => {
                      const sec = d.toplanan.includes(p.id);
                      return (
                        <Pressable
                          key={p.id}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: sec }}
                          accessibilityLabel={p.ad}
                          onPress={() => degis({ toplanan: sec ? d.toplanan.filter((x) => x !== p.id) : [...d.toplanan, p.id] })}
                          style={({ pressed }) => [st.satir, { opacity: pressed ? 0.7 : 1 }]}
                        >
                          <Image source={{ uri: fotoAdresi(p.foto) }} style={[st.satirFoto, sec && { opacity: 0.4 }]} contentFit="contain" />
                          <Text style={[st.satirAd, sec && st.satirAdBitti]} numberOfLines={1}>{p.ad}</Text>
                          <View style={[st.kutu, sec && st.kutuSecili]}>
                            {sec ? <Simge ad="tik" boyut={12} renk={renk.zemin} kalinlik={2.4} /> : null}
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </View>

              <View style={st.bolum}>
                <Etiket>{t.valiz.gunGun}</Etiket>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
                  {plan.gunler.map((g, i) => {
                    const ogeler = roleGoreSirala(g.ids.map(bul).filter((p): p is Parca => !!p).map((p) => ({ parca: p, rol: rolu(p) })));
                    return (
                      <View key={i} style={st.gunKart}>
                        <View style={st.listeBaslik}>
                          <Etiket renk={renk.vurgu} boyut={10}>{t.valiz.gunNo(i + 1)}</Etiket>
                          <Text style={st.kucuk}>{t.stil.etkinlikAd[g.etkinlik]}</Text>
                        </View>
                        {ogeler.length ? (
                          <KombinKolaj ogeler={ogeler} yukseklik={200} />
                        ) : (
                          <View style={st.gunBos}>
                            <Text style={st.kucuk}>—</Text>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </ScrollView>
              </View>

              <Buton yazi={t.valiz.yenile} tur="ikincil" onPress={() => hazirla(d.tohum + 1)} simge={<Simge ad="yenile" boyut={16} kalinlik={1.5} />} />
            </>
          )}
        </View>
      ) : null}

      {parcalar.length === 0 ? (
        <Buton yazi={t.gardirop.ekle} tur="ikincil" onPress={() => router.push('/parca-ekle')} />
      ) : null}
    </GecisScroll>
    </KaydirmaliGecis>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, gap: 24 },
  baslik: { fontFamily: yazi.serif, fontSize: 44, lineHeight: 48, color: renk.metin, letterSpacing: -0.4 },
  metin: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 21, color: renk.ikincil },
  kucuk: { fontFamily: yazi.govde, fontSize: 12, color: renk.ikincil },
  ozet: { fontFamily: yazi.serif, fontSize: 24, color: renk.metin },
  bolum: { gap: 12, paddingTop: 18, borderTopWidth: 1, borderTopColor: renk.cizgi },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sayac: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  isaret: { fontFamily: yazi.govde, fontSize: 22, lineHeight: 24, color: renk.metin },
  gun: { fontFamily: yazi.serif, fontSize: 32, color: renk.metin },
  uyari: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil, borderLeftWidth: 2, borderLeftColor: renk.vurgu, paddingLeft: 12 },
  listeBaslik: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  grup: { fontFamily: yazi.govdeYari, fontSize: 11, letterSpacing: 1.2, color: renk.soluk, marginTop: 8 },
  satir: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, borderBottomWidth: 1, borderBottomColor: renk.cizgi },
  satirFoto: { width: 40, height: 40 },
  satirAd: { flex: 1, fontFamily: yazi.govdeOrta, fontSize: 15, color: renk.metin },
  satirAdBitti: { color: renk.soluk, textDecorationLine: 'line-through' },
  kutu: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: renk.cizgiAcik, alignItems: 'center', justifyContent: 'center' },
  kutuSecili: { backgroundColor: renk.vurgu, borderColor: renk.vurgu },
  gunKart: { width: 170, gap: 8 },
  gunBos: { height: 200, borderRadius: kose.kart, backgroundColor: renk.yuzey, alignItems: 'center', justifyContent: 'center', ...urunGolgesi(4, 6, 0.3) },
});
