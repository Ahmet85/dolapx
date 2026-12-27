// Parça detayı: vitrin fotoğrafı, etiketler, bugün giydim, temizlemede, sil. Sağa/sola kaydırınca geldiğin listedeki komşu parça.
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GorunumEtiketi } from '@/components/GorunumEtiketi';
import { Buton, Etiket, PuanNoktalari, Spot, YuvarlakButon } from '@/components/Ortak';
import { GecisScroll, KaydirmaliGecis } from '@/components/KaydirmaliGecis';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { arkaPlanDestekleniyor, arkaPlaniKaldir } from '@/lib/arkaPlan';
import { utuDestekleniyor } from '@/lib/utu';
import { bedenDestekleniyor } from '@/lib/beden';
import { yuvasi } from '@/lib/giydir';
import { fotoAdresi } from '@/lib/fotoDepo';
import { geriDon, komsular, siraAl, sonGoruleniAl } from '@/lib/gezinti';
import { onYukle } from '@/lib/onYukle';
import { DESENLER, KALIPLAR, KUMASLAR, RENKLER, secenekAdi } from '@/lib/etiketler';
import { ayniGun, useGardirop } from '@/lib/gardirop';
import { altKategoriBul, kategoriBul } from '@/lib/kategoriler';
import { mevsimMetni, para } from '@/lib/ozet';
import { parfumBilgisi } from '@/lib/parfum';
import { kose, renk, urunGolgesi, ustuZemin, yazi } from '@/theme';

