// Gardırop'un başında "günün kombini": şehrin havasına ve tarzına göre tek öneri. Uygulama her açıldığında yenisi gelir;
// son önerilerdeki parçalar dinlendirilir. "Bunu giyeceğim" denen kombin gün boyu kalır. Seçim cihazda saklanır; "Başka" bir sonrakine geçer, "Bunu giyeceğim" parçaları bugün giyildi yapar.
// Kolaja ya da parça adlarına dokununca kombin büyük açılır (kombin-onizle).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDil } from '@/i18n';
import { giyimGunleri, gunAnahtari, useGardirop, type Parca } from '@/lib/gardirop';
import { useHava } from '@/lib/hava';
import { useKombinler } from '@/lib/kombinler';
import { parfumOner, uygunParfumler } from '@/lib/parfum';
import { useProfil, type TarzTercihi } from '@/lib/profil';
import { mevsimHavasi, roleGoreSirala, rolu, tarzYap, type HavaId } from '@/lib/tarz';
import { renk, yazi } from '@/theme';
import { KombinKolaj } from './KombinKolaj';
import { Etiket } from './Ortak';
import { Simge } from './Simge';

const ANAHTAR = 'dolapx.gunun';

interface Kayit {
  gun: string;
  ids: string[];
  gosterilen: string[]; // bugün gösterilen kombin anahtarları ("Başka" tekrar etmesin)
  son?: string[]; // son önerilerde görünen parçalar, en yeni başta; günler arasında taşınır
}

const DINLENEN_SAYISI = 24; // yaklaşık son 4 önerinin parçaları
let buAcilistaKuruldu = false; // uygulama açık kaldıkça (sekme değişince) öneri aynı kalır

function gunTohumu(gun: string) {
  return [...gun].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
}

function kur(parcalar: Parca[], gun: string, hava: HavaId, tarzlar: TarzTercihi[], tesettur: boolean, begenilmeyen: string[], eski: Kayit | null): Kayit {
  const onceki = eski?.gun === gun ? eski.gosterilen : [];
  const son = eski?.son ?? eski?.ids ?? [];
  const istek = (haric: string[]) =>
    tarzYap(parcalar, { etkinlik: 'gunluk', hava, tarzlar, tesettur, reddedilen: new Set(begenilmeyen), haric: new Set(haric), dinlenen: new Set(son), tohum: gunTohumu(gun) + haric.length, adet: 1 });
  let r = istek(onceki);
  if (!r.kombinler.length && onceki.length) r = istek([]); // hepsi gösterildiyse baştan
  const k = r.kombinler[0];
  const ids = k ? k.ogeler.map((o) => o.parca.id) : [];
  return { gun, ids, gosterilen: k ? [...onceki, k.anahtar] : onceki, son: [...new Set([...ids, ...son])].slice(0, DINLENEN_SAYISI) };
}

