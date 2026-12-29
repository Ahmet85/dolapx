// "Bana giydir": alışveriş listesindeki kıyafet, dolaptan kurulan bir kombinle kullanıcının boydan fotoğrafında hazırlanır.
// Görseller yalnız düğmeye basınca ara sunucuya gider; sonuç Örnekler → Alınacaklar'a kaydedilir.
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GecisScroll, KaydirmaliGecis } from '@/components/KaydirmaliGecis';
import { OrnekSirasi } from '@/components/OrnekSirasi';
import { Buton, Etiket, YuvarlakButon } from '@/components/Ortak';
import { KalanHak } from '@/components/KalanHak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { bakimDegistir, listeFotoAnahtari, useBakim, yeniKimlik } from '@/lib/bakimDurum';
import { banaGiydir, giydirDestekleniyor, urunuKirp, type GiydirHatasi } from '@/lib/banaGiydir';
import { bedenOku, type BedenKaydi } from '@/lib/bedenKaydi';
import { fotoAdresi, fotoVerisi, fotoyuSakla } from '@/lib/fotoDepo';
import { goruntudenRenk } from '@/lib/goruntu';
import { useGardirop } from '@/lib/gardirop';
import { geriDon } from '@/lib/gezinti';
import { ihtiyacAdi, ihtiyacKombinleri, type Ihtiyac } from '@/lib/ihtiyac';
import { ALINACAKLAR, useOrnekler } from '@/lib/ornekler';
import { useProfil } from '@/lib/profil';
import { stilistAyariOku } from '@/lib/stilist';
import { ANA_ROLLER } from '@/lib/tarz';
import { yakisirMi } from '@/lib/yakisir';
import { kose, renk, yazi } from '@/theme';

