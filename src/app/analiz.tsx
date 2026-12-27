// Gardırop analizi: özet sayılar, son 30 gün kullanımı, renk paleti, kategoriler, en çok giyilenler,
// giyim başı maliyet, unutulanlar ve giyim takvimi.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { GecisScroll, KaydirmaliGecis } from '@/components/KaydirmaliGecis';
import { useDil } from '@/i18n';
import { eksikleriBul } from '@/lib/eksik';
import { RENKLER } from '@/lib/etiketler';
import { fotoAdresi } from '@/lib/fotoDepo';
import { giyimGunleri, gunAnahtari, useGardirop, type Parca } from '@/lib/gardirop';
import { geriDon } from '@/lib/gezinti';
import { kategoriBul } from '@/lib/kategoriler';
import { para } from '@/lib/ozet';
import { useProfil } from '@/lib/profil';
import { kose, renk, urunGolgesi, yazi } from '@/theme';

const GUN = 86400000;

export default function Analiz() {
  const { t, dil } = useDil();
  const { parcalar: tumu } = useGardirop();
  const parcalar = useMemo(() => tumu.filter((p) => p.kategori !== 'parfum'), [tumu]); // giyim analizi: parfüm sayılmaz
  const { tarzlar, tesettur } = useProfil();
  const eksik = useMemo(() => eksikleriBul(parcalar, tarzlar, tesettur), [parcalar, tarzlar, tesettur]);
  const { top, bottom } = useSafeAreaInsets();
  const [ay, setAy] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [seciliGun, setSeciliGun] = useState<string | null>(null);

  const v = useMemo(() => {
    const simdi = new Date();
    const otuzGunOnce = gunAnahtari(new Date(simdi.getTime() - 30 * GUN));
    const buAyBasi = gunAnahtari(new Date(simdi.getFullYear(), simdi.getMonth(), 1));
    const gunler = new Map<string, Parca[]>();
    for (const p of parcalar) for (const g of giyimGunleri(p)) gunler.set(g, [...(gunler.get(g) ?? []), p]);
    const son30 = parcalar.filter((p) => giyimGunleri(p).some((g) => g >= otuzGunOnce)).length;
    const buAy = parcalar.filter((p) => giyimGunleri(p).some((g) => g >= buAyBasi)).length;

    const renkSayisi = new Map<string, number>();
    for (const p of parcalar) renkSayisi.set(p.renk ?? '', (renkSayisi.get(p.renk ?? '') ?? 0) + 1);
    const renkler = [...renkSayisi.entries()].sort((a, b) => b[1] - a[1]);

    const katSayisi = new Map<string, number>();
    for (const p of parcalar) katSayisi.set(p.kategori, (katSayisi.get(p.kategori) ?? 0) + 1);
    const kategoriler = [...katSayisi.entries()].sort((a, b) => b[1] - a[1]);

    const kacGun = (iso?: string) => (iso ? Math.floor((simdi.getTime() - Date.parse(iso)) / GUN) : null);
    const unutulan = parcalar
      .filter((p) => p.durum !== 'temizlemede')
      .map((p) => ({ p, gun: p.sonGiyilme ? kacGun(p.sonGiyilme)! : null, eklenme: kacGun(p.eklenme) ?? 0 }))
      .filter((x) => (x.gun === null ? x.eklenme >= 14 : x.gun >= 30))
      .sort((a, b) => (b.gun ?? 9999) - (a.gun ?? 9999))
      .slice(0, 8);

    return {
      gunler,
      son30,
      buAy,
      hic: parcalar.filter((p) => p.giyilmeSayisi === 0).length,
      deger: parcalar.reduce((t, p) => t + (p.fiyat ?? 0), 0),
      renkler,
      kategoriler,
      enCok: [...parcalar].filter((p) => p.giyilmeSayisi > 0).sort((a, b) => b.giyilmeSayisi - a.giyilmeSayisi).slice(0, 3),
      yatirim: parcalar
        .filter((p) => p.fiyat && p.giyilmeSayisi > 0)
        .map((p) => ({ p, maliyet: p.fiyat! / p.giyilmeSayisi }))
        .sort((a, b) => a.maliyet - b.maliyet)
        .slice(0, 3),
      unutulan,
    };
  }, [parcalar]);

  const toplam = parcalar.length;
  const oran = toplam ? Math.round((v.son30 / toplam) * 100) : 0;
  const parcaAc = (p: Parca) => router.push({ pathname: '/parca/[id]', params: { id: p.id } });

  // Takvim: pazartesi başlar
  const yil = ay.getFullYear();
  const ayNo = ay.getMonth();
  const bosluk = (ay.getDay() + 6) % 7;
  const gunSayisi = new Date(yil, ayNo + 1, 0).getDate();
  const hucreler: (number | null)[] = [...Array<null>(bosluk).fill(null), ...Array.from({ length: gunSayisi }, (_, i) => i + 1)];
  while (hucreler.length % 7) hucreler.push(null);
  const bugun = gunAnahtari(new Date());
  const anahtar = (g: number) => gunAnahtari(new Date(yil, ayNo, g));
  const ayaGit = (fark: number) => {
    setAy(new Date(yil, ayNo + fark, 1));
    setSeciliGun(null);
  };
  const seciliParcalar = seciliGun ? (v.gunler.get(seciliGun) ?? []) : [];

  return (
    <KaydirmaliGecis onKapat={geriDon}>
    <GecisScroll style={st.ekran} contentContainerStyle={[st.icerik, { paddingTop: top + 12, paddingBottom: bottom + 40 }]}>
      <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()}>
        <Simge ad="geri" boyut={18} kalinlik={1.5} />
      </YuvarlakButon>
      <View style={{ gap: 6 }}>
        <Etiket renk={renk.vurgu}>{t.analiz.etiket}</Etiket>
        <Text style={st.baslik}>{t.analiz.baslik}</Text>
      </View>

      {toplam === 0 ? (
        <Text style={st.metin}>{t.analiz.bos}</Text>
      ) : (
        <>
          <View style={st.sayilar}>
            <BuyukSayi deger={String(toplam)} ad={t.analiz.parca} />
            <BuyukSayi deger={v.deger ? para(v.deger, dil) : '—'} ad={t.analiz.deger} />
            <BuyukSayi deger={String(v.buAy)} ad={t.analiz.buAy} />
            <BuyukSayi deger={String(v.hic)} ad={t.analiz.hicGiyilmeyen} />
          </View>

          <Bolum baslik={t.analiz.kullanim}>
            <View style={st.cubuk}>
              <View style={[st.cubukDolu, { width: `${oran}%` }]} />
            </View>
            <Text style={st.metin}>{t.analiz.kullanimMetin(oran, v.son30, toplam)}</Text>
          </Bolum>

          <Bolum baslik={t.analiz.renkler}>
            <View style={st.palet}>
              {v.renkler.map(([id, n]) => (
                <View key={id || 'yok'} style={{ flex: n, backgroundColor: RENKLER.find((r) => r.id === id)?.hex ?? renk.cizgiAcik }} />
              ))}
            </View>
            <View style={st.lejant}>
              {v.renkler.slice(0, 8).map(([id, n]) => {
                const r = RENKLER.find((x) => x.id === id);
                return (
                  <View key={id || 'yok'} style={st.lejantOge}>
                    <View style={[st.renkNokta, { backgroundColor: r?.hex ?? renk.cizgiAcik }]} />
                    <Text style={st.kucuk}>{r ? r.ad[dil] : t.analiz.renksiz} · {n}</Text>
                  </View>
                );
              })}
            </View>
          </Bolum>

          <Bolum baslik={t.analiz.kategoriler}>
            {v.kategoriler.map(([id, n]) => (
              <View key={id} style={st.katSatir}>
                <Text style={st.katAd}>{kategoriBul(id)?.ad[dil] ?? id}</Text>
                <View style={st.katCubuk}>
                  <View style={[st.cubukDolu, { width: `${(n / v.kategoriler[0][1]) * 100}%` }]} />
                </View>
                <Text style={st.katSayi}>{n}</Text>
              </View>
            ))}
          </Bolum>

          {v.enCok.length ? (
            <Bolum baslik={t.analiz.enCok}>
              <View style={st.karolar}>
                {v.enCok.map((p) => (
                  <ParcaKaro key={p.id} parca={p} alt={t.analiz.kez(p.giyilmeSayisi)} onPress={() => parcaAc(p)} />
                ))}
              </View>
            </Bolum>
          ) : null}

          <Bolum baslik={t.analiz.yatirim}>
            {v.yatirim.length ? (
              <>
                <Text style={st.metin}>{t.analiz.yatirimMetin}</Text>
                <View style={st.karolar}>
                  {v.yatirim.map(({ p, maliyet }) => (
                    <ParcaKaro key={p.id} parca={p} alt={`${para(maliyet, dil)} / ${t.alan.giyimBasi.toLocaleLowerCase(dil)}`} onPress={() => parcaAc(p)} />
                  ))}
                </View>
              </>
            ) : (
              <Text style={st.metin}>{t.analiz.yatirimBos}</Text>
            )}
          </Bolum>

          <Bolum baslik={t.analiz.unutulan}>
            {v.unutulan.length ? (
              <>
                <Text style={st.metin}>{t.analiz.unutulanMetin}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                  {v.unutulan.map(({ p, gun }) => (
                    <View key={p.id} style={{ width: 120, gap: 8 }}>
                      <ParcaKaro parca={p} alt={t.analiz.gunluk(gun ?? 0)} onPress={() => parcaAc(p)} />
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => router.navigate({ pathname: '/stil', params: { parca: p.id } })}
                        style={({ pressed }) => [st.kombinYap, { opacity: pressed ? 0.7 : 1 }]}
                      >
                        <Simge ad="stil" boyut={12} renk={renk.vurgu} kalinlik={1.6} />
                        <Etiket renk={renk.vurgu} boyut={9}>{t.analiz.kombinYap}</Etiket>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => router.push({ pathname: '/ilan/[id]', params: { id: p.id } })}
                        style={({ pressed }) => [st.kombinYap, { opacity: pressed ? 0.7 : 1 }]}
                      >
                        <Simge ad="etiket" boyut={12} renk={renk.ikincil} kalinlik={1.6} />
                        <Etiket boyut={9}>{t.ilan.satKisa}</Etiket>
                      </Pressable>
                    </View>
                  ))}
                </ScrollView>
              </>
            ) : (
              <Text style={st.metin}>{t.analiz.unutulanBos}</Text>
            )}
          </Bolum>

          <Bolum baslik={t.eksik.baslik}>
            {eksik.idler.length || eksik.etkinlikler.length ? (
              <>
                <Text style={st.metin}>{t.eksik.metin}</Text>
                {eksik.idler.map((id) => (
                  <View key={id} style={st.eksik}>
                    <View style={st.eksikSimge}>
                      <Simge ad="arti" boyut={14} renk={renk.vurgu} kalinlik={1.6} />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={st.eksikAd}>{t.eksik.ad[id]}</Text>
                      <Text style={st.kucuk}>{t.eksik.neden[id]}</Text>
                    </View>
                  </View>
                ))}
                {eksik.etkinlikler.length ? (
                  <Text style={st.uyari}>{t.eksik.etkinlik(eksik.etkinlikler.map((e) => t.stil.etkinlikAd[e]).join(', '))}</Text>
                ) : null}
              </>
            ) : (
              <Text style={st.metin}>{t.eksik.yok}</Text>
            )}
            <Pressable accessibilityRole="link" onPress={() => router.push('/ihtiyac')} style={st.kombinYap}>
              <Simge ad="stil" boyut={12} renk={renk.vurgu} kalinlik={1.6} />
              <Etiket renk={renk.vurgu} boyut={10}>{t.ihtiyac.bag}</Etiket>
            </Pressable>
          </Bolum>

          <Bolum baslik={t.analiz.takvim}>
            <View style={st.ayBaslik}>
              <YuvarlakButon etiket={t.analiz.oncekiAy} onPress={() => ayaGit(-1)}>
                <Simge ad="geri" boyut={16} kalinlik={1.5} />
              </YuvarlakButon>
              <Text style={st.ayAd}>{t.analiz.aylar[ayNo]} {yil}</Text>
              <YuvarlakButon etiket={t.analiz.sonrakiAy} onPress={() => ayaGit(1)} style={{ transform: [{ scaleX: -1 }] }}>
                <Simge ad="geri" boyut={16} kalinlik={1.5} />
              </YuvarlakButon>
            </View>
            <View style={st.hafta}>
              {t.analiz.gunler.map((g) => (
                <Text key={g} style={st.haftaGun}>{g}</Text>
              ))}
            </View>
            <View style={st.izgara}>
              {hucreler.map((g, i) => {
                if (g === null) return <View key={i} style={st.hucre} />;
                const k = anahtar(g);
                const sayi = v.gunler.get(k)?.length ?? 0;
                const sec = k === seciliGun;
                return (
                  <Pressable
                    key={i}
                    accessibilityRole="button"
                    accessibilityState={{ selected: sec }}
                    accessibilityLabel={`${g} ${t.analiz.aylar[ayNo]}${sayi ? `, ${sayi}` : ''}`}
                    onPress={() => setSeciliGun(sec ? null : k)}
                    style={st.hucre}
                  >
                    <View style={[st.gun, sec && st.gunSecili, k === bugun && !sec && st.gunBugun]}>
                      <Text style={[st.gunYazi, sayi > 0 && { color: renk.metin }, sec && { color: renk.vurgu }]}>{g}</Text>
                      <View style={[st.gunNokta, { backgroundColor: sayi ? renk.vurgu : 'transparent' }]} />
                    </View>
                  </Pressable>
                );
              })}
            </View>
            {seciliGun ? (
              seciliParcalar.length ? (
                <View style={st.karolar}>
                  {seciliParcalar.map((p) => (
                    <ParcaKaro key={p.id} parca={p} onPress={() => parcaAc(p)} />
                  ))}
                </View>
              ) : (
                <Text style={st.metin}>{t.analiz.gunBos}</Text>
              )
            ) : (
              <Text style={st.metin}>{t.analiz.gunSec}</Text>
            )}
          </Bolum>
        </>
      )}
    </GecisScroll>
    </KaydirmaliGecis>
  );
}

