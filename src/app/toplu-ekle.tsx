// Toplu ekle: galeriden çok fotoğraf → her biri için arka plan silme, renk ve tür/desen tahmini → göz at, hepsini ekle.
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Buton, Cip, Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil, type Dil } from '@/i18n';
import { arkaPlanHazirla, arkaPlaniKaldir } from '@/lib/arkaPlan';
import { AYNI_ESIK, izCikar, izFarki, type Iz } from '@/lib/benzerlik';
import { DESENLER, RENKLER, secenekAdi } from '@/lib/etiketler';
import { etiketlemeHazirla, etiketTahmin, type TurAdayi } from '@/lib/etiketle';
import { fotoAdresi } from '@/lib/fotoDepo';
import { useGardirop, type Parca, type Puan } from '@/lib/gardirop';
import { geriDon } from '@/lib/gezinti';
import { altKategoriBul, profileUygun } from '@/lib/kategoriler';
import { mevsimMetni } from '@/lib/ozet';
import { useProfil } from '@/lib/profil';
import { renkPaylari } from '@/lib/renkBul';
import { VARSAYILANLAR } from '@/lib/varsayilanlar';
import { kose, renk, urunGolgesi, yazi } from '@/theme';

interface Taslak {
  anahtar: string;
  foto: string;
  kesik?: string;
  durum: 'sirada' | 'inceleniyor' | 'hazir' | 'olmadi' | 'kopya';
  iz?: Iz | null;
  /** Aynı fotoğraf: dolaptaki parçanın adı ya da listede daha önce seçilen (liste: true). */
  kopya?: { ad?: string; liste?: boolean };
  yineDeEkle?: boolean;
  adaylar: TurAdayi[];
  kategori?: string;
  altKategori?: string;
  renk?: string;
  ikinciRenk?: string;
  desen: string;
  kumas?: string;
  mevsimler: string[];
  resmiyet: Puan;
  sicaklik: Puan;
  ad?: string; // kullanıcı yazdıysa; yoksa otomatik ad
}

/** Türe göre varsayılanları uygular (resmiyet, sıcaklık, mevsim, kumaş). */
function turUygula(t: Taslak, kategori: string, altKategori: string): Taslak {
  const v = VARSAYILANLAR[altKategori] ?? {};
  return {
    ...t,
    kategori,
    altKategori,
    resmiyet: v.resmiyet ?? 3,
    sicaklik: v.sicaklik ?? 3,
    mevsimler: v.mevsimler ?? [],
    kumas: v.kumas,
  };
}

function otomatikAd(t: Taslak, dil: Dil): string {
  const tur = t.kategori && t.altKategori ? altKategoriBul(t.kategori, t.altKategori)?.ad[dil] : undefined;
  // "Grafik / Desenli" adda uzun durur; ilk sözcüğü yeter
  const desen = t.desen !== 'duz' ? (t.desen === 'desenli' ? (dil === 'tr' ? 'Desenli' : 'Patterned') : secenekAdi(DESENLER, t.desen, dil)) : undefined;
  return [desen, secenekAdi(RENKLER, t.renk, dil), tur].filter(Boolean).join(' ');
}

const zamanDamgasi = () => Date.now();

