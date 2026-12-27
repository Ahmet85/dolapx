// Parça ekle: fotoğraf çek / galeriden seç → (arka plan silme, yapay zekâ etiketleme: sunucu gelince)
// → kullanıcı etiketleri onaylar/düzeltir → dolaba ekle.
// ?id=<parça> ile açılırsa aynı form mevcut parçayı düzenler (fotoğraf değişmez).
// ?kategori=&tur=<alt kategori>&renk=&kumas= ile açılırsa (alışveriş listesinden) bilgiler dolu gelir.
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Buton, Cip, Etiket, PuanNoktalari, Spot, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { geriDon } from '@/lib/gezinti';
import { useOrnekler } from '@/lib/ornekler';
import { arkaPlanDestekleniyor, arkaPlanHazirla, arkaPlaniKaldir } from '@/lib/arkaPlan';
import { fotoAdresi } from '@/lib/fotoDepo';
import { DESENLER, KALIPLAR, KUMASLAR, MEVSIMLER, RENKLER, secenekAdi } from '@/lib/etiketler';
import { useGardirop, type Puan } from '@/lib/gardirop';
import { altKategoriBul, kategorileriSirala, profileUygun } from '@/lib/kategoriler';
import { fiyatOku, mevsimMetni } from '@/lib/ozet';
import { useProfil } from '@/lib/profil';
import { etiketlemeDestekleniyor, etiketlemeHazirla, etiketTahmin } from '@/lib/etiketle';
import { renkPaylari, renkTahmin } from '@/lib/renkBul';
import { VARSAYILANLAR } from '@/lib/varsayilanlar';
import { renk, urunGolgesi, ustuZemin, yazi } from '@/theme';

type Alan = 'kategori' | 'altKategori' | 'renk' | 'ikinciRenk' | 'desen' | 'kumas' | 'mevsim' | 'kalip';

// Düzenlemede form, parçalar depodan yüklendikten sonra kurulur (doğrudan adresle açılınca da dolu gelsin).
export default function ParcaEkleEkrani() {
  const { id, n, kategori, tur, renk: onRenk, kumas, alinan } = useLocalSearchParams<{ alinan?: string; id?: string; n?: string; kategori?: string; tur?: string; renk?: string; kumas?: string }>();
  const { hazir } = useGardirop();
  if (id && !hazir) return <View style={st.ekran} />;
  // n: "Kaydet ve yenisini ekle" sonrası formu sıfırlamak için
  return <ParcaEkle key={id ?? `yeni-${n ?? ''}`} id={id} oncekiEklendi={!!n} alinan={alinan} on={kategori && tur ? { kategori, tur, renk: onRenk, kumas } : undefined} />;
}