export default function ParcaDetay() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, dil } = useDil();
  const { parcalar, guncelle, sil, bugunGiydim, arkaPlaniUygula, orijinaleDon, yanFotoKoy, yanFotoKaldir, hazir } = useGardirop();
  const [isleniyor, setIsleniyor] = useState(false);
  const [yanIsleniyor, setYanIsleniyor] = useState<string | null>(null); // ikinci fotoğrafı hazırlanan parça
  const [diger, setDiger] = useState(false); // az kullanılan düğmeler açık mı
  const [yanId, setYanId] = useState<string | null>(null); // ikinci görünümü açık olan parça
  const { top, bottom } = useSafeAreaInsets();
  const p = parcalar.find((x) => x.id === id);

  // Tam ekranda başka parçaya kaydırılıp kapatıldıysa burası da o parçaya geçer
  useFocusEffect(
    useCallback(() => {
      const son = sonGoruleniAl('parca');
      if (son && son !== id) router.setParams({ id: son });
    }, [id]),
  );
  // Kaydırınca gelecek parçaların fotoğrafları önceden yüklensin
  useEffect(() => {
    const s = siraAl('parca', id, parcalar.map((x) => x.id));
    onYukle(komsular(s, id).map((k) => fotoAdresi(parcalar.find((x) => x.id === k)?.foto)));
  }, [id, parcalar]);

  if (!p && !hazir) return <View style={st.ekran} />; // depo yüklenirken "bulunamadı" yanıp sönmesin
  if (!p) {
    return (
      <View style={[st.ekran, { paddingTop: top + 60, alignItems: 'center' }]}>
        <Text style={st.bilgi}>{t.detay.bulunamadi}</Text>
      </View>
    );
  }

  const parca = p;
  const yanda = !!parca.fotoYan && yanId === parca.id;
  const giyildi = ayniGun(parca.sonGiyilme);
  const temizlemede = parca.durum === 'temizlemede';
  const parfumMu = parca.kategori === 'parfum'; // giyilmez: giyilme, temizleme, ütü ve "bu parçayla" yok

  const buyut = () => router.push({ pathname: '/parca-gorsel', params: { id: parca.id, ...(yanda ? { yan: '1' } : {}) } });

  function uyar(metin: string) {
    if (Platform.OS === 'web') window.alert(metin);
    else Alert.alert(metin);
  }

  async function arkaPlaniSil() {
    setIsleniyor(true);
    try {
      const kesik = await arkaPlaniKaldir(fotoAdresi(parca.foto));
      if (kesik) await arkaPlaniUygula(parca.id, kesik);
      else uyar(t.detay.arkaPlanOlmadi);
    } catch {
      uyar(t.detay.arkaPlanOlmadi);
    } finally {
      setIsleniyor(false);
    }
  }

  async function yanFotoSec() {
    const izin = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!izin.granted) return uyar(t.ekle.izinYok);
    const sonuc = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
    const uri = sonuc.canceled ? undefined : sonuc.assets[0]?.uri;
    if (!uri) return;
    setYanIsleniyor(parca.id);
    try {
      // Arka plan silinemezse fotoğraf olduğu gibi eklenir
      const kesik = arkaPlanDestekleniyor ? await arkaPlaniKaldir(uri).catch(() => null) : null;
      await yanFotoKoy(parca.id, kesik ?? uri, !!kesik);
      setYanId(parca.id);
    } catch {
      uyar(t.detay.yanFotoOlmadi);
    } finally {
      setYanIsleniyor(null);
    }
  }

  function yanFotoSil() {
    const yap = () => {
      yanFotoKaldir(parca.id);
      setYanId(null);
    };
    if (Platform.OS === 'web') {
      if (window.confirm(t.detay.yanFotoSilSoru)) yap();
      return;
    }
    Alert.alert(t.detay.yanFotoKaldir, t.detay.yanFotoSilSoru, [
      { text: t.detay.vazgec, style: 'cancel' },
      { text: t.detay.yanFotoKaldir, style: 'destructive', onPress: yap },
    ]);
  }

  function silSor() {
    const yap = () => {
      sil(parca.id);
      geriDon();
    };
    if (Platform.OS === 'web') {
      if (window.confirm(t.detay.silSoru)) yap();
      return;
    }
    Alert.alert(t.detay.sil, t.detay.silSoru, [
      { text: t.detay.vazgec, style: 'cancel' },
      { text: t.detay.silEvet, style: 'destructive', onPress: yap },
    ]);
  }

  const renkler = [parca.renk, parca.ikinciRenk].map((r) => RENKLER.find((x) => x.id === r)).filter((x) => !!x);
  const satirlar: [string, React.ReactNode][] = [
    [t.alan.kategori, `${kategoriBul(parca.kategori)?.ad[dil] ?? ''} · ${altKategoriBul(parca.kategori, parca.altKategori)?.ad[dil] ?? ''}`],
    [
      t.alan.renk,
      renkler.length ? (
        <View style={st.degerSatir}>
          {renkler.map((r) => (
            <View key={r.id} style={st.degerSatir}>
              <View style={[st.renkNokta, { backgroundColor: r.hex }]} />
              <Text style={st.deger}>{r.ad[dil]}</Text>
            </View>
          ))}
        </View>
      ) : '—',
    ],
    [t.alan.kumas + ' · ' + t.alan.desen, [secenekAdi(KUMASLAR, parca.kumas, dil), secenekAdi(DESENLER, parca.desen, dil)].filter(Boolean).join(' · ') || '—'],
    [t.alan.mevsim, mevsimMetni(parca.mevsimler, dil, t)],
    [t.alan.resmiyet, <PuanNoktalari key="r" deger={parca.resmiyet} etiket={t.alan.puan(parca.resmiyet)} />],
    [t.alan.sicaklik, <PuanNoktalari key="s" deger={parca.sicaklik} etiket={t.alan.puan(parca.sicaklik)} />],
  ];
  if (parfumMu) {
    // Şişede kumaş, mevsim ve kalınlık anlamsız: yerine koku bilgisi
    satirlar.splice(2);
    satirlar.shift(); // kategori zaten başlığın üstünde yazıyor
    const koku = parfumBilgisi(parca);
    if (koku) {
      satirlar.push([t.stil.koku, koku.aile[dil]]);
      if (koku.ust) satirlar.push([t.stil.ustNota, koku.ust[dil]]);
      if (koku.orta) satirlar.push([t.stil.ortaNota, koku.orta[dil]]);
      if (koku.alt) satirlar.push([t.stil.altNota, koku.alt[dil]]);
      if (koku.kaynak) satirlar.push([t.stil.kokuKaynak, koku.kaynak]);
    } else satirlar.push([t.stil.koku, t.stil.kokuYok]);
  }
  if (parca.kalip) satirlar.push([t.alan.kalip, secenekAdi(KALIPLAR, parca.kalip, dil)]);
  if (parca.marka) satirlar.push([t.alan.marka, parca.marka]);
  if (parca.fiyat) {
    satirlar.push([t.alan.fiyat, para(parca.fiyat, dil)]);
    satirlar.push([t.alan.giyimBasi, para(parca.fiyat / Math.max(1, parca.giyilmeSayisi), dil)]);
  }

  const sira = siraAl('parca', parca.id, parcalar.map((x) => x.id));
  const temizlikDugmesi = parfumMu ? null : (
    <Buton
      yazi={temizlemede ? t.detay.temizlemedenAl : t.detay.temizlemede}
      tur="ikincil"
      onPress={() => guncelle(parca.id, { durum: temizlemede ? 'dolapta' : 'temizlemede' })}
      simge={<Simge ad="damla" boyut={16} kalinlik={1.4} />}
    />
  );

  return (
    <View style={st.ekran}>
      <KaydirmaliGecis liste={sira} id={parca.id} onGit={(yeni) => router.setParams({ id: yeni })} onKapat={geriDon} sayacUst={top + 12}>
      <GecisScroll key={parca.id} contentContainerStyle={{ paddingBottom: bottom + 32 }}>
        <View style={[st.sahne, { height: 400 + top }]}>
          <Spot merkez="#2E2925" kenar="#161412" cy="52%" />
          <Pressable
            accessibilityRole="imagebutton"
            accessibilityLabel={parca.fotoYan ? t.ornek.dokunIpucu : t.ornek.buyut}
            onPress={parca.fotoYan ? () => setYanId(yanda ? null : parca.id) : buyut}
            style={[st.foto, { marginTop: top + 30 }]}
          >
            <Image source={{ uri: fotoAdresi(yanda ? parca.fotoYan : parca.foto) }} style={StyleSheet.absoluteFill} contentFit="contain" transition={180} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={t.ornek.buyut} hitSlop={8} onPress={buyut} style={st.buyutec}>
            <Simge ad="ara" boyut={15} renk={renk.ikincil} kalinlik={1.6} />
          </Pressable>
          {parca.fotoYan ? (
            <GorunumEtiketi ikinci={yanda} style={st.gorunum} />
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel={t.detay.yanFotoEkle} disabled={!!yanIsleniyor} hitSlop={8} onPress={yanFotoSec} style={st.yanEkle}>
              {yanIsleniyor === parca.id ? <ActivityIndicator size="small" color={renk.vurgu} /> : <Simge ad="arti" boyut={13} renk={renk.ikincil} kalinlik={1.6} />}
              <Text style={st.yanEkleYazi}>{yanIsleniyor === parca.id ? t.detay.yanFotoHazirlaniyor : t.detay.yanFotoEkle}</Text>
            </Pressable>
          )}
          <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()} style={[st.yuvarlak, st.sol, { top: top + 4 }]}>
            <Simge ad="geri" boyut={18} kalinlik={1.5} />
          </YuvarlakButon>
          <YuvarlakButon etiket={t.detay.sil} onPress={silSor} style={[st.yuvarlak, st.sag, { top: top + 4 }]}>
            <Simge ad="cop" boyut={18} kalinlik={1.4} />
          </YuvarlakButon>
        </View>

        <View style={st.icerik}>
          <View style={{ gap: 6 }}>
            <View style={st.adUst}>
              <Etiket renk={renk.vurgu}>{parfumMu ? t.detay.kullanim(parca.giyilmeSayisi) : t.detay.giyilme(parca.giyilmeSayisi)}</Etiket>
              <Pressable accessibilityRole="button" accessibilityLabel={t.detay.duzenle} hitSlop={6} onPress={() => router.push({ pathname: '/parca-ekle', params: { id: parca.id } })} style={st.duzenle}>
                <Simge ad="kalem" boyut={14} renk={renk.vurgu} kalinlik={1.4} />
                <Etiket renk={renk.vurgu}>{t.detay.duzenle}</Etiket>
              </Pressable>
            </View>
            <Text style={st.ad}>{parca.ad}</Text>
            {temizlemede ? <Etiket>{t.detay.temizlemede}</Etiket> : null}
          </View>

          <View style={st.liste}>
            {satirlar.map(([b, d]) => (
              <View key={b} style={st.satir}>
                <Etiket>{b}</Etiket>
                {typeof d === 'string' ? <Text style={st.deger}>{d}</Text> : d}
              </View>
            ))}
          </View>

          <View style={{ gap: 12 }}>
            <Buton
              yazi={parfumMu ? (giyildi ? t.detay.kullandimTamam : t.detay.kullandim) : giyildi ? t.detay.giydimTamam : t.detay.giydim}
              onPress={() => bugunGiydim(parca.id)}
              devreDisi={giyildi}
              simge={<Simge ad="tik" boyut={16} renk={renk.zemin} kalinlik={2} />}
            />
            {!parfumMu ? (
              <Buton
                yazi={t.detay.bunlaKombin}
                tur="ikincil"
                onPress={() => router.navigate({ pathname: '/stil', params: { parca: parca.id } })}
                simge={<Simge ad="stil" boyut={16} renk={renk.vurgu} kalinlik={1.4} />}
              />
            ) : null}
            {bedenDestekleniyor && yuvasi(parca) ? (
              <Buton
                yazi={t.uzerimde.ac}
                tur="ikincil"
                onPress={() => router.push({ pathname: '/uzerimde', params: { parcalar: parca.id } })}
                simge={<Simge ad="kisi" boyut={16} kalinlik={1.4} />}
              />
            ) : null}
            {/* Temizlemedeyken geri alma düğmesi hep görünür */}
            {temizlemede ? temizlikDugmesi : null}
            <Buton
              yazi={diger ? t.detay.digerKapat : t.detay.diger}
              tur="ikincil"
              onPress={() => setDiger(!diger)}
              simge={<Simge ad={diger ? 'kapat' : 'arti'} boyut={16} kalinlik={1.4} />}
            />
            {diger ? (
              <>
                {!temizlemede ? temizlikDugmesi : null}
                {utuDestekleniyor && !parfumMu ? (
                  <Buton
                    yazi={parca.fotoUtusuz ? t.utu.duzenle : t.utu.ac}
                    tur="ikincil"
                    onPress={() => router.push({ pathname: '/utu/[id]', params: { id: parca.id } })}
                    simge={<Simge ad="utu" boyut={16} renk={renk.vurgu} kalinlik={1.4} />}
                  />
                ) : null}
                {parca.fotoOrijinal ? (
                  <Buton yazi={t.detay.orijinaleDon} tur="ikincil" onPress={() => orijinaleDon(parca.id)} simge={<Simge ad="galeri" boyut={16} kalinlik={1.4} />} />
                ) : arkaPlanDestekleniyor && !parca.fotoUtusuz ? (
                  <Buton
                    yazi={isleniyor ? t.detay.arkaPlanKaldiriliyor : t.detay.arkaPlanKaldir}
                    tur="ikincil"
                    onPress={arkaPlaniSil}
                    devreDisi={isleniyor}
                    simge={isleniyor ? <ActivityIndicator size="small" color={renk.vurgu} /> : <Simge ad="yildiz" boyut={16} renk={renk.vurgu} kalinlik={1.4} />}
                  />
                ) : null}
                {parca.fotoYan ? (
                  <>
                    <Buton
                      yazi={yanIsleniyor === parca.id ? t.detay.yanFotoHazirlaniyor : t.detay.yanFotoDegistir}
                      tur="ikincil"
                      onPress={yanFotoSec}
                      devreDisi={!!yanIsleniyor}
                      simge={yanIsleniyor === parca.id ? <ActivityIndicator size="small" color={renk.vurgu} /> : <Simge ad="galeri" boyut={16} kalinlik={1.4} />}
                    />
                    <Buton yazi={t.detay.yanFotoKaldir} tur="ikincil" onPress={yanFotoSil} devreDisi={!!yanIsleniyor} simge={<Simge ad="cop" boyut={16} kalinlik={1.4} />} />
                  </>
                ) : null}
                <Buton
                  yazi={t.ilan.sat}
                  tur="ikincil"
                  onPress={() => router.push({ pathname: '/ilan/[id]', params: { id: parca.id } })}
                  simge={<Simge ad="etiket" boyut={16} kalinlik={1.4} />}
                />
              </>
            ) : null}
          </View>
        </View>
      </GecisScroll>
      </KaydirmaliGecis>
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  sahne: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  foto: { width: '74%', height: 300, ...urunGolgesi(22, 26, 0.6) },
  yuvarlak: { position: 'absolute', borderColor: renk.cizgiAcik, backgroundColor: ustuZemin },
  buyutec: { position: 'absolute', right: 20, bottom: 16, width: 32, height: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: ustuZemin, borderWidth: 1, borderColor: renk.cizgiAcik, borderRadius: 16 },
  gorunum: { position: 'absolute', left: 20, bottom: 18 },
  yanEkle: { position: 'absolute', left: 20, bottom: 16, minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, backgroundColor: ustuZemin, borderWidth: 1, borderColor: renk.cizgiAcik, borderRadius: 16 },
  yanEkleYazi: { fontFamily: yazi.govde, fontSize: 12, color: renk.ikincil },
  sol: { left: 20 },
  sag: { right: 20 },
  icerik: { paddingHorizontal: 24, paddingTop: 24, gap: 24 },
  adUst: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  duzenle: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingHorizontal: 14, borderWidth: 1, borderColor: renk.cizgiAcik, borderRadius: kose.buton },
  ad: { fontFamily: yazi.serif, fontSize: 38, lineHeight: 42, color: renk.metin },
  liste: { borderTopWidth: 1, borderTopColor: renk.cizgi },
  satir: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, borderBottomWidth: 1, borderBottomColor: renk.cizgi },
  degerSatir: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  deger: { fontFamily: yazi.govde, fontSize: 14, color: renk.metin, flexShrink: 1, textAlign: 'right' },
  renkNokta: { width: 12, height: 12, borderRadius: 6, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.3)' },
  bilgi: { fontFamily: yazi.govde, fontSize: 14, color: renk.ikincil },
});