export default function TopluEkle() {
  const { t, dil } = useDil();
  const { ekle, parcalar } = useGardirop();
  const { cinsiyet, tesettur } = useProfil();
  const { top, bottom } = useSafeAreaInsets();
  const [taslaklar, setTaslaklar] = useState<Taslak[]>([]);
  const [model, setModel] = useState<{ oran: number | null; hazir: boolean; hata: boolean }>({ oran: null, hazir: false, hata: false });
  const [ekleniyor, setEkleniyor] = useState(false);
  const calisiyor = useRef(false);

  useEffect(() => {
    arkaPlanHazirla();
    etiketlemeHazirla((oran) => setModel((m) => ({ ...m, oran })))
      .then(() => setModel((m) => ({ ...m, hazir: true })))
      .catch(() => setModel((m) => ({ ...m, hata: true })));
  }, []);

  const degistir = useCallback((anahtar: string, f: (x: Taslak) => Taslak) => setTaslaklar((l) => l.map((x) => (x.anahtar === anahtar ? f(x) : x))), []);

  // Profilde gösterilmeyen türler (diğer cinsiyete özel, tesettür kapalıyken tesettür) tahmin edilmez
  const uygunMu = useCallback((k: string, a: string) => profileUygun(k, a, cinsiyet, tesettur), [cinsiyet, tesettur]);

  // Listenin güncel hali (sıra işleyici beklerken eski listeyi görmesin)
  const liste = useRef<Taslak[]>([]);
  useEffect(() => {
    liste.current = taslaklar;
  }, [taslaklar]);
  const dolap = useRef<Parca[]>(parcalar);
  useEffect(() => {
    dolap.current = parcalar;
  }, [parcalar]);

  /** Bu iz dolaptaki bir parçanın ya da listede önce seçilen bir fotoğrafın aynısı mı? */
  async function kopyaBul(iz: Iz, anahtar: string): Promise<Taslak['kopya']> {
    for (const x of liste.current) {
      if (x.anahtar === anahtar) break; // yalnız kendinden öncekiler
      if (x.iz && izFarki(iz, x.iz) < AYNI_ESIK) return { liste: true };
    }
    for (const p of dolap.current) {
      for (const ref of [p.fotoOrijinal, p.foto, p.fotoUtusuz, p.fotoYan]) {
        const diger = ref ? await izCikar(fotoAdresi(ref)) : null;
        if (diger && izFarki(iz, diger) < AYNI_ESIK) return { ad: p.ad };
      }
    }
    return undefined;
  }

  // Sıradaki fotoğrafları tek tek incele (telefonda bellek taşmasın diye aynı anda bir tane)
  async function sirayiIsle() {
    if (calisiyor.current) return;
    calisiyor.current = true;
    try {
      for (;;) {
        const siradaki = liste.current.find((x) => x.durum === 'sirada');
        if (!siradaki) break;
        const k = siradaki.anahtar;
        liste.current = liste.current.map((x) => (x.anahtar === k ? { ...x, durum: 'inceleniyor' } : x));
        degistir(k, (x) => ({ ...x, durum: 'inceleniyor' }));
        try {
          if (!siradaki.yineDeEkle) {
            const iz = siradaki.iz !== undefined ? siradaki.iz : await izCikar(siradaki.foto);
            liste.current = liste.current.map((x) => (x.anahtar === k ? { ...x, iz } : x));
            const kopya = iz ? await kopyaBul(iz, k) : undefined;
            if (kopya) {
              liste.current = liste.current.map((x) => (x.anahtar === k ? { ...x, durum: 'kopya', kopya } : x));
              degistir(k, (x) => ({ ...x, iz, kopya, durum: 'kopya' }));
              continue;
            }
            degistir(k, (x) => ({ ...x, iz }));
          }
          const kesik = (await arkaPlaniKaldir(siradaki.foto).catch(() => null)) ?? undefined;
          const paylar = kesik ? await renkPaylari(kesik).catch(() => null) : null; // zemin silinmeden pikseller yanıltır
          const etiket = await etiketTahmin({ kesik, orijinal: siradaki.foto, paylar }, uygunMu);
          degistir(k, (x) => {
            const ilk = etiket.turler[0];
            let y: Taslak = { ...x, kesik, adaylar: etiket.turler, renk: etiket.renk, ikinciRenk: etiket.ikinciRenk, desen: etiket.desen ?? 'duz' };
            y = ilk ? turUygula(y, ilk.kategori, ilk.altKategori) : y;
            return { ...y, durum: ilk ? 'hazir' : 'olmadi' };
          });
        } catch {
          degistir(k, (x) => ({ ...x, durum: 'olmadi' }));
        }
        await new Promise((r) => setTimeout(r, 0)); // liste.current güncellensin
      }
    } finally {
      calisiyor.current = false;
    }
  }

  async function sec() {
    const sonuc = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 0, quality: 0.85 });
    if (sonuc.canceled) return;
    const simdi = zamanDamgasi();
    const yeniler: Taslak[] = sonuc.assets.map((a, i) => ({
        anahtar: `${simdi}-${i}`,
        foto: a.uri,
        durum: 'sirada' as const,
        adaylar: [],
        desen: 'duz',
        mevsimler: [],
        resmiyet: 3 as Puan,
        sicaklik: 3 as Puan,
      }));
    liste.current = [...liste.current, ...yeniler];
    setTaslaklar((l) => [...l, ...yeniler]);
    sirayiIsle();
  }

  const hazirlar = taslaklar.filter((x) => x.durum === 'hazir' && x.kategori && x.altKategori);
  const kopyaSayisi = taslaklar.filter((x) => x.durum === 'kopya').length;

  function yineDeEkle(anahtar: string) {
    liste.current = liste.current.map((x) => (x.anahtar === anahtar ? { ...x, durum: 'sirada', yineDeEkle: true } : x));
    degistir(anahtar, (x) => ({ ...x, durum: 'sirada', yineDeEkle: true }));
    sirayiIsle();
  }
  const bekleyen = taslaklar.some((x) => x.durum === 'sirada' || x.durum === 'inceleniyor');

  async function hepsiniEkle() {
    setEkleniyor(true);
    try {
      // Listede üstte görünen dolapta da üstte olsun: sondan başa ekle
      for (const x of [...hazirlar].reverse()) {
        await ekle({
          foto: x.foto,
          fotoKesik: x.kesik,
          ad: x.ad?.trim() || otomatikAd(x, dil),
          kategori: x.kategori!,
          altKategori: x.altKategori!,
          renk: x.renk,
          ikinciRenk: x.ikinciRenk,
          desen: x.desen,
          kumas: x.kumas,
          mevsimler: x.mevsimler,
          resmiyet: x.resmiyet,
          sicaklik: x.sicaklik,
        });
      }
      router.dismissTo('/');
    } catch {
      setEkleniyor(false);
    }
  }

  const modelDurumu = model.hata
    ? t.toplu.modelOlmadi
    : model.hazir
      ? null
      : model.oran !== null && model.oran < 1
        ? t.toplu.modelIniyor(Math.round(model.oran * 100))
        : t.toplu.modelHazirlaniyor;

  return (
    <View style={st.ekran}>
      <ScrollView contentContainerStyle={[st.icerik, { paddingTop: top + 12, paddingBottom: 24 }]}>
        <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()} style={{ alignSelf: 'flex-start' }}>
          <Simge ad="geri" boyut={18} kalinlik={1.5} />
        </YuvarlakButon>
        <View style={{ gap: 8 }}>
          <Text style={st.baslik}>{t.toplu.baslik}</Text>
          <Text style={st.kucuk}>{t.toplu.altBaslik}</Text>
        </View>
        {modelDurumu ? (
          <View style={st.durumSatir}>
            {!model.hata ? <ActivityIndicator size="small" color={renk.vurgu} /> : null}
            <Text style={[st.kucuk, { flex: 1 }]}>{modelDurumu}</Text>
          </View>
        ) : null}

        {taslaklar.map((x) => (
          <Kart
            key={x.anahtar}
            x={x}
            dil={dil}
            onTur={(a) => degistir(x.anahtar, (y) => turUygula(y, a.kategori, a.altKategori))}
            onAd={(ad) => degistir(x.anahtar, (y) => ({ ...y, ad }))}
            onCikar={() => setTaslaklar((l) => l.filter((y) => y.anahtar !== x.anahtar))}
            onYineDe={() => yineDeEkle(x.anahtar)}
          />
        ))}

        <Buton
          yazi={taslaklar.length ? t.toplu.dahaSec : t.toplu.sec}
          tur={taslaklar.length ? 'ikincil' : 'ana'}
          onPress={sec}
          devreDisi={ekleniyor || model.hata}
          simge={<Simge ad="galeri" boyut={16} renk={taslaklar.length ? undefined : renk.zemin} kalinlik={1.4} />}
        />
        {kopyaSayisi ? <Text style={st.kucuk}>{t.toplu.kopyaOzet(kopyaSayisi)}</Text> : null}
        {taslaklar.length ? <Text style={st.kucuk}>{t.toplu.not}</Text> : null}
      </ScrollView>

      {taslaklar.length ? (
        <View style={[st.alt, { paddingBottom: bottom + 16 }]}>
          <Buton
            yazi={ekleniyor ? t.toplu.ekleniyor : t.toplu.ekle(hazirlar.length)}
            onPress={hepsiniEkle}
            devreDisi={ekleniyor || bekleyen || !hazirlar.length}
            simge={ekleniyor ? <ActivityIndicator size="small" color={renk.zemin} /> : <Simge ad="tik" boyut={16} renk={renk.zemin} kalinlik={2} />}
          />
        </View>
      ) : null}
    </View>
  );
}