function ParcaEkle({ id, oncekiEklendi, alinan, on }: { alinan?: string; id?: string; oncekiEklendi: boolean; on?: { kategori: string; tur: string; renk?: string; kumas?: string } }) {
  const { t, dil } = useDil();
  const { ekle, guncelle, parcalar } = useGardirop();
  const { alinacakAlindi } = useOrnekler();
  const mevcut = parcalar.find((p) => p.id === id);
  const { cinsiyet, tesettur } = useProfil();
  const { top, bottom } = useSafeAreaInsets();
  const onKategori = on && altKategoriBul(on.kategori, on.tur) ? on.kategori : undefined;
  const onDeger = onKategori && on ? (VARSAYILANLAR[on.tur] ?? {}) : {};

  const [foto, setFoto] = useState<string | null>(mevcut ? fotoAdresi(mevcut.foto) : null);
  const [ad, setAd] = useState(mevcut?.ad ?? '');
  const [kategori, setKategori] = useState<string | undefined>(mevcut?.kategori ?? onKategori);
  const [altKategori, setAltKategori] = useState<string | undefined>(mevcut?.altKategori ?? (onKategori ? on?.tur : undefined));
  const [anaRenk, setAnaRenk] = useState<string | undefined>(mevcut?.renk ?? on?.renk);
  const [ikinciRenk, setIkinciRenk] = useState<string | undefined>(mevcut?.ikinciRenk);
  const [desen, setDesen] = useState<string>(mevcut?.desen ?? 'duz');
  const [kumas, setKumas] = useState<string | undefined>(mevcut?.kumas ?? on?.kumas ?? onDeger.kumas);
  const [mevsimler, setMevsimler] = useState<string[]>(mevcut?.mevsimler ?? onDeger.mevsimler ?? []);
  const [resmiyet, setResmiyet] = useState<Puan>(mevcut?.resmiyet ?? onDeger.resmiyet ?? 3);
  const [sicaklik, setSicaklik] = useState<Puan>(mevcut?.sicaklik ?? onDeger.sicaklik ?? 3);
  const [kalip, setKalip] = useState<string | undefined>(mevcut?.kalip);
  const [marka, setMarka] = useState(mevcut?.marka ?? '');
  const [fiyat, setFiyat] = useState(mevcut?.fiyat ? String(mevcut.fiyat) : '');
  const [acik, setAcik] = useState<Alan | null>(mevcut || onKategori ? null : 'kategori');
  const [kaydediliyor, setKaydediliyor] = useState(false);
  // Arka plan silme: 'calisiyor' → 'hazir' (kesik var) ya da 'olmadi'
  const [kesik, setKesik] = useState<string | null>(null);
  const [kesikDurum, setKesikDurum] = useState<'yok' | 'calisiyor' | 'hazir' | 'olmadi'>('yok');
  const [kesikKullan, setKesikKullan] = useState(true);

  // Model büyük olduğundan ekran açılır açılmaz indirmeye başla.
  useEffect(() => arkaPlanHazirla(), []);

  const islemNo = useRef(0); // eski fotoğrafın geç gelen sonucu yenisini ezmesin
  // Kullanıcının elle değiştirdiği alanlar: otomatik tahmin ve tür varsayılanları bunlara dokunmaz
  const dokunulan = useRef(new Set<string>(onKategori ? ['kategori', ...(on?.renk ? ['renk'] : []), ...(on?.kumas ? ['kumas'] : [])] : []));
  const dokun = (alan: string) => dokunulan.current.add(alan);
  const [renkTahmini, setRenkTahmini] = useState(false);
  const [tahmin, setTahmin] = useState<'yok' | 'calisiyor' | 'hazir' | 'olmadi'>('yok');
  useEffect(() => {
    if (etiketlemeDestekleniyor && !mevcut) etiketlemeHazirla().catch(() => {});
  }, [mevcut]);

  function turSec(altId: string) {
    setAltKategori(altId);
    if (!mevcut) {
      const v = VARSAYILANLAR[altId] ?? {};
      const d = dokunulan.current;
      if (!d.has('resmiyet')) setResmiyet(v.resmiyet ?? 3);
      if (!d.has('sicaklik')) setSicaklik(v.sicaklik ?? 3);
      if (!d.has('mevsim')) setMevsimler(v.mevsimler ?? []);
      if (!d.has('kumas')) setKumas(v.kumas);
    }
    setAcik(anaRenk ? null : 'renk');
  }

  function fotoSec(uri: string | null) {
    const no = ++islemNo.current;
    setFoto(uri);
    setKesik(null);
    setKesikKullan(true);
    setTahmin('yok');
    if (!uri || !arkaPlanDestekleniyor) {
      setKesikDurum('yok');
      return;
    }
    setKesikDurum('calisiyor');
    arkaPlaniKaldir(uri)
      .then((sonuc) => {
        if (no !== islemNo.current) return;
        setKesik(sonuc);
        setKesikDurum(sonuc ? 'hazir' : 'olmadi');
        if (!mevcut) tahminEt(uri, sonuc, no);
      })
      .catch(() => {
        if (no !== islemNo.current) return;
        setKesikDurum('olmadi');
        if (!mevcut) tahminEt(uri, null, no);
      });
  }
  /** Fotoğraftan tür, renk ve desen tahmini; kullanıcının elle seçtiği alanlara dokunmaz. */
  function tahminEt(orijinal: string, kesikUri: string | null, no: number) {
    if (!etiketlemeDestekleniyor) {
      // Tanıma modeli yoksa (telefon uygulaması) yalnız piksellerden renk
      if (kesikUri)
        renkTahmin(kesikUri)
          .then((r) => {
            if (!r?.ana || no !== islemNo.current || dokunulan.current.has('renk')) return;
            setAnaRenk(r.ana);
            setIkinciRenk(r.ikinci);
            setRenkTahmini(true);
            setAcik((a) => (a === 'renk' ? null : a));
          })
          .catch(() => {});
      return;
    }
    setTahmin('calisiyor');
    (async () => {
      const paylar = kesikUri ? await renkPaylari(kesikUri).catch(() => null) : null;
      const e = await etiketTahmin({ kesik: kesikUri ?? undefined, orijinal, paylar }, (k, a) => profileUygun(k, a, cinsiyet, tesettur));
      if (no !== islemNo.current) return;
      const d = dokunulan.current;
      const ilk = e.turler[0];
      if (ilk && !d.has('kategori')) {
        setKategori(ilk.kategori);
        turSec(ilk.altKategori);
      }
      if (e.renk && !d.has('renk')) {
        setAnaRenk(e.renk);
        setIkinciRenk(e.ikinciRenk);
        setRenkTahmini(true);
      }
      if (e.desen && !d.has('desen')) setDesen(e.desen);
      setAcik(null);
      setTahmin(ilk ? 'hazir' : 'olmadi');
    })().catch(() => no === islemNo.current && setTahmin('olmadi'));
  }
  const gosterilen = kesik && kesikKullan ? kesik : foto;

  const kategoriler = useMemo(() => kategorileriSirala(cinsiyet, tesettur), [cinsiyet, tesettur]);
  const secKategori = kategoriler.find((k) => k.id === kategori);

  async function fotoAl(kaynak: 'kamera' | 'galeri') {
    const izin =
      kaynak === 'kamera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!izin.granted) {
      Alert.alert(t.ekle.izinYok);
      return;
    }
    const secenek: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.85 };
    const sonuc = kaynak === 'kamera' ? await ImagePicker.launchCameraAsync(secenek) : await ImagePicker.launchImageLibraryAsync(secenek);
    if (!sonuc.canceled && sonuc.assets[0]) fotoSec(sonuc.assets[0].uri);
  }

  async function kaydet(yenisi = false) {
    if (!foto || !kategori || !altKategori) return;
    setKaydediliyor(true);
    try {
      const otomatikAd = [secenekAdi(RENKLER, anaRenk, dil), altKategoriBul(kategori, altKategori)?.ad[dil]].filter(Boolean).join(' ');
      if (mevcut) {
        guncelle(mevcut.id, {
          ad: ad.trim() || otomatikAd,
          kategori,
          altKategori,
          renk: anaRenk,
          ikinciRenk,
          desen,
          kumas,
          mevsimler,
          resmiyet,
          sicaklik,
          kalip,
          marka: marka.trim() || undefined,
          fiyat: fiyatOku(fiyat),
        });
        geriDon();
        return;
      }
      const eklenen = await ekle({
        foto,
        fotoKesik: kesik && kesikKullan ? kesik : undefined,
        ad: ad.trim() || otomatikAd,
        kategori,
        altKategori,
        renk: anaRenk,
        ikinciRenk,
        desen,
        kumas,
        mevsimler,
        resmiyet,
        sicaklik,
        kalip,
        marka: marka.trim() || undefined,
        fiyat: fiyatOku(fiyat),
      });
      if (alinan) alinacakAlindi(alinan, eklenen.id); // "Alınacaklar"daki görseller artık bu parçayı gösterir
      if (yenisi) router.setParams({ n: String(Date.now()) }); // form sıfırlanır, ekran açık kalır
      else geriDon();
    } catch (e) {
      setKaydediliyor(false);
      Alert.alert(String(e));
    }
  }

  const ac = (a: Alan) => setAcik(acik === a ? null : a);
  const kaydedilemez = !kategori || !altKategori || kaydediliyor || kesikDurum === 'calisiyor';

  // ——— 1. adım: fotoğraf yok ———
  if (!foto) {
    return (
      <View style={st.ekran}>
        <View style={[st.sahne, { height: 380 + top }]}>
          <Spot merkez="#2E2925" kenar="#161412" cy="55%" />
          <View style={{ marginTop: top + 30, opacity: 0.9 }}>
            <Simge ad="aski" boyut={96} renk={renk.vurgu} kalinlik={0.8} />
          </View>
          <GeriButon ust={top} />
        </View>
        <View style={[st.alt, { paddingBottom: bottom + 24 }]}>
          <Text style={st.baslik}>{t.ekle.baslik}</Text>
          {oncekiEklendi ? (
            <View style={st.degerSatir}>
              <Simge ad="tik" boyut={14} renk={renk.vurgu} kalinlik={2} />
              <Etiket renk={renk.vurgu}>{t.ekle.eklendi}</Etiket>
            </View>
          ) : null}
          <Text style={st.aciklama}>{t.ekle.altBaslik}</Text>
          <View style={{ marginTop: 'auto', gap: 12 }}>
            <Buton yazi={t.ekle.kamera} onPress={() => fotoAl('kamera')} simge={<Simge ad="kamera" boyut={18} renk={renk.zemin} kalinlik={1.6} />} />
            <Buton yazi={t.ekle.galeri} tur="ikincil" onPress={() => fotoAl('galeri')} simge={<Simge ad="galeri" boyut={18} kalinlik={1.4} />} />
            {etiketlemeDestekleniyor && !mevcut ? (
              <>
                <Buton
                  yazi={t.toplu.giris}
                  tur="ikincil"
                  onPress={() => router.replace('/toplu-ekle')}
                  simge={<Simge ad="yildiz" boyut={16} renk={renk.vurgu} kalinlik={1.4} />}
                />
                <Text style={[st.aciklama, { textAlign: 'center', fontSize: 12 }]}>{t.toplu.girisNot}</Text>
              </>
            ) : null}
          </View>
        </View>
      </View>
    );
  }

  // ——— 2. adım: etiketleri onayla / düzelt ———
  const renkSatiri = (id?: string) => {
    const r = RENKLER.find((x) => x.id === id);
    return r ? (
      <View style={st.degerSatir}>
        <View style={[st.renkNokta, { backgroundColor: r.hex }]} />
        <Text style={st.deger}>{r.ad[dil]}</Text>
      </View>
    ) : null;
  };

  return (
    <KeyboardAvoidingView style={st.ekran} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={[st.sahne, { height: 380 + top }]}>
          <Spot merkez="#2E2925" kenar="#161412" cy="52%" />
          <Image source={{ uri: gosterilen ?? undefined }} style={[st.foto, { marginTop: top + 30 }]} contentFit="contain" transition={250} />
          <GeriButon ust={top} />
          {mevcut || (kesikDurum === 'hazir' && !kesikKullan) ? null : (
          <View style={[st.rozet, { top: top + 14 }]}>
            {kesikDurum === 'calisiyor' ? <ActivityIndicator size="small" color={renk.vurgu} /> : null}
            {kesikDurum === 'hazir' && kesikKullan ? <Simge ad="tik" boyut={12} renk={renk.vurgu} kalinlik={2} /> : null}
            <Etiket renk={kesikDurum === 'yok' || kesikDurum === 'olmadi' ? renk.ikincil : renk.vurgu} boyut={9}>
              {kesikDurum === 'calisiyor'
                ? t.ekle.arkaPlanCalisiyor
                : kesikDurum === 'hazir'
                  ? t.ekle.arkaPlanTamam
                  : kesikDurum === 'olmadi'
                    ? t.ekle.arkaPlanOlmadi
                    : t.ekle.arkaPlanSonra}
            </Etiket>
          </View>
          )}
          {kesikDurum === 'hazir' ? (
            <Pressable accessibilityRole="button" onPress={() => setKesikKullan(!kesikKullan)} style={st.kesikDegistir} hitSlop={8}>
              <Etiket renk={renk.vurgu} boyut={10}>{kesikKullan ? t.ekle.orijinaliGoster : t.ekle.kesigiGoster}</Etiket>
            </Pressable>
          ) : null}
          {mevcut ? (
            <View style={[st.rozet, { top: top + 14 }]}>
              <Etiket renk={renk.vurgu} boyut={9}>{t.duzenle.baslik}</Etiket>
            </View>
          ) : (
            <Pressable accessibilityRole="button" onPress={() => fotoSec(null)} style={st.fotoDegistir} hitSlop={8}>
              <Etiket renk={renk.vurgu} boyut={10}>{t.ekle.fotoDegistir}</Etiket>
            </Pressable>
          )}
        </View>

        <View style={st.form}>
          <View style={{ gap: 6 }}>
            {mevcut ? null : (
              <View style={st.degerSatir}>
                <Simge ad="yildiz" boyut={13} renk={renk.vurgu} kalinlik={1.6} />
                {tahmin === 'calisiyor' ? <ActivityIndicator size="small" color={renk.vurgu} /> : null}
                <Etiket renk={renk.vurgu}>
                  {tahmin === 'calisiyor' ? t.ekle.tahminCalisiyor : tahmin === 'hazir' ? t.ekle.tahminHazir : tahmin === 'olmadi' ? t.ekle.tahminOlmadi : etiketlemeDestekleniyor ? t.ekle.tahminBekliyor : t.ekle.yzSonra}
                </Etiket>
              </View>
            )}
            <TextInput
              value={ad}
              onChangeText={setAd}
              placeholder={t.ekle.adYer}
              placeholderTextColor={renk.bosNokta}
              style={st.adGirdi}
              multiline
              accessibilityLabel={t.ekle.adYer}
            />
            <Text style={st.not}>{mevcut ? t.duzenle.not : etiketlemeDestekleniyor ? t.ekle.tahminNot : t.ekle.yzNot}</Text>
          </View>

          <View style={st.liste}>
            <Satir baslik={t.alan.kategori} acik={acik === 'kategori'} onPress={() => ac('kategori')} deger={secKategori && <Text style={st.deger}>{secKategori.ad[dil]}</Text>}>
              {kategoriler.map((k) => (
                <Cip
                  key={k.id}
                  yazi={k.ad[dil]}
                  secili={k.id === kategori}
                  onPress={() => {
                    if (k.id !== kategori) setAltKategori(undefined);
                    dokun('kategori');
                    setKategori(k.id);
                    setAcik('altKategori');
                  }}
                />
              ))}
            </Satir>

            {secKategori ? (
              <Satir
                baslik={t.alan.altKategori}
                acik={acik === 'altKategori'}
                onPress={() => ac('altKategori')}
                deger={altKategori && <Text style={st.deger}>{altKategoriBul(secKategori.id, altKategori)?.ad[dil]}</Text>}
              >
                {secKategori.alt.map((a) => (
                  <Cip key={a.id} yazi={a.ad[dil]} secili={a.id === altKategori} onPress={() => turSec(a.id)} />
                ))}
              </Satir>
            ) : null}

            <Satir
              baslik={renkTahmini ? `${t.alan.renk} · ${t.ekle.tahmin}` : t.alan.renk}
              acik={acik === 'renk'}
              onPress={() => ac('renk')}
              deger={renkSatiri(anaRenk)}
            >
              {RENKLER.map((r) => (
                <Cip key={r.id} yazi={r.ad[dil]} renkNoktasi={r.hex} secili={r.id === anaRenk} onPress={() => { dokun('renk'); setRenkTahmini(false); setAnaRenk(r.id); setAcik(null); }} />
              ))}
            </Satir>

            <Satir baslik={t.alan.ikinciRenk} acik={acik === 'ikinciRenk'} onPress={() => ac('ikinciRenk')} deger={renkSatiri(ikinciRenk)}>
              <Cip yazi={t.alan.yok} secili={!ikinciRenk} onPress={() => { setIkinciRenk(undefined); setAcik(null); }} />
              {RENKLER.filter((r) => r.id !== anaRenk).map((r) => (
                <Cip key={r.id} yazi={r.ad[dil]} renkNoktasi={r.hex} secili={r.id === ikinciRenk} onPress={() => { setIkinciRenk(r.id); setAcik(null); }} />
              ))}
            </Satir>

            <Satir
              baslik={t.alan.kumas + ' · ' + t.alan.desen}
              acik={acik === 'kumas'}
              onPress={() => ac('kumas')}
              deger={<Text style={st.deger}>{[secenekAdi(KUMASLAR, kumas, dil), secenekAdi(DESENLER, desen, dil)].filter(Boolean).join(' · ')}</Text>}
            >
              {KUMASLAR.map((k) => (
                <Cip key={k.id} yazi={k.ad[dil]} secili={k.id === kumas} onPress={() => { dokun('kumas'); setKumas(k.id); }} />
              ))}
              <View style={st.ayirac} />
              {DESENLER.map((d) => (
                <Cip key={d.id} yazi={d.ad[dil]} secili={d.id === desen} onPress={() => { dokun('desen'); setDesen(d.id); }} />
              ))}
            </Satir>

            <Satir baslik={t.alan.mevsim} acik={acik === 'mevsim'} onPress={() => ac('mevsim')} deger={<Text style={st.deger}>{mevsimMetni(mevsimler, dil, t)}</Text>}>
              {MEVSIMLER.map((m) => (
                <Cip
                  key={m.id}
                  yazi={m.ad[dil]}
                  secili={mevsimler.includes(m.id)}
                  onPress={() => { dokun('mevsim'); setMevsimler((o) => (o.includes(m.id) ? o.filter((x) => x !== m.id) : [...o, m.id])); }}
                />
              ))}
            </Satir>

            <View style={st.satir}>
              <Etiket>{t.alan.resmiyet}</Etiket>
              <View style={st.degerSatir}>
                <Text style={st.puanAd}>{t.alan.resmiyetAd[resmiyet - 1]}</Text>
                <PuanNoktalari deger={resmiyet} onChange={(x) => { dokun('resmiyet'); setResmiyet(x); }} etiket={`${t.alan.resmiyet}: ${t.alan.puan(resmiyet)}`} />
              </View>
            </View>

            <View style={st.satir}>
              <Etiket>{t.alan.sicaklik}</Etiket>
              <View style={st.degerSatir}>
                <Text style={st.puanAd}>{t.alan.sicaklikAd[sicaklik - 1]}</Text>
                <PuanNoktalari deger={sicaklik} onChange={(x) => { dokun('sicaklik'); setSicaklik(x); }} etiket={`${t.alan.sicaklik}: ${t.alan.puan(sicaklik)}`} />
              </View>
            </View>

            <Satir baslik={t.alan.kalip} acik={acik === 'kalip'} onPress={() => ac('kalip')} deger={kalip && <Text style={st.deger}>{secenekAdi(KALIPLAR, kalip, dil)}</Text>}>
              {KALIPLAR.map((k) => (
                <Cip key={k.id} yazi={k.ad[dil]} secili={k.id === kalip} onPress={() => { setKalip(k.id); setAcik(null); }} />
              ))}
            </Satir>

            <View style={st.satir}>
              <Etiket>{t.alan.marka}</Etiket>
              <TextInput
                value={marka}
                onChangeText={setMarka}
                placeholder="—"
                placeholderTextColor={renk.bosNokta}
                style={[st.deger, st.markaGirdi]}
                accessibilityLabel={t.alan.marka}
              />
            </View>

            <View style={st.satir}>
              <Etiket>{t.alan.fiyat}</Etiket>
              <TextInput
                value={fiyat}
                onChangeText={setFiyat}
                placeholder="₺ —"
                placeholderTextColor={renk.bosNokta}
                keyboardType="numeric"
                style={[st.deger, st.markaGirdi]}
                accessibilityLabel={t.alan.fiyat}
              />
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={[st.butonlar, { paddingBottom: bottom + 16 }]}>
        {mevcut ? (
          <Buton yazi={t.ekle.vazgec} tur="ikincil" onPress={() => geriDon()} style={{ flex: 1 }} />
        ) : (
          <Buton yazi={t.ekle.yenisi} tur="ikincil" onPress={() => kaydet(true)} devreDisi={kaydedilemez} style={{ flex: 1 }} />
        )}
        <Buton yazi={mevcut ? t.duzenle.kaydet : t.ekle.kaydet} onPress={() => kaydet()} devreDisi={kaydedilemez} style={{ flex: 1.2 }} />
      </View>
    </KeyboardAvoidingView>
  );
}

