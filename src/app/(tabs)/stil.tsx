// Tarz Yap: etkinlik + hava (+ isteğe bağlı "bu parçayla") → gardıroptan 3 kombin.
// Kombinler kural motoruyla (lib/tarz.ts) kurulur; yapay zekâ bağlanınca seçim ona devredilebilir.
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KombinKolaj } from '@/components/KombinKolaj';
import { Buton, Cip, Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { DESENLER, RENKLER, secenekAdi } from '@/lib/etiketler';
import { fotoAdresi } from '@/lib/fotoDepo';
import { useGardirop } from '@/lib/gardirop';
import { useHava } from '@/lib/hava';
import { useKombinler } from '@/lib/kombinler';
import { useProfil } from '@/lib/profil';
import { ETKINLIKLER, HAVA_IDLERI, mevsimHavasi, tarzYap, type EtkinlikId, type HavaId, type Kombin, type Neden, type Uyari } from '@/lib/tarz';
import { renk, urunGolgesi, yazi } from '@/theme';

interface Sonuc {
  kombinler: Kombin[];
  uyarilar: Uyari[];
  bitti: boolean;
}

export default function Stil() {
  const { t, dil } = useDil();
  const { parcalar, bugunGiydim } = useGardirop();
  const { kaydet, begenme, begenilmeyen, giydim } = useKombinler();
  const { parca: sabitParam } = useLocalSearchParams<{ parca?: string }>();
  const ust = useSafeAreaInsets().top;
  const { sehir, tarzlar, tesettur } = useProfil();
  const havaBilgisi = useHava(sehir);

  const [etkinlik, setEtkinlik] = useState<EtkinlikId>('gunluk');
  const [havaSecim, setHavaSecim] = useState<HavaId | null>(null); // null: otomatik
  const otomatikHava = havaBilgisi.durum?.oneri ?? null;
  const hava: HavaId = havaSecim ?? otomatikHava ?? mevsimHavasi();
  const [sabitId, setSabitId] = useState<string | undefined>(sabitParam || undefined);
  const [sonParam, setSonParam] = useState(sabitParam);
  const [sonuc, setSonuc] = useState<Sonuc | null>(null);
  const [gosterilen, setGosterilen] = useState<Set<string>>(new Set());
  const [kaydedilen, setKaydedilen] = useState<Record<string, string>>({}); // kombin anahtarı → kayıt id
  const [giyilen, setGiyilen] = useState<Set<string>>(new Set());

  // Parça detayından "bu parçayla" ile gelindiyse seçimi güncelle
  if (sabitParam !== sonParam) {
    setSonParam(sabitParam);
    setSabitId(sabitParam || undefined);
    setSonuc(null);
  }

  const kaydirma = useRef<ScrollViewInstance>(null);
  const sonucaKaydir = useRef(false);
  const sabit = parcalar.find((p) => p.id === sabitId);

  function sifirla() {
    setSonuc(null);
    setGosterilen(new Set());
  }

  function hazirla(yeniden: boolean) {
    const r = tarzYap(parcalar, {
      etkinlik,
      hava,
      sabitId: sabit?.id,
      reddedilen: new Set(begenilmeyen),
      haric: yeniden ? gosterilen : undefined,
      tarzlar,
      tesettur,
    });
    const anahtarlar = new Set(yeniden ? gosterilen : []);
    r.kombinler.forEach((k) => anahtarlar.add(k.anahtar));
    setGosterilen(anahtarlar);
    setSonuc({ ...r, bitti: yeniden && r.kombinler.length === 0 });
    sonucaKaydir.current = true;
  }

  function nedenMetni(n: Neden): string {
    switch (n.tur) {
      case 'resmiyet':
        return t.stil.neden.resmiyet(t.stil.etkinlikAd[etkinlik]);
      case 'tarz':
        return t.tarz.uygun(t.tarz.ad[n.tarz]);
      case 'hava':
        return t.stil.neden.hava(t.stil.havaKisa[hava]);
      case 'notr':
        return t.stil.neden.notr;
      case 'vurgu':
        return t.stil.neden.vurgu(secenekAdi(RENKLER, n.renk, dil));
      case 'renkler':
        return t.stil.neden.renkler(n.sayi);
      case 'desen':
        return t.stil.neden.desen(secenekAdi(DESENLER, n.desen, dil));
      case 'dis':
        return t.stil.neden.dis(n.ad);
      case 'yeni':
        return t.stil.neden.yeni(n.ad);
      case 'kural':
        return t.stil.neden.kural[etkinlik] ?? '';
      case 'ortu':
        return t.stil.neden.ortu(n.ad);
    }
  }

  function kombinKaydet(k: Kombin) {
    const kayit = kaydet({
      parcaIdler: k.ogeler.map((o) => o.parca.id),
      etkinlik,
      kaynak: 'tarz',
      ad: `${t.stil.etkinlikAd[etkinlik]} · ${t.stil.havaKisa[hava]}`,
    });
    setKaydedilen((o) => ({ ...o, [k.anahtar]: kayit.id }));
  }

  function kombinGiydim(k: Kombin) {
    k.ogeler.forEach((o) => bugunGiydim(o.parca.id));
    const kayitId = kaydedilen[k.anahtar];
    if (kayitId) giydim(kayitId);
    setGiyilen((o) => new Set(o).add(k.anahtar));
  }

  function kombinBegenme(k: Kombin) {
    begenme(k.anahtar);
    setSonuc((o) => (o ? { ...o, kombinler: o.kombinler.filter((x) => x.anahtar !== k.anahtar) } : o));
  }

  const bos = parcalar.length === 0;

  return (
    <ScrollView ref={kaydirma} style={st.ekran} contentContainerStyle={[st.icerik, { paddingTop: ust + 16 }]}>
      <View style={{ gap: 6 }}>
        <View style={st.satir}>
          <Simge ad="stil" boyut={14} renk={renk.vurgu} kalinlik={1.6} />
          <Etiket renk={renk.vurgu}>{t.stil.etiket}</Etiket>
        </View>
        <Text style={st.baslik}>{t.stil.baslik}</Text>
        {!bos ? (
          <Pressable accessibilityRole="link" onPress={() => router.push('/valiz')} hitSlop={6} style={st.valiz}>
            <Text style={st.havaYazi}>{t.valiz.giris}</Text>
            <Etiket renk={renk.vurgu} boyut={10}>{t.valiz.girisBag}</Etiket>
            <View style={{ transform: [{ scaleX: -1 }] }}><Simge ad="geri" boyut={11} renk={renk.vurgu} kalinlik={1.8} /></View>
          </Pressable>
        ) : null}
      </View>

      {bos ? (
        <View style={st.bos}>
          <Simge ad="aski" boyut={44} renk={renk.vurgu} kalinlik={1} />
          <Text style={st.bosBaslik}>{t.stil.bosBaslik}</Text>
          <Text style={st.bosMetin}>{t.stil.bosMetin}</Text>
          <Buton yazi={t.gardirop.ekle} onPress={() => router.push('/parca-ekle')} style={{ alignSelf: 'stretch', marginTop: 12 }} />
        </View>
      ) : (
        <>
          {sabit ? (
            <View style={st.sabit}>
              <Image source={{ uri: fotoAdresi(sabit.foto) }} style={st.sabitFoto} contentFit="contain" />
              <View style={{ flex: 1, gap: 2 }}>
                <Etiket renk={renk.vurgu} boyut={9}>{t.stil.buParcayla}</Etiket>
                <Text style={st.sabitAd} numberOfLines={1}>{sabit.ad}</Text>
              </View>
              <YuvarlakButon
                etiket={t.kombin.vazgec}
                onPress={() => {
                  setSabitId(undefined);
                  router.setParams({ parca: '' });
                  sifirla();
                }}
              >
                <Simge ad="kapat" boyut={16} />
              </YuvarlakButon>
            </View>
          ) : null}

          <View style={{ gap: 12 }}>
            <Etiket>{t.stil.etkinlik}</Etiket>
            <View style={st.cipler}>
              {ETKINLIKLER.filter((e) => !e.ozel).map((e) => (
                <Cip key={e.id} yazi={t.stil.etkinlikAd[e.id]} secili={e.id === etkinlik} onPress={() => { setEtkinlik(e.id); sifirla(); }} />
              ))}
            </View>
            <Text style={st.grupAd}>{t.stil.ozelGunler}</Text>
            <View style={st.cipler}>
              {ETKINLIKLER.filter((e) => e.ozel).map((e) => (
                <Cip key={e.id} yazi={t.stil.etkinlikAd[e.id]} secili={e.id === etkinlik} onPress={() => { setEtkinlik(e.id); sifirla(); }} />
              ))}
            </View>
          </View>

          <View style={{ gap: 12 }}>
            <Etiket>{t.stil.hava}</Etiket>
            {!sehir ? (
              <Pressable accessibilityRole="link" onPress={() => router.navigate('/profil')} hitSlop={6}>
                <Text style={[st.havaYazi, { color: renk.vurgu }]}>{t.hava.sehirEkle}</Text>
              </Pressable>
            ) : havaBilgisi.durum ? (
              <Text style={st.havaYazi}>
                {t.hava.ozet(sehir.ad, havaBilgisi.durum.sicaklik, havaBilgisi.durum.enDusuk, havaBilgisi.durum.enYuksek)}
                {havaBilgisi.durum.yagisIhtimali >= 30 ? ` · ${t.hava.yagis(havaBilgisi.durum.yagisIhtimali)}` : ''}
              </Text>
            ) : (
              <Text style={st.havaYazi}>{havaBilgisi.yukleniyor ? t.hava.yukleniyor : t.hava.alinamadi}</Text>
            )}
            <View style={st.cipler}>
              {otomatikHava ? (
                <Cip yazi={t.hava.otomatik} secili={havaSecim === null} onPress={() => { setHavaSecim(null); sifirla(); }} />
              ) : null}
              {HAVA_IDLERI.map((h) => (
                <Cip key={h} yazi={t.stil.havaAd[h]} secili={h === hava} onPress={() => { setHavaSecim(h); sifirla(); }} />
              ))}
            </View>
          </View>

          <Buton yazi={t.stil.hazirla} onPress={() => hazirla(false)} simge={<Simge ad="stil" boyut={16} renk={renk.zemin} kalinlik={1.6} />} />

          {sonuc ? (
            <View
              style={{ gap: 28 }}
              onLayout={(e) => {
                if (!sonucaKaydir.current) return;
                sonucaKaydir.current = false;
                kaydirma.current?.scrollTo({ y: e.nativeEvent.layout.y - 12, animated: true });
              }}
            >
              {sonuc.uyarilar.map((u) => (
                <Text key={u} style={st.uyari}>{t.stil.uyari[u]}</Text>
              ))}
              {sonuc.bitti ? <Text style={st.uyari}>{t.stil.bitti}</Text> : null}

              {sonuc.kombinler.map((k, i) => {
                const kayitli = !!kaydedilen[k.anahtar];
                const giyildi = giyilen.has(k.anahtar);
                return (
                  <View key={k.anahtar} style={st.kart}>
                    <Etiket renk={renk.vurgu}>{t.stil.kombinNo(i + 1, sonuc.kombinler.length)}</Etiket>
                    <KombinKolaj ogeler={k.ogeler} yukseklik={360} />
                    <View style={{ gap: 6 }}>
                      {k.nedenler.slice(0, 4).map((n, j) => (
                        <View key={j} style={st.neden}>
                          <View style={st.nokta} />
                          <Text style={st.nedenYazi}>{nedenMetni(n)}</Text>
                        </View>
                      ))}
                    </View>
                    <View style={st.parcalar}>
                      {k.ogeler.map((o) => (
                        <Pressable
                          key={o.parca.id}
                          accessibilityRole="link"
                          onPress={() => router.push({ pathname: '/parca/[id]', params: { id: o.parca.id } })}
                          style={({ pressed }) => [st.parcaCip, { opacity: pressed ? 0.7 : 1 }]}
                        >
                          <Image source={{ uri: fotoAdresi(o.parca.foto) }} style={st.parcaFoto} contentFit="contain" />
                          <Text style={st.parcaAd} numberOfLines={1}>{o.parca.ad}</Text>
                        </Pressable>
                      ))}
                    </View>
                    <View style={st.butonlar}>
                      <Buton
                        yazi={kayitli ? t.stil.kaydedildi : t.stil.kaydet}
                        onPress={() => kombinKaydet(k)}
                        devreDisi={kayitli}
                        style={{ flex: 1 }}
                        simge={<Simge ad={kayitli ? 'kalpDolu' : 'kalp'} boyut={16} renk={renk.zemin} kalinlik={1.6} />}
                      />
                      <Buton
                        yazi={giyildi ? t.stil.giyildi : t.stil.giydim}
                        tur="ikincil"
                        onPress={() => kombinGiydim(k)}
                        devreDisi={giyildi}
                        style={{ flex: 1 }}
                        simge={<Simge ad="tik" boyut={16} kalinlik={1.8} />}
                      />
                    </View>
                    <Pressable accessibilityRole="button" onPress={() => kombinBegenme(k)} hitSlop={8} style={st.begenme}>
                      <Simge ad="kapat" boyut={14} renk={renk.soluk} />
                      <Text style={st.begenmeYazi}>{t.stil.begenmedim}</Text>
                    </Pressable>
                  </View>
                );
              })}

              {sonuc.kombinler.length > 0 || sonuc.bitti ? (
                <Buton yazi={t.stil.karistir} tur="ikincil" onPress={() => hazirla(true)} simge={<Simge ad="yenile" boyut={16} kalinlik={1.5} />} />
              ) : null}
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, paddingBottom: 48, gap: 26 },
  satir: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  valiz: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  baslik: { fontFamily: yazi.serif, fontSize: 44, lineHeight: 48, color: renk.metin, letterSpacing: -0.4 },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  grupAd: { fontFamily: yazi.govde, fontSize: 12, color: renk.ikincil, marginTop: 2 },
  sabit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: renk.cizgi,
  },
  sabitFoto: { width: 52, height: 52, ...urunGolgesi(4, 6, 0.5) },
  sabitAd: { fontFamily: yazi.serif, fontSize: 22, color: renk.metin },
  havaYazi: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  uyari: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil, borderLeftWidth: 2, borderLeftColor: renk.vurgu, paddingLeft: 12 },
  kart: { gap: 14 },
  neden: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  nokta: { width: 4, height: 4, borderRadius: 2, backgroundColor: renk.vurgu },
  nedenYazi: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 18, color: renk.ikincil, flexShrink: 1 },
  parcalar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  parcaCip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: 12,
    paddingLeft: 4,
    height: 36,
    borderWidth: 1,
    borderColor: renk.cizgi,
    borderRadius: 2,
    maxWidth: '100%',
  },
  parcaFoto: { width: 26, height: 26 },
  parcaAd: { fontFamily: yazi.govdeOrta, fontSize: 12, color: renk.metin, flexShrink: 1 },
  butonlar: { flexDirection: 'row', gap: 12 },
  begenme: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 6 },
  begenmeYazi: { fontFamily: yazi.govde, fontSize: 13, color: renk.soluk },
  bos: { alignItems: 'center', gap: 12, paddingTop: 40 },
  bosBaslik: { fontFamily: yazi.serifItalik, fontSize: 30, color: renk.metin, textAlign: 'center', marginTop: 8 },
  bosMetin: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 21, color: renk.ikincil, textAlign: 'center' },
});