function Kart({ x, dil, onTur, onAd, onCikar, onYineDe }: {
  x: Taslak;
  dil: Dil;
  onTur: (a: TurAdayi) => void;
  onAd: (ad: string) => void;
  onCikar: () => void;
  onYineDe: () => void;
}) {
  const { t } = useDil();
  const r = RENKLER.find((y) => y.id === x.renk);
  const r2 = RENKLER.find((y) => y.id === x.ikinciRenk);
  const ozet = [
    secenekAdi(DESENLER, x.desen, dil),
    x.mevsimler.length ? mevsimMetni(x.mevsimler, dil, t) : undefined,
  ].filter(Boolean);

  return (
    <View style={st.kart}>
      <View style={st.kartFoto}>
        <Image source={{ uri: x.kesik ?? x.foto }} style={[st.foto, x.durum === 'kopya' && { opacity: 0.4 }]} contentFit="contain" />
        {x.durum === 'inceleniyor' || x.durum === 'sirada' ? (
          <View style={st.fotoPerde}>
            {x.durum === 'inceleniyor' ? <ActivityIndicator size="small" color={renk.vurgu} /> : null}
            <Etiket renk={renk.vurgu} boyut={9}>{x.durum === 'inceleniyor' ? t.toplu.inceleniyor : t.toplu.sirada}</Etiket>
          </View>
        ) : null}
      </View>
      <View style={{ flex: 1, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
          {x.durum === 'hazir' ? (
            <TextInput
              value={x.ad ?? otomatikAd(x, dil)}
              onChangeText={onAd}
              placeholder={t.toplu.adYer}
              placeholderTextColor={renk.bosNokta}
              style={st.adGirdi}
              multiline
              accessibilityLabel={t.toplu.adYer}
            />
          ) : x.durum === 'kopya' ? (
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[st.kucuk, { color: renk.metin }]}>{x.kopya?.liste ? t.toplu.kopyaListede : t.toplu.kopyaDolapta(x.kopya?.ad ?? '')}</Text>
              <Pressable accessibilityRole="button" onPress={onYineDe} hitSlop={8}>
                <Text style={[st.kucuk, { color: renk.vurgu }]}>{t.toplu.yineDe}</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={[st.kucuk, { flex: 1 }]}>{x.durum === 'olmadi' ? t.toplu.taninmadi : ''}</Text>
          )}
          <Pressable accessibilityRole="button" accessibilityLabel={t.toplu.cikar} onPress={onCikar} hitSlop={10} style={st.cikar}>
            <Simge ad="cop" boyut={16} kalinlik={1.4} />
          </Pressable>
        </View>
        {x.durum === 'hazir' ? (
          <>
            <View style={st.cipler}>
              {x.adaylar.map((a) => (
                <Cip
                  key={`${a.kategori}/${a.altKategori}`}
                  yazi={altKategoriBul(a.kategori, a.altKategori)?.ad[dil] ?? a.altKategori}
                  secili={a.kategori === x.kategori && a.altKategori === x.altKategori}
                  onPress={() => onTur(a)}
                />
              ))}
            </View>
            <View style={st.renkSatir}>
              {[r, r2].filter((y) => !!y).map((y) => (
                <View key={y.id} style={st.renkSatir}>
                  <View style={[st.renkNokta, { backgroundColor: y.hex }]} />
                  <Text style={st.kucuk}>{y.ad[dil]}</Text>
                </View>
              ))}
              {ozet.length ? <Text style={st.kucuk}>· {ozet.join(' · ')}</Text> : null}
            </View>
          </>
        ) : null}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 20, gap: 18 },
  baslik: { fontFamily: yazi.serif, fontSize: 38, lineHeight: 42, color: renk.metin },
  kucuk: { fontFamily: yazi.govde, fontSize: 12, lineHeight: 18, color: renk.ikincil },
  durumSatir: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderWidth: 1, borderColor: renk.cizgi, borderRadius: kose.kart },
  kart: { flexDirection: 'row', gap: 14, paddingVertical: 14, borderTopWidth: 1, borderTopColor: renk.cizgi },
  kartFoto: { width: 92, height: 116, borderRadius: kose.kart, backgroundColor: '#1F1C19', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  foto: { width: 84, height: 108, ...urunGolgesi(6, 8, 0.5) },
  fotoPerde: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(15,14,13,0.65)', alignItems: 'center', justifyContent: 'center', gap: 6 },
  adGirdi: { flex: 1, fontFamily: yazi.serif, fontSize: 20, lineHeight: 24, color: renk.metin, padding: 0 },
  cikar: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  renkSatir: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  renkNokta: { width: 10, height: 10, borderRadius: 5, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.3)' },
  alt: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: renk.cizgi, backgroundColor: renk.zemin },
});
