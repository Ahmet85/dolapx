// Tarz Yap: etkinlik + hava (+ isteğe bağlı "bu parçayla") → gardıroptan 3 kombin.
// Profil'de stilist bağlıysa kombinleri Claude seçer (lib/stilist.ts, Worker üzerinden); gelen her kombin kurallarla
// denetlenir, eksik kalırsa ya da stilist cevap vermezse kural motoru (lib/tarz.ts) hazırlar.
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KombinKolaj } from '@/components/KombinKolaj';
import { KalanHak } from '@/components/KalanHak';
import { NedenBegenmedin } from '@/components/NedenBegenmedin';
import { Buton, Cip, Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { useBasaDonen } from '@/lib/basaDon';
import { siraKaydet } from '@/lib/gezinti';
import { DESENLER, RENKLER, secenekAdi } from '@/lib/etiketler';
import { bedenDestekleniyor } from '@/lib/beden';
import { fotoAdresi } from '@/lib/fotoDepo';
import { useGardirop } from '@/lib/gardirop';
import { useHava } from '@/lib/hava';
import { useKombinler, useZevk } from '@/lib/kombinler';
import { koyuKombinMi } from '@/lib/parfum';
import { useProfil } from '@/lib/profil';
import { SEZON_ADI, trendBul, trendKaynaklari } from '@/lib/trendler';
import { havaMetni, stilisteSor, type StilistDurumu } from '@/lib/stilist';
import { ETKINLIKLER, HAVA_IDLERI, mevsimHavasi, type EtkinlikId, type HavaId, type Kombin, type Neden, type Uyari } from '@/lib/tarz';
import { renk, urunGolgesi, yazi } from '@/theme';

interface Sonuc {
  kombinler: Kombin[];
  uyarilar: Uyari[];
  bitti: boolean;
  durum: StilistDurumu;
}

export default function Stil() {
  const { t, dil } = useDil();
  const { parcalar, bugunGiydim } = useGardirop();
  const { kaydet, begenme, begenilmeyen, giydim, begen, begenilen, nedenler, kombinler: kayitlilar } = useKombinler();
  const zevk = useZevk();
  const [sorulan, setSorulan] = useState<Set<string>>(new Set()); // 👎 aldı, nedeni soruluyor
  const { parca: sabitParam } = useLocalSearchParams<{ parca?: string }>();
  const ust = useSafeAreaInsets().top;
  const { sehir, tarzlar, tesettur, cinsiyet } = useProfil();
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
  const [ozelAc, setOzelAc] = useState(false);
  const ozelGunler = ETKINLIKLER.filter((e) => e.ozel && (ozelAc || e.id === etkinlik)); // kapalıyken de seçili olan görünür
  const [not, setNot] = useState('');
  const [yukleniyor, setYukleniyor] = useState(false);
  const istekNo = useRef(0); // ayar değişince eski cevap ekrana düşmesin

  // Parça detayından "bu parçayla" ile gelindiyse seçimi güncelle
  if (sabitParam !== sonParam) {
    setSonParam(sabitParam);
    setSabitId(sabitParam || undefined);
    setSonuc(null);
  }

  const kaydirma = useBasaDonen<ScrollViewInstance>('stil');
  const sonucaKaydir = useRef(false);
  const sabit = parcalar.find((p) => p.id === sabitId);

  function sifirla() {
    istekNo.current++;
    setYukleniyor(false);
    setSonuc(null);
    setGosterilen(new Set());
  }

  async function hazirla(yeniden: boolean) {
    const no = ++istekNo.current;
    setYukleniyor(true);
    const r = await stilisteSor(
      parcalar,
      {
        etkinlik,
        hava,
        sabitId: sabit?.id,
        reddedilen: new Set(begenilmeyen),
        haric: yeniden ? gosterilen : undefined,
        tarzlar,
        tesettur,
        zevk,
      },
      {
        not,
        havaMetni: havaMetni(hava, sehir?.ad, havaSecim === null ? havaBilgisi.durum : null),
        cinsiyet,
        kombinler: kayitlilar,
        begenilen,
        nedenler,
      },
    );
    if (no !== istekNo.current) return;
    setYukleniyor(false);
    const anahtarlar = new Set(yeniden ? gosterilen : []);
    r.kombinler.forEach((k) => anahtarlar.add(k.anahtar));
    setGosterilen(anahtarlar);
    setSonuc({ kombinler: r.kombinler, uyarilar: r.uyarilar, durum: r.durum, bitti: yeniden && r.kombinler.length === 0 });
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
      parfumId: k.parfum?.parca.id,
      etkinlik,
      kaynak: 'tarz',
      ad: `${t.stil.etkinlikAd[etkinlik]} · ${t.stil.havaKisa[hava]}`,
    });
    setKaydedilen((o) => ({ ...o, [k.anahtar]: kayit.id }));
  }

  function kombinGiydim(k: Kombin) {
    k.ogeler.forEach((o) => bugunGiydim(o.parca.id));
    if (k.parfum) bugunGiydim(k.parfum.parca.id);
    const kayitId = kaydedilen[k.anahtar];
    if (kayitId) giydim(kayitId);
    setGiyilen((o) => new Set(o).add(k.anahtar));
  }

  function kombinBegenme(k: Kombin) {
    begenme(k.anahtar);
    setSorulan((o) => new Set(o).add(k.anahtar));
  }

  function nedenBitti(k: Kombin, kaldir: boolean) {
    setSorulan((o) => new Set([...o].filter((x) => x !== k.anahtar)));
    if (kaldir) setSonuc((o) => (o ? { ...o, kombinler: o.kombinler.filter((x) => x.anahtar !== k.anahtar) } : o));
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
        {!bos ? (
          <Pressable accessibilityRole="link" onPress={() => router.push('/sezon')} hitSlop={6} style={st.valiz}>
            <Etiket renk={renk.vurgu} boyut={10}>{t.sezon.bag}</Etiket>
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
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: ozelAc }} onPress={() => setOzelAc(!ozelAc)} hitSlop={8} style={{ alignSelf: 'flex-start' }}>
              <Text style={st.grupAd}>{`${t.stil.ozelGunler}\u00a0${ozelAc ? '–' : '+'}`}</Text>
            </Pressable>
            {ozelGunler.length ? <View style={st.cipler}>
              {ozelGunler.map((e) => (
                <Cip key={e.id} yazi={t.stil.etkinlikAd[e.id]} secili={e.id === etkinlik} onPress={() => { setEtkinlik(e.id); sifirla(); }} />
              ))}
            </View> : null}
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

          <View style={{ gap: 10 }}>
            <Etiket>{t.stil.not}</Etiket>
            <TextInput
              value={not}
              onChangeText={setNot}
              placeholder={t.stil.notYer}
              placeholderTextColor={renk.bosNokta}
              style={st.notGirdi}
              multiline
              maxLength={300}
              accessibilityLabel={t.stil.not}
            />
          </View>

          <Buton
            yazi={yukleniyor ? t.stil.dusunuyor : t.stil.hazirla}
            onPress={() => hazirla(false)}
            devreDisi={yukleniyor}
            simge={yukleniyor ? <ActivityIndicator size="small" color={renk.zemin} /> : <Simge ad="stil" boyut={16} renk={renk.zemin} kalinlik={1.6} />}
          />
          <KalanHak turler={['stilist', 'giydir']} />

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
              {t.stil.stilistDurum[sonuc.durum] ? <Text style={st.uyari}>{t.stil.stilistDurum[sonuc.durum]}</Text> : null}

              {sonuc.kombinler.map((k, i) => {
                const kayitli = !!kaydedilen[k.anahtar];
                const giyildi = giyilen.has(k.anahtar);
                return (
                  <View key={k.anahtar} style={st.kart}>
                    <Etiket renk={renk.vurgu}>{t.stil.kombinNo(i + 1, sonuc.kombinler.length)}</Etiket>
                    <KombinKolaj ogeler={k.ogeler} parfum={k.parfum?.parca} yukseklik={360} />
                    {k.aciklama ? (
                      <View style={{ gap: 6 }}>
                        <Etiket renk={renk.vurgu} boyut={9}>{t.stil.stilistNotu}</Etiket>
                        <Text style={st.aciklama}>{k.aciklama}</Text>
                        <Ilham id={k.ilham} />
                      </View>
                    ) : (
                      <View style={{ gap: 6 }}>
                        {k.nedenler.slice(0, 4).map((n, j) => (
                          <View key={j} style={st.neden}>
                            <View style={st.nokta} />
                            <Text style={st.nedenYazi}>{nedenMetni(n)}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                    <View style={st.parcalar}>
                      {k.ogeler.map((o) => (
                        <Pressable
                          key={o.parca.id}
                          accessibilityRole="link"
                          onPress={() => {
                            siraKaydet('parca', k.ogeler.map((x) => x.parca.id));
                            router.push({ pathname: '/parca/[id]', params: { id: o.parca.id } });
                          }}
                          style={({ pressed }) => [st.parcaCip, { opacity: pressed ? 0.7 : 1 }]}
                        >
                          <Image source={{ uri: fotoAdresi(o.parca.foto) }} style={st.parcaFoto} contentFit="contain" />
                          <Text style={st.parcaAd} numberOfLines={1}>{o.parca.ad}</Text>
                        </Pressable>
                      ))}
                    </View>
                    {k.parfum ? (
                      <Pressable
                        accessibilityRole="link"
                        onPress={() => router.push({ pathname: '/parca/[id]', params: { id: k.parfum!.parca.id } })}
                        style={({ pressed }) => [st.parfum, { opacity: pressed ? 0.7 : 1 }]}
                      >
                        <Image source={{ uri: fotoAdresi(k.parfum.parca.foto) }} style={st.parfumFoto} contentFit="contain" />
                        <View style={{ flex: 1, gap: 2 }}>
                          <Etiket renk={renk.vurgu} boyut={9}>{t.stil.parfum}</Etiket>
                          <Text style={st.parfumAd}>{k.parfum.parca.ad}</Text>
                          <Text style={st.nota} numberOfLines={3}>
                            {k.parfum.not ?? `${t.stil.parfumNeden(t.stil.havaKisa[hava], t.stil.etkinlikAd[etkinlik], !!k.parfum.bilgi.koyu && koyuKombinMi(k.ogeler))} ${k.parfum.bilgi.karakter[dil]}`}
                          </Text>
                        </View>
                      </Pressable>
                    ) : null}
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
                    {bedenDestekleniyor ? (
                      <Buton
                        yazi={t.uzerimde.ac}
                        tur="ikincil"
                        onPress={() => router.push({ pathname: '/uzerimde', params: { parcalar: k.ogeler.map((o) => o.parca.id).join(',') } })}
                        simge={<Simge ad="kisi" boyut={16} kalinlik={1.4} />}
                      />
                    ) : null}
                    {sorulan.has(k.anahtar) ? (
                      <NedenBegenmedin
                        anahtar={k.anahtar}
                        ogeler={k.ogeler}
                        etkinlik={etkinlik}
                        hava={hava}
                        tamamYazi={t.neden.tamam}
                        onTamam={() => nedenBitti(k, true)}
                        onGeriAl={() => nedenBitti(k, false)}
                      />
                    ) : (
                      <View style={st.begeniSatir}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityState={{ selected: begenilen.includes(k.anahtar) }}
                          onPress={() => begen(k.anahtar)}
                          hitSlop={8}
                          style={st.begenme}
                        >
                          <Simge ad={begenilen.includes(k.anahtar) ? 'kalpDolu' : 'kalp'} boyut={14} renk={begenilen.includes(k.anahtar) ? renk.vurgu : renk.soluk} kalinlik={1.6} />
                          <Text style={[st.begenmeYazi, begenilen.includes(k.anahtar) && { color: renk.vurgu }]}>{t.stil.begendim}</Text>
                        </Pressable>
                        <Pressable accessibilityRole="button" onPress={() => kombinBegenme(k)} hitSlop={8} style={st.begenme}>
                          <Simge ad="kapat" boyut={14} renk={renk.soluk} />
                          <Text style={st.begenmeYazi}>{t.stil.begenmedim}</Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                );
              })}

              {sonuc.kombinler.length > 0 || sonuc.bitti ? (
                <Buton
                  yazi={yukleniyor ? t.stil.dusunuyor : t.stil.karistir}
                  tur="ikincil"
                  devreDisi={yukleniyor}
                  onPress={() => hazirla(true)}
                  simge={yukleniyor ? <ActivityIndicator size="small" color={renk.metin} /> : <Simge ad="yenile" boyut={16} kalinlik={1.5} />}
                />
              ) : null}
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

/** Kombinin dayandığı trend ve kaynağı (dokununca sezon notları); trend yoksa kişisel tarz. */
function Ilham({ id }: { id?: string }) {
  const { t, dil } = useDil();
  const { cinsiyet } = useProfil();
  const trend = trendBul(id);
  const yayinlar = trend ? [...new Set(trendKaynaklari(trend, cinsiyet, dil).map((k) => k.yayin))].join(', ') : '';
  return (
    <View style={{ gap: 4, marginTop: 6 }}>
      <Etiket boyut={9}>{t.stil.ilham}</Etiket>
      {trend ? (
        <Pressable accessibilityRole="link" onPress={() => router.push('/sezon')} hitSlop={8}>
          <Text style={[st.havaYazi, { color: renk.vurgu }]}>
            {trend.ad[dil]} · {SEZON_ADI[trend.sezon][dil]} · {yayinlar}
          </Text>
        </Pressable>
      ) : (
        <Text style={st.havaYazi}>{t.stil.ilhamKisisel}</Text>
      )}
    </View>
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
  parfum: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderBottomWidth: 1, borderColor: renk.cizgi },
  parfumAd: { fontFamily: yazi.serif, fontSize: 17, lineHeight: 21, color: renk.metin },
  parfumFoto: { width: 34, height: 50, ...urunGolgesi(4, 6, 0.5) },
  nota: { fontFamily: yazi.govde, fontSize: 12, lineHeight: 17, color: renk.ikincil },
  butonlar: { flexDirection: 'row', gap: 12 },
  begeniSatir: { flexDirection: 'row', justifyContent: 'center', gap: 28 },
  begenme: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 6 },
  aciklama: { fontFamily: yazi.serifItalik, fontSize: 19, lineHeight: 26, color: renk.metin },
  notGirdi: {
    fontFamily: yazi.govde,
    fontSize: 14,
    lineHeight: 20,
    color: renk.metin,
    minHeight: 44,
    padding: 0,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: renk.cizgi,
  },
  begenmeYazi: { fontFamily: yazi.govde, fontSize: 13, color: renk.soluk },
  bos: { alignItems: 'center', gap: 12, paddingTop: 40 },
  bosBaslik: { fontFamily: yazi.serifItalik, fontSize: 30, color: renk.metin, textAlign: 'center', marginTop: 8 },
  bosMetin: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 21, color: renk.ikincil, textAlign: 'center' },
});
