// "Dolabıma yakışır mı?": beğendiğin ürünün bağlantısını yapıştır; tür, renk ve kumaş bağlantının yazısından okunur,
// ya da ekran görüntüsünde kıyafete dokun; eksik kalanı sen seçersin, parça dolaptakilerle denenir. ?metin= ile dolu açılır (alışveriş listesinden).
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GecisScroll, KaydirmaliGecis } from '@/components/KaydirmaliGecis';
import { BenzerAra } from '@/components/BenzerAra';
import { ListeButonu } from '@/components/ListeButonu';
import { OrnekSirasi, ParcaKutusu } from '@/components/OrnekSirasi';
import { Buton, Cip, Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { baglantiOku, kisaBaglantiMi, type BaglantiBilgisi } from '@/lib/baglanti';
import { giydirDestekleniyor, urunuKirp } from '@/lib/banaGiydir';
import { bakimDegistir, listeFotoAnahtari, useBakim, yeniKimlik } from '@/lib/bakimDurum';
import { KUMASLAR, RENKLER, secenekAdi } from '@/lib/etiketler';
import { fotoyuSakla } from '@/lib/fotoDepo';
import { useGardirop } from '@/lib/gardirop';
import { geriDon } from '@/lib/gezinti';
import { benzerSozu } from '@/lib/benzer';
import { goruntudenTahmin, goruntuDestekleniyor, goruntuHazirla, type GoruntuTahmini } from '@/lib/goruntu';
import { ihtiyacAdi, ihtiyacKombinleri } from '@/lib/ihtiyac';
import { altKategoriBul, kategorileriSirala, profileUygun } from '@/lib/kategoriler';
import { panoOku } from '@/lib/pano';
import { useProfil } from '@/lib/profil';
import { kisaBaglantiyiAc } from '@/lib/stilist';
import { VARSAYILANLAR } from '@/lib/varsayilanlar';
import { yakisirMi, type DenenenParca, type YakisirSonucu } from '@/lib/yakisir';
import { kose, renk, yazi } from '@/theme';

type Alan = 'tur' | 'renk' | 'kumas';

export default function Yakisir() {
  const { t, dil } = useDil();
  const { top, bottom } = useSafeAreaInsets();
  const { metin: gelen } = useLocalSearchParams<{ metin?: string }>();
  const { cinsiyet, tesettur } = useProfil();
  const { liste } = useBakim();
  const [ilk] = useState(() => (gelen ? baglantiOku(gelen) : {}));
  const [metin, setMetin] = useState(gelen ?? '');
  const [b, setB] = useState<BaglantiBilgisi>(ilk);
  const [acik, setAcik] = useState<Alan | null>(gelen ? eksik(ilk) : null);
  const [katSecili, setKatSecili] = useState(ilk.kategori ?? 'ust');
  const [listeId, setListeId] = useState<string | null>(null);
  const [panoNotu, setPanoNotu] = useState(false);
  // Adında ürün yazmayan kısa bağlantı açılır; açılınca adres uzunuyla değişir, açılamayan burada tutulur
  const [acilmayan, setAcilmayan] = useState<string | null>(null);
  const kisa = kisaBaglantiMi(b.adres) && !b.ad ? b.adres : null;
  const acilamadi = !!kisa && acilmayan === kisa;
  const aciliyor = !!kisa && !acilamadi;
  useEffect(() => {
    if (!kisa) return;
    let iptal = false;
    kisaBaglantiyiAc(kisa).then((uzun) => {
      if (iptal) return;
      const y = uzun ? baglantiOku(uzun) : null;
      if (!y?.ad) return setAcilmayan(kisa);
      setB((e) => {
        // Beklerken elle seçilen değişmez
        const son = { ...y, ...Object.fromEntries(Object.entries(e).filter(([k, v]) => v && k !== 'adres' && k !== 'magaza')) };
        setAcik(eksik(son));
        return son;
      });
      if (y.kategori) setKatSecili(y.kategori);
    });
    return () => {
      iptal = true;
    };
  }, [kisa]);
  // Ekran görüntüsü: kıyafete dokununca tür ve renk tahmin edilir (cihazda)
  const [goruntu, setGoruntu] = useState<{ uri: string; oran: number } | null>(null);
  const [nokta, setNokta] = useState<{ x: number; y: number } | null>(null);
  const [tahmin, setTahmin] = useState<GoruntuTahmini | 'calisiyor' | 'olmadi' | null>(null);
  const [inen, setInen] = useState(0); // modelin inen kısmı, 0–1
  const tahminYeri = useRef<React.ComponentRef<typeof View>>(null);
  const tahminNo = useRef(0); // eski dokunuşun geç gelen sonucu yenisini ezmesin
  const goruntuSec = async () => {
    goruntuHazirla(setInen);
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 }).catch(() => null);
    const g = r?.assets?.[0];
    if (!g) return;
    tahminNo.current++;
    setGoruntu({ uri: g.uri, oran: g.width && g.height ? g.width / g.height : 0.46 });
    setNokta(null);
    setTahmin(null);
    setAcik(null);
    setPanoNotu(false);
    setListeId(null);
    setB((e) => ({ adres: e.adres, magaza: e.magaza, ad: e.ad }));
  };
  const goruntuyeDokun = (yer: { x: number; y: number }) => {
    if (!goruntu) return;
    const no = ++tahminNo.current;
    setNokta(yer);
    setTahmin('calisiyor');
    goruntudenTahmin(goruntu.uri, yer, (k, a) => k !== 'ev' && k !== 'parfum' && profileUygun(k, a, cinsiyet, tesettur))
      .then((s) => {
        if (no !== tahminNo.current) return;
        setTahmin(s);
        // Sonuç görüntünün altında kalıyor: tahmin gelince oraya kay (yalnız web)
        setTimeout(() => (tahminYeri.current as unknown as HTMLElement | null)?.scrollIntoView?.({ behavior: 'smooth', block: 'center' }), 60);
        const ilkTur = s.turler[0];
        if (ilkTur) setKatSecili(ilkTur.kategori);
        setListeId(null);
        setB((e) => {
          const y = { adres: e.adres, magaza: e.magaza, ad: e.ad, kategori: ilkTur?.kategori, altKategori: ilkTur?.altKategori, renk: s.renk };
          setAcik(eksik(y));
          return y;
        });
      })
      .catch(() => {
        if (no !== tahminNo.current) return;
        setTahmin('olmadi');
        setAcik('tur');
      });
  };
  const basladi = !!metin.trim() || !!b.altKategori || !!goruntu;

  const oku = (m: string) => {
    const y = baglantiOku(m);
    setMetin(m);
    tahminNo.current++;
    setGoruntu(null);
    setTahmin(null);
    setB(y);
    setAcik(eksik(y));
    if (y.kategori) setKatSecili(y.kategori);
    setListeId(null);
    setPanoNotu(false);
    setAcilmayan(null);
  };
  const yapistir = async () => {
    const m = await panoOku();
    setPanoNotu(!m.trim());
    if (m.trim()) oku(m.trim());
  };
  const sec = (d: Partial<BaglantiBilgisi>) => {
    const y = { ...b, ...d };
    setB(y);
    setAcik(eksik(y));
    // Listeye renksiz eklenmişse renk ve kumaş aynı kayda işlenir, ikinci kez eklenmez
    if (listeId && !d.altKategori) bakimDegistir((v) => ({ ...v, liste: v.liste.map((o) => (o.id === listeId && o.parca ? { ...o, parca: { ...o.parca, renk: y.renk, kumas: y.kumas } } : o)) }));
    else setListeId(null);
  };

  const denenen = useMemo<DenenenParca | null>(
    () => (b.kategori && b.altKategori && b.renk ? { kategori: b.kategori, altKategori: b.altKategori, renk: b.renk, kumas: b.kumas, desen: b.desen } : null),
    [b.kategori, b.altKategori, b.renk, b.kumas, b.desen],
  );
  const parca = denenen && { kategori: denenen.kategori, altKategori: denenen.altKategori, renk: denenen.renk, kumas: denenen.kumas };
  const listeParcasi = b.kategori && b.altKategori ? { kategori: b.kategori, altKategori: b.altKategori, renk: b.renk, kumas: b.kumas } : null;
  const benzer = b.kategori && b.altKategori ? benzerSozu({ ...b, kategori: b.kategori, altKategori: b.altKategori }, cinsiyet) : '';
  const listede = !!listeId && liste.some((o) => o.id === listeId);
  const listeDegis = async () => {
    if (listeId && listede) return bakimDegistir((v) => ({ ...v, liste: v.liste.filter((o) => o.id !== listeId) }));
    const id = yeniKimlik();
    setListeId(id);
    if (!listeParcasi) return;
    // Ekran görüntüsündeki kıyafet listede kalır: "Bana giydir" onu kullanır
    const foto = goruntu && nokta ? await urunuKirp(goruntu.uri, nokta, listeParcasi.kategori).then((u) => fotoyuSakla(u, listeFotoAnahtari(id), 'kesik')).catch(() => undefined) : undefined;
    bakimDegistir((v) => ({ ...v, liste: [...v.liste, { id, parca: listeParcasi, ad: b.ad, adres: b.adres, magaza: b.magaza, foto }] }));
  };
  // Ev giyimi ve parfüm kombine girmediği için burada denenmez
  const kategoriler = kategorileriSirala(cinsiyet, tesettur).filter((k) => k.id !== 'ev' && k.id !== 'parfum' && (!k.tesettur || tesettur));
  const satirlar: { id: Alan; ad: string; deger: string }[] = [
    { id: 'tur', ad: t.yakisir.tur, deger: b.kategori && b.altKategori ? (altKategoriBul(b.kategori, b.altKategori)?.ad[dil] ?? '') : '' },
    { id: 'renk', ad: t.yakisir.renk, deger: secenekAdi(RENKLER, b.renk, dil) },
    { id: 'kumas', ad: t.yakisir.kumas, deger: secenekAdi(KUMASLAR, b.kumas ?? (b.altKategori ? VARSAYILANLAR[b.altKategori]?.kumas : undefined), dil) },
  ];

  const urunuAc = b.adres ? <Buton yazi={t.liste.urunuAc} tur="ikincil" onPress={() => Linking.openURL(b.adres!)} /> : null;

  return (
    <KaydirmaliGecis onKapat={geriDon}>
      <GecisScroll style={st.ekran} contentContainerStyle={[st.icerik, { paddingTop: top + 12, paddingBottom: bottom + 40 }]} keyboardShouldPersistTaps="handled">
        <View style={st.ust}>
          <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()}>
            <Simge ad="geri" boyut={18} kalinlik={1.5} />
          </YuvarlakButon>
          <ListeButonu />
        </View>
        <View style={{ gap: 10 }}>
          <Text style={st.baslik}>{t.yakisir.baslik}</Text>
          <Text style={st.not}>{t.yakisir.giris}</Text>
        </View>

        <View style={{ gap: 14 }}>
          <TextInput value={metin} onChangeText={oku} placeholder={t.yakisir.yer} placeholderTextColor={renk.soluk} style={st.girdi} autoCapitalize="none" autoCorrect={false} accessibilityLabel={t.yakisir.yer} />
          <Buton yazi={t.yakisir.yapistir} tur={basladi ? 'ikincil' : 'ana'} onPress={yapistir} />
          {goruntuDestekleniyor ? <Buton yazi={goruntu ? t.yakisir.baskaGoruntu : t.yakisir.goruntu} tur="ikincil" onPress={goruntuSec} /> : null}
          {panoNotu ? <Text style={st.not}>{t.yakisir.panoBos}</Text> : null}
          {!basladi ? (
            <Pressable accessibilityRole="button" onPress={() => setAcik('tur')} style={st.bag}><Etiket>{t.yakisir.elle}</Etiket></Pressable>
          ) : null}
        </View>

        {goruntu ? (
          <View style={{ gap: 12 }}>
            <Text style={st.neden}>{t.yakisir.dokun}</Text>
            <Pressable
              accessibilityRole="imagebutton"
              accessibilityLabel={t.yakisir.dokun}
              onPress={(e) => {
                const r = (e.currentTarget as unknown as HTMLElement).getBoundingClientRect();
                const n = e.nativeEvent as unknown as MouseEvent;
                goruntuyeDokun({ x: (n.clientX - r.left) / r.width, y: (n.clientY - r.top) / r.height });
              }}
              style={[st.goruntu, { aspectRatio: goruntu.oran }]}
            >
              <Image source={{ uri: goruntu.uri }} style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]} contentFit="fill" />
              {nokta ? <View style={[st.nokta, { left: `${nokta.x * 100}%`, top: `${nokta.y * 100}%` }]} /> : null}
            </Pressable>
            {tahmin === 'calisiyor' ? (
              <View style={st.bekle}><ActivityIndicator color={renk.vurgu} /><Text style={st.not}>{inen > 0 && inen < 1 ? t.yakisir.iniyor(Math.round(inen * 100)) : t.yakisir.bakiliyor}</Text></View>
            ) : null}
            {tahmin === 'olmadi' ? <Text style={st.not}>{t.yakisir.tahminOlmadi}</Text> : null}
            {tahmin && typeof tahmin === 'object' && tahmin.turler.length ? (
              <View ref={tahminYeri} style={{ gap: 10 }}>
                <Etiket boyut={10}>{t.yakisir.tahmin}</Etiket>
                <View style={st.cipler}>
                  {tahmin.turler.map((x) => (
                    <Cip
                      key={`${x.kategori}/${x.altKategori}`}
                      yazi={altKategoriBul(x.kategori, x.altKategori)?.ad[dil] ?? ''}
                      secili={b.altKategori === x.altKategori && b.kategori === x.kategori}
                      onPress={() => {
                        setKatSecili(x.kategori);
                        sec({ kategori: x.kategori, altKategori: x.altKategori });
                      }}
                    />
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        ) : null}

        {(goruntu ? !!tahmin && tahmin !== 'calisiyor' : basladi) || acik ? (
          <View>
            {aciliyor ? (
              <View style={st.bekle}><ActivityIndicator color={renk.vurgu} /><Text style={st.not}>{t.yakisir.aciliyor}</Text></View>
            ) : null}
            {acilamadi ? <Text style={[st.not, { paddingBottom: 10 }]}>{t.yakisir.acilamadi}</Text> : null}
            {b.ad || b.magaza ? <Text style={[st.not, { paddingBottom: 10 }]}>{[b.magaza, b.ad].filter(Boolean).join(' · ')}</Text> : null}
            {satirlar.map((s) => (
              <View key={s.id} style={st.satir}>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: acik === s.id }} accessibilityLabel={`${s.ad}: ${s.deger || t.yakisir.sec}`} onPress={() => setAcik(acik === s.id ? null : s.id)} style={st.satirUst}>
                  <Etiket>{s.ad}</Etiket>
                  <Text style={[st.deger, !s.deger && { color: renk.vurgu }]}>{s.deger || t.yakisir.sec}</Text>
                </Pressable>
                {acik === s.id && s.id === 'tur' ? (
                  <View style={{ gap: 14, paddingBottom: 16 }}>
                    <View style={st.cipler}>{kategoriler.map((k) => <Cip key={k.id} yazi={k.kisa[dil]} secili={katSecili === k.id} onPress={() => setKatSecili(k.id)} />)}</View>
                    <View style={[st.cipler, st.altCipler]}>
                      {kategoriler.find((k) => k.id === katSecili)?.alt.map((a) => (
                        <Cip key={a.id} yazi={a.ad[dil]} secili={b.altKategori === a.id && b.kategori === katSecili} onPress={() => sec({ kategori: katSecili, altKategori: a.id })} />
                      ))}
                    </View>
                  </View>
                ) : null}
                {acik === s.id && s.id === 'renk' ? (
                  <View style={[st.cipler, { paddingBottom: 16 }]}>{RENKLER.map((r) => <Cip key={r.id} yazi={r.ad[dil]} renkNoktasi={r.hex} secili={b.renk === r.id} onPress={() => sec({ renk: r.id })} />)}</View>
                ) : null}
                {acik === s.id && s.id === 'kumas' ? (
                  <View style={[st.cipler, { paddingBottom: 16 }]}>{KUMASLAR.map((k) => <Cip key={k.id} yazi={k.ad[dil]} secili={b.kumas === k.id} onPress={() => sec({ kumas: k.id })} />)}</View>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}

        {!parca && listeParcasi && !aciliyor && !(goruntu && tahmin === 'calisiyor') ? (
          <View style={{ gap: 10 }}>
            <Text style={st.not}>{t.yakisir.renkNot}</Text>
            <Buton yazi={listede ? t.ihtiyac.listede : t.ihtiyac.listeye} onPress={listeDegis} tur={listede ? 'ikincil' : 'ana'} />
            {listede && giydirDestekleniyor ? <Buton yazi={t.giydir.ac} onPress={() => router.push({ pathname: '/giydir/[id]', params: { id: listeId! } })} /> : null}
            {urunuAc}
          </View>
        ) : null}

        {denenen && parca ? (
          <>
            <Sonuc denenen={denenen} />
            <View style={{ gap: 10 }}>
              <Buton yazi={listede ? t.ihtiyac.listede : t.ihtiyac.listeye} onPress={listeDegis} tur={listede ? 'ikincil' : 'ana'} />
              {urunuAc}
              {listede && giydirDestekleniyor ? <Buton yazi={t.giydir.ac} onPress={() => router.push({ pathname: '/giydir/[id]', params: { id: listeId! } })} /> : null}
              <Buton
                yazi={t.yakisir.aldim}
                tur="ikincil"
                onPress={() => {
                  if (listede) listeDegis(); // alındı: listeden düşer
                  router.push({ pathname: '/parca-ekle', params: { ...(listeId ? { alinan: listeId } : {}), kategori: parca.kategori, tur: parca.altKategori, renk: parca.renk, ...(parca.kumas ? { kumas: parca.kumas } : {}) } });
                }}
              />
            </View>
            <Text style={st.not}>{t.yakisir.not}</Text>
          </>
        ) : null}
        {benzer ? <BenzerAra key={benzer} soz={benzer} parca={b.kategori && b.altKategori ? { kategori: b.kategori, altKategori: b.altKategori } : undefined} /> : null}
      </GecisScroll>
    </KaydirmaliGecis>
  );
}

// Renk bağlantıda yazmıyorsa sorulmaz: isteyen seçer, listeye renksiz de eklenir
const eksik = (b: BaglantiBilgisi): Alan | null => (!b.altKategori ? 'tur' : null);

function Sonuc({ denenen }: { denenen: DenenenParca }) {
  const { t, dil } = useDil();
  const { parcalar, hazir } = useGardirop();
  const { tarzlar, tesettur } = useProfil();
  const [s, setS] = useState<{ icin: DenenenParca; sonuc: YakisirSonucu } | null>(null);
  useEffect(() => {
    if (!hazir) return;
    let iptal = false;
    yakisirMi(denenen, parcalar, { tarzlar, tesettur }, () => iptal).then((sonuc) => sonuc && !iptal && setS({ icin: denenen, sonuc }));
    return () => {
      iptal = true;
    };
  }, [denenen, parcalar, hazir, tarzlar, tesettur]);
  const r = s?.icin === denenen ? s.sonuc : null;
  const kombinler = useMemo(() => (r?.ihtiyac ? ihtiyacKombinleri(r.ihtiyac, parcalar, tarzlar, tesettur) : []), [r, parcalar, tarzlar, tesettur]);
  if (!r) return <ActivityIndicator color={renk.vurgu} />;

  const ad = ihtiyacAdi(denenen, dil);
  const tur = (altKategoriBul(denenen.kategori, denenen.altKategori)?.ad[dil] ?? ad).toLocaleLowerCase(dil);
  if (!r.toplam) return <Text style={st.neden}>{t.yakisir.dolapBos}</Text>;
  const nedenler = [
    r.uyan ? t.yakisir.uyan(r.toplam, r.uyan) : t.yakisir.uyanYok,
    r.uyan && r.canli ? t.yakisir.canli : '',
    r.turSayisi ? t.yakisir.turVar(r.turSayisi, tur) : r.benzerler.length ? '' : t.yakisir.turYok(tur),
    r.etkinlikler.length ? t.yakisir.nerede(r.etkinlikler.map((e) => t.stil.etkinlikAd[e].toLocaleLowerCase(dil)).join(', ')) : '',
  ].filter(Boolean);
  return (
    <View style={st.sonuc}>
      <Etiket>{ad}</Etiket>
      <Text style={st.karar}>{t.yakisir.karar[r.karar]}</Text>
      <Text style={st.neden}>{nedenler.join(' ')}</Text>
      {r.benzerler.length ? (
        <View style={{ gap: 10 }}>
          <Etiket boyut={10} renk={renk.vurgu}>{t.yakisir.benzer(r.benzerler.length)}</Etiket>
          <View style={{ flexDirection: 'row', gap: 8 }}>{r.benzerler.slice(0, 4).map((p) => <ParcaKutusu key={p.id} parca={p} />)}</View>
        </View>
      ) : null}
      {r.ihtiyac && kombinler.length ? (
        <View style={{ gap: 10 }}>
          <Etiket boyut={10}>{t.ihtiyac.ornek}</Etiket>
          {kombinler.map((ogeler, i) => <OrnekSirasi key={i} yeni={r.ihtiyac!.parca} ad={ad} ogeler={ogeler} />)}
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, gap: 26 },
  ust: { flexDirection: 'row', justifyContent: 'space-between' },
  baslik: { fontFamily: yazi.serif, fontSize: 40, lineHeight: 44, color: renk.metin, letterSpacing: -0.4 },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  girdi: { minHeight: 44, borderBottomWidth: 1, borderBottomColor: renk.cizgiAcik, color: renk.metin, fontFamily: yazi.govde, fontSize: 16 },
  goruntu: { height: 460, maxWidth: '100%', alignSelf: 'center', borderRadius: kose.kart, overflow: 'hidden', backgroundColor: renk.yuzey },
  nokta: { position: 'absolute', width: 26, height: 26, marginLeft: -13, marginTop: -13, borderRadius: 13, borderWidth: 2, borderColor: renk.vurgu, backgroundColor: 'rgba(201,169,110,0.3)', pointerEvents: 'none' },
  bekle: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 10 },
  bag: { alignSelf: 'flex-start', minHeight: 36, justifyContent: 'center' },
  satir: { borderBottomWidth: 1, borderBottomColor: renk.cizgi },
  satirUst: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, gap: 16 },
  deger: { fontFamily: yazi.govdeOrta, fontSize: 15, color: renk.metin },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  altCipler: { paddingLeft: 12, borderLeftWidth: 1, borderLeftColor: renk.vurgu },
  sonuc: { gap: 14 },
  karar: { fontFamily: yazi.serifItalik, fontSize: 32, lineHeight: 37, color: renk.vurgu },
  neden: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 21, color: renk.metin },
});