export function GununKombini() {
  const { t } = useDil();
  const { parcalar, hazir, bugunGiydim } = useGardirop();
  const { sehir, tarzlar, tesettur, hazir: profilHazir } = useProfil();
  const { begenilmeyen, hazir: kombinHazir } = useKombinler();
  const hava = useHava(sehir);
  const [gun] = useState(() => gunAnahtari(new Date()));
  const [kayit, setKayit] = useState<Kayit | null>(null);
  const havaId = hava.durum?.oneri ?? mevsimHavasi();

  useEffect(() => {
    const gecerli = kayit?.gun === gun && kayit.ids.every((id) => parcalar.some((p) => p.id === id)); // parça silindiyse yeniden kur
    if (gecerli || !hazir || !profilHazir || !kombinHazir || hava.yukleniyor || parcalar.length === 0) return;
    let iptal = false;
    AsyncStorage.getItem(ANAHTAR)
      .catch(() => null)
      .then((v) => {
        if (iptal) return;
        const o = v ? (JSON.parse(v) as Kayit) : null;
        const parcaBul = (id: string) => parcalar.find((p) => p.id === id);
        const durur = !!o && o.gun === gun && o.ids.length > 0 && o.ids.every((id) => !!parcaBul(id));
        const giyilen = durur && o.ids.every((id) => giyimGunleri(parcaBul(id)!).includes(gun));
        if (durur && (buAcilistaKuruldu || giyilen)) return setKayit(o);
        buAcilistaKuruldu = true;
        const yeni = kur(parcalar, gun, havaId, tarzlar, tesettur, begenilmeyen, o);
        setKayit(yeni);
        AsyncStorage.setItem(ANAHTAR, JSON.stringify(yeni)).catch(() => {});
      });
    return () => {
      iptal = true;
    };
  }, [kayit, gun, hazir, profilHazir, kombinHazir, hava.yukleniyor, parcalar, havaId, tarzlar, tesettur, begenilmeyen]);

  const ogeler = roleGoreSirala(
    (kayit?.ids ?? []).flatMap((id) => {
      const p = parcalar.find((x) => x.id === id);
      return p ? [{ parca: p, rol: rolu(p) }] : [];
    }),
  );
  if (ogeler.length < 2) return null;

  // Öneriden öneriye parfüm de değişsin: iki öneride bir ilk sıradaki geri çekilir
  const uygunlar = uygunParfumler(parcalar, { etkinlik: 'gunluk', hava: havaId });
  const ilkParfum = parfumOner(ogeler, uygunlar);
  const parfum = ilkParfum && (kayit?.gosterilen.length ?? 0) % 2 === 0 ? parfumOner(ogeler, uygunlar, new Set([ilkParfum.parca.id])) : ilkParfum;
  const giyildi = ogeler.every((o) => giyimGunleri(o.parca).includes(gun));
  const baska = () => {
    const yeni = kur(parcalar, gun, havaId, tarzlar, tesettur, begenilmeyen, kayit);
    setKayit(yeni);
    AsyncStorage.setItem(ANAHTAR, JSON.stringify(yeni)).catch(() => {});
  };
  const ac = () => router.push({ pathname: '/kombin-onizle', params: { parcalar: ogeler.map((o) => o.parca.id).join(','), ad: t.gunun.etiket, parfum: parfum?.parca.id } });
  const d = hava.durum;
  const bilgi = sehir && d ? `${sehir.ad} · ${d.sicaklik}° · ${t.stil.havaKisa[havaId]}` : `${t.gunun.havaYok} · ${t.stil.havaKisa[havaId]}`;

  return (
    <View style={st.kart}>
      <Pressable accessibilityRole="button" accessibilityLabel={t.gunun.buyut} onPress={ac} style={({ pressed }) => [st.kolaj, { opacity: pressed ? 0.85 : 1 }]}>
        <KombinKolaj ogeler={ogeler} parfum={parfum?.parca} yukseklik={190} />
        <View style={st.buyut} pointerEvents="none">
          <Simge ad="ara" boyut={13} renk={renk.metin} kalinlik={1.6} />
        </View>
      </Pressable>
      <View style={st.sag}>
        <View style={{ gap: 4 }}>
          <Etiket renk={renk.vurgu} boyut={10}>{t.gunun.etiket}</Etiket>
          <Text style={st.bilgi} numberOfLines={2}>{bilgi}</Text>
        </View>
        <Pressable accessibilityRole="link" onPress={ac} style={{ gap: 3 }}>
          {ogeler.slice(0, 4).map((o) => (
            <Text key={o.parca.id} style={st.parca} numberOfLines={1}>{o.parca.ad}</Text>
          ))}
          {parfum ? <Text style={st.parca} numberOfLines={1}>{`${t.stil.parfum}: ${parfum.parca.ad}`}</Text> : null}
        </Pressable>
        <View style={{ gap: 10 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: giyildi }}
            disabled={giyildi}
            onPress={() => ogeler.forEach((o) => bugunGiydim(o.parca.id))}
            style={({ pressed }) => [st.bag, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Simge ad="tik" boyut={13} renk={giyildi ? renk.soluk : renk.vurgu} kalinlik={2} />
            <Etiket renk={giyildi ? renk.soluk : renk.vurgu} boyut={10}>{giyildi ? t.gunun.giyildi : t.gunun.giyecegim}</Etiket>
          </Pressable>
          {!giyildi ? (
            <Pressable accessibilityRole="button" onPress={baska} style={({ pressed }) => [st.bag, { opacity: pressed ? 0.7 : 1 }]}>
              <Simge ad="yenile" boyut={13} renk={renk.ikincil} kalinlik={1.6} />
              <Etiket boyut={10}>{t.gunun.baska}</Etiket>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  kart: { flexDirection: 'row', gap: 16, paddingBottom: 20, marginBottom: 4, borderBottomWidth: 1, borderBottomColor: renk.cizgi },
  kolaj: { width: 150 },
  buyut: { position: 'absolute', top: 6, right: 6, width: 26, height: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(15,14,13,0.62)' },
  sag: { flex: 1, justifyContent: 'space-between', paddingVertical: 4 },
  bilgi: { fontFamily: yazi.serif, fontSize: 20, lineHeight: 24, color: renk.metin },
  parca: { fontFamily: yazi.govde, fontSize: 12, color: renk.ikincil },
  bag: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