export default function BanaGiydir() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, dil } = useDil();
  const g = t.giydir;
  const { top, bottom } = useSafeAreaInsets();
  const { liste, hazir } = useBakim();
  const { parcalar, hazir: dolapHazir } = useGardirop();
  const { tarzlar, tesettur } = useProfil();
  const { gorselEkle } = useOrnekler();
  const o = liste.find((x) => x.id === id);
  const p = o?.parca;
  const ad = p ? ihtiyacAdi(p, dil) : '';

  // Boydan fotoğraf ve bağlantı başka ekranda eklenir; dönünce yeniden bakılır
  const [beden, setBeden] = useState<BedenKaydi | null | undefined>(undefined);
  const [bagli, setBagli] = useState<boolean | undefined>(undefined);
  useFocusEffect(
    useCallback(() => {
      bedenOku().then(setBeden);
      stilistAyariOku().then((a) => setBagli(!!a));
    }, []),
  );

  // Ürünün görseli: seçilen ekran görüntüsünde kıyafete dokununca kırpılır
  const [goruntu, setGoruntu] = useState<{ uri: string; oran: number } | null>(null);
  const [gorselHatasi, setGorselHatasi] = useState(false);
  const goruntuSec = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 }).catch(() => null);
    const s = r?.assets?.[0];
    if (!s) return;
    setGorselHatasi(false);
    setGoruntu({ uri: s.uri, oran: s.width && s.height ? s.width / s.height : 0.46 });
  };
  const dokun = async (nokta: { x: number; y: number }) => {
    if (!goruntu) return;
    try {
      const foto = await fotoyuSakla(await urunuKirp(goruntu.uri, nokta, p?.kategori ?? ''), listeFotoAnahtari(id), 'kesik');
      // Bağlantıdan renksiz eklenen ürünün rengi görselinden okunur
      const renkGoruntuden = p?.renk ? undefined : await goruntudenRenk(goruntu.uri, nokta).catch(() => undefined);
      await bakimDegistir((v) => ({ ...v, liste: v.liste.map((x) => (x.id === id ? { ...x, foto, parca: x.parca && { ...x.parca, renk: x.parca.renk ?? renkGoruntuden } } : x)) }));
      setGoruntu(null);
    } catch {
      setGorselHatasi(true);
    }
  };

  // Dolaptan ürünün yanına kurulan kombinler
  const kategori = p?.kategori;
  const altKategori = p?.altKategori;
  const renkId = p?.renk;
  const kumas = p?.kumas;
  const [ihtiyac, setIhtiyac] = useState<Ihtiyac | null | undefined>(undefined);
  useEffect(() => {
    if (!dolapHazir || !kategori || !altKategori || !renkId) return;
    let iptal = false;
    yakisirMi({ kategori, altKategori, renk: renkId, kumas }, parcalar, { tarzlar, tesettur }, () => iptal).then((s) => !iptal && setIhtiyac(s?.ihtiyac ?? null));
    return () => {
      iptal = true;
    };
  }, [dolapHazir, kategori, altKategori, renkId, kumas, parcalar, tarzlar, tesettur]);
  const kombinler = useMemo(() => (ihtiyac ? ihtiyacKombinleri(ihtiyac, parcalar, tarzlar, tesettur) : []), [ihtiyac, parcalar, tarzlar, tesettur]);
  const [secili, setSecili] = useState(0);
  const kombin = kombinler[secili] ?? kombinler[0];

  const [durum, setDurum] = useState<'bos' | 'hazirlaniyor' | GiydirHatasi>('bos');
  const acik = useRef(true);
  useEffect(() => {
    acik.current = true;
    return () => {
      acik.current = false;
    };
  }, []);

  async function hazirla() {
    if (!o?.foto || !p || !beden || !kombin || !ihtiyac || durum === 'hazirlaniyor') return;
    setDurum('hazirlaniyor');
    const urun = { ...ihtiyac.parca, ad, foto: o.foto };
    const ana = kombin.filter((x) => x.parca.id !== ihtiyac.parca.id && ANA_ROLLER.includes(x.rol));
    const urunFotosu = await fotoVerisi(o.foto).catch(() => undefined);
    const s = await banaGiydir({ beden, urun, parcalar: ana.map((x) => x.parca), dis: kombin.some((x) => x.rol === 'dis') });
    if ('hata' in s || !urunFotosu) return setDurum('hata' in s ? s.hata : 'servis');
    const ornekId = `al-${yeniKimlik()}`;
    try {
      await gorselEkle({
        id: ornekId,
        no: 0,
        ad,
        seckin: ALINACAKLAR,
        bolum: t.stil.etkinlikAd[ihtiyac.dar.etkinlik],
        etkinlik: ihtiyac.dar.etkinlik,
        parcaIdler: ana.slice(0, 4).map((x) => x.parca.id),
        gorsel: s.gorsel,
        oran: s.oran,
        alinacak: { listeId: o.id, ad, foto: urunFotosu, kategori: p.kategori, altKategori: p.altKategori, renk: p.renk, kumas: p.kumas, adres: o.adres },
      });
    } catch {
      return setDurum('servis');
    }
    setDurum('bos');
    if (acik.current) router.replace({ pathname: '/ornek/[id]', params: { id: ornekId } });
  }

  const calisiyor = durum === 'hazirlaniyor';
  const tamam = !!o?.foto && !goruntu && !!beden && !!bagli && !!kombin;

  return (
    <KaydirmaliGecis onKapat={geriDon}>
      <GecisScroll style={st.ekran} contentContainerStyle={[st.icerik, { paddingTop: top + 12, paddingBottom: bottom + 40 }]}>
        <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()}>
          <Simge ad="geri" boyut={18} kalinlik={1.5} />
        </YuvarlakButon>
        <View style={{ gap: 10 }}>
          <Text style={st.baslik}>{g.baslik}</Text>
          <Text style={st.not}>{giydirDestekleniyor ? g.giris : t.uzerimde.telefonda}</Text>
        </View>

        {!giydirDestekleniyor || !hazir ? null : !o || !p ? (
          <Text style={st.metin}>{g.yok}</Text>
        ) : (
          <>
            <View style={st.bolum}>
              <Etiket renk={renk.vurgu}>{g.urun}</Etiket>
              {goruntu ? (
                <>
                  <Text style={st.metin}>{g.dokun(ad)}</Text>
                  <Pressable
                    accessibilityRole="imagebutton"
                    accessibilityLabel={g.dokun(ad)}
                    onPress={(e) => {
                      const r = (e.currentTarget as unknown as HTMLElement).getBoundingClientRect();
                      const n = e.nativeEvent as unknown as MouseEvent;
                      dokun({ x: (n.clientX - r.left) / r.width, y: (n.clientY - r.top) / r.height });
                    }}
                    style={[st.goruntu, { aspectRatio: goruntu.oran }]}
                  >
                    <Image source={{ uri: goruntu.uri }} style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]} contentFit="fill" />
                  </Pressable>
                  {gorselHatasi ? <Text style={st.hata}>{g.gorselOlmadi}</Text> : null}
                </>
              ) : (
                <View style={st.urun}>
                  {o.foto ? <Image source={{ uri: fotoAdresi(o.foto) }} style={st.urunFoto} contentFit="contain" accessibilityLabel={ad} /> : null}
                  <View style={{ flex: 1, gap: 6 }}>
                    <Text style={st.ad}>{ad}</Text>
                    <Text style={st.not}>{o.foto ? g.gorselVar : g.gorselYok}</Text>
                  </View>
                </View>
              )}
              {!calisiyor ? <Buton yazi={o.foto || goruntu ? g.baskaGorsel : g.gorselSec} tur={o.foto || goruntu ? 'ikincil' : 'ana'} onPress={goruntuSec} /> : null}
            </View>

            {p.renk ? <View style={st.bolum}>
              <Etiket renk={renk.vurgu}>{g.kombin}</Etiket>
              {ihtiyac === undefined ? <ActivityIndicator color={renk.vurgu} /> : null}
              {ihtiyac === null || (ihtiyac && !kombinler.length) ? <Text style={st.metin}>{g.kombinYok}</Text> : null}
              {ihtiyac ? kombinler.map((k, i) => (
                <View key={i} style={[st.secenek, k === kombin && { borderColor: renk.vurgu }]}>
                  <OrnekSirasi yeni={{ ...ihtiyac.parca, foto: o.foto ?? '' }} ad={ad} ogeler={k} />
                  {kombinler.length > 1 ? (
                    <Pressable accessibilityRole="radio" accessibilityState={{ checked: k === kombin }} disabled={calisiyor} onPress={() => setSecili(i)} style={st.sec}>
                      <Etiket boyut={10} renk={k === kombin ? renk.vurgu : undefined}>{k === kombin ? g.secili : g.sec}</Etiket>
                    </Pressable>
                  ) : null}
                </View>
              )) : null}
            </View> : null}

            {beden === null ? (
              <View style={st.bolum}>
                <Text style={st.metin}>{g.bedenYok}</Text>
                <Buton yazi={g.bedenEkle} tur="ikincil" onPress={() => router.push('/uzerimde')} />
              </View>
            ) : null}
            {bagli === false ? (
              <View style={st.bolum}>
                <Text style={st.metin}>{g.hatalar.ayar}</Text>
                <Buton yazi={t.ornek.profileGit} tur="ikincil" onPress={() => router.navigate('/profil')} />
              </View>
            ) : null}

            <View style={{ gap: 12 }}>
              <Text style={st.not}>{g.gizlilik}</Text>
              {calisiyor ? (
                <View style={st.bekle}><ActivityIndicator color={renk.vurgu} /><Text style={[st.metin, { flex: 1 }]}>{g.hazirlaniyor}</Text></View>
              ) : (
                <Buton yazi={g.hazirla} onPress={hazirla} devreDisi={!tamam} simge={<Simge ad="kisi" boyut={16} renk={renk.zemin} kalinlik={1.6} />} />
              )}
              <KalanHak turler={['giydir']} />
              {durum !== 'bos' && durum !== 'hazirlaniyor' ? <Text style={st.hata}>{g.hatalar[durum]}</Text> : null}
            </View>
          </>
        )}
      </GecisScroll>
    </KaydirmaliGecis>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, gap: 26 },
  baslik: { fontFamily: yazi.serif, fontSize: 40, lineHeight: 44, color: renk.metin, letterSpacing: -0.4 },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  metin: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 21, color: renk.metin },
  hata: { fontFamily: yazi.govdeOrta, fontSize: 14, lineHeight: 21, color: renk.vurgu },
  bolum: { gap: 14 },
  urun: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  urunFoto: { width: 110, height: 140, borderRadius: kose.kart, backgroundColor: renk.yuzey },
  ad: { fontFamily: yazi.serif, fontSize: 24, lineHeight: 28, color: renk.metin },
  goruntu: { height: 460, maxWidth: '100%', alignSelf: 'center', borderRadius: kose.kart, overflow: 'hidden', backgroundColor: renk.yuzey },
  secenek: { padding: 10, gap: 4, borderWidth: 1, borderColor: renk.cizgi, borderRadius: kose.kart },
  sec: { minHeight: 40, justifyContent: 'center' },
  bekle: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