function GeriButon({ ust }: { ust: number }) {
  const { dil } = useDil();
  return (
    <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()} style={[st.geri, { top: ust + 4 }]}>
      <Simge ad="geri" boyut={18} kalinlik={1.5} />
    </YuvarlakButon>
  );
}

// Taslaktaki ince çizgili tanım satırı; dokununca seçenekler açılır.
function Satir({ baslik, deger, acik, onPress, children }: { baslik: string; deger?: ReactNode; acik: boolean; onPress: () => void; children: ReactNode }) {
  const { t } = useDil();
  return (
    <View style={st.satirKap}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: acik }} accessibilityLabel={baslik} onPress={onPress} style={st.satir}>
        <Etiket renk={acik ? renk.vurgu : undefined}>{baslik}</Etiket>
        {deger || <Text style={[st.deger, { color: renk.vurgu }]}>{t.alan.secilmedi}</Text>}
      </Pressable>
      {acik ? <View style={st.cipler}>{children}</View> : null}
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  sahne: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  foto: { width: '72%', height: 280, ...urunGolgesi(22, 26, 0.6) },
  geri: { position: 'absolute', left: 20, borderColor: renk.cizgiAcik, backgroundColor: ustuZemin },
  rozet: { position: 'absolute', right: 20, height: 44, flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '70%' },
  kesikDegistir: { position: 'absolute', left: 20, bottom: 16, paddingVertical: 8 },
  fotoDegistir: { position: 'absolute', right: 20, bottom: 16, paddingVertical: 8 },
  alt: { flex: 1, padding: 24, gap: 10 },
  baslik: { fontFamily: yazi.serif, fontSize: 38, lineHeight: 42, color: renk.metin },
  aciklama: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 21, color: renk.ikincil },
  form: { paddingHorizontal: 24, paddingTop: 24, gap: 18 },
  adGirdi: { fontFamily: yazi.serif, fontSize: 34, lineHeight: 38, color: renk.metin, padding: 0, minHeight: 40 },
  not: { fontFamily: yazi.govde, fontSize: 12, lineHeight: 18, color: renk.soluk },
  liste: { borderTopWidth: 1, borderTopColor: renk.cizgi },
  satirKap: { borderBottomWidth: 1, borderBottomColor: renk.cizgi },
  satir: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  degerSatir: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  deger: { fontFamily: yazi.govde, fontSize: 14, color: renk.metin, flexShrink: 1, textAlign: 'right' },
  puanAd: { fontFamily: yazi.govde, fontSize: 13, color: renk.ikincil },
  renkNokta: { width: 12, height: 12, borderRadius: 6, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.3)' },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 14 },
  ayirac: { width: '100%', height: 1, backgroundColor: renk.cizgi, marginVertical: 4 },
  markaGirdi: { minWidth: 120, paddingVertical: 10 },
  butonlar: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 24,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: renk.cizgi,
    backgroundColor: renk.zemin,
  },
});