function Bolum({ baslik, children }: { baslik: string; children: ReactNode }) {
  return (
    <View style={st.bolum}>
      <Etiket>{baslik}</Etiket>
      {children}
    </View>
  );
}

function BuyukSayi({ deger, ad }: { deger: string; ad: string }) {
  return (
    <View style={st.sayiKutu}>
      <Text style={st.sayi} numberOfLines={1} adjustsFontSizeToFit>{deger}</Text>
      <Etiket boyut={9}>{ad}</Etiket>
    </View>
  );
}

function ParcaKaro({ parca, alt, onPress }: { parca: Parca; alt?: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={parca.ad} onPress={onPress} style={({ pressed }) => [st.karo, { opacity: pressed ? 0.8 : 1 }]}>
      <Image source={{ uri: fotoAdresi(parca.foto) }} style={st.karoFoto} contentFit="contain" />
      <Text style={st.karoAd} numberOfLines={1}>{parca.ad}</Text>
      {alt ? <Text style={st.kucuk} numberOfLines={1}>{alt}</Text> : null}
    </Pressable>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, gap: 24 },
  baslik: { fontFamily: yazi.serif, fontSize: 44, lineHeight: 48, color: renk.metin, letterSpacing: -0.4 },
  metin: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  kucuk: { fontFamily: yazi.govde, fontSize: 12, color: renk.ikincil },
  sayilar: { flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1, borderLeftWidth: 1, borderColor: renk.cizgi },
  sayiKutu: { width: '50%', paddingVertical: 16, paddingHorizontal: 14, gap: 4, borderRightWidth: 1, borderBottomWidth: 1, borderColor: renk.cizgi },
  sayi: { fontFamily: yazi.serif, fontSize: 34, lineHeight: 38, color: renk.metin },
  bolum: { gap: 12, paddingTop: 18, borderTopWidth: 1, borderTopColor: renk.cizgi },
  cubuk: { height: 6, borderRadius: 3, backgroundColor: renk.cizgi, overflow: 'hidden' },
  cubukDolu: { height: '100%', backgroundColor: renk.vurgu, borderRadius: 3 },
  palet: { height: 28, flexDirection: 'row', borderRadius: kose.kart, overflow: 'hidden', borderWidth: 1, borderColor: renk.cizgi },
  lejant: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  lejantOge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  renkNokta: { width: 10, height: 10, borderRadius: 5, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.3)' },
  katSatir: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  katAd: { width: 110, fontFamily: yazi.govdeOrta, fontSize: 13, color: renk.metin },
  katCubuk: { flex: 1, height: 4, borderRadius: 2, backgroundColor: renk.cizgi, overflow: 'hidden' },
  katSayi: { width: 24, textAlign: 'right', fontFamily: yazi.govdeYari, fontSize: 13, color: renk.ikincil },
  karolar: { flexDirection: 'row', gap: 10 },
  karo: { flex: 1, maxWidth: 120, gap: 4 },
  karoFoto: { width: '100%', height: 110, borderRadius: kose.kart, backgroundColor: renk.yuzey, ...urunGolgesi(4, 6, 0.4) },
  karoAd: { fontFamily: yazi.serif, fontSize: 16, color: renk.metin },
  eksik: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  eksikSimge: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  eksikAd: { fontFamily: yazi.serif, fontSize: 19, color: renk.metin },
  uyari: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil, borderLeftWidth: 2, borderLeftColor: renk.vurgu, paddingLeft: 12 },
  kombinYap: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 },
  ayBaslik: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ayAd: { fontFamily: yazi.serif, fontSize: 24, color: renk.metin },
  hafta: { flexDirection: 'row' },
  haftaGun: { width: '14.2857%', textAlign: 'center', fontFamily: yazi.govdeYari, fontSize: 10, letterSpacing: 1, color: renk.soluk },
  izgara: { flexDirection: 'row', flexWrap: 'wrap' },
  hucre: { width: '14.2857%', aspectRatio: 1, padding: 2 },
  gun: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: 22, borderWidth: 1, borderColor: 'transparent' },
  gunSecili: { borderColor: renk.vurgu, backgroundColor: 'rgba(201,169,110,0.08)' },
  gunBugun: { borderColor: renk.cizgiAcik },
  gunYazi: { fontFamily: yazi.govdeOrta, fontSize: 13, color: renk.soluk },
  gunNokta: { width: 4, height: 4, borderRadius: 2 },
});
