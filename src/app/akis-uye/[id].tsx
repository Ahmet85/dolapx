// Kişi sayfası: özet ve üçlü ızgara; resme dokununca paylaşımlar o resimden başlayarak alt alta açılır.
// Kendi sayfanda ikinci bölüm: kaydettiklerin. Parametre: gonderi=id verilirse doğrudan o paylaşım açılır.
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AkisKarti } from '@/components/AkisKarti';
import { AkisYuvarlak } from '@/components/AkisYuvarlak';
import { GecisScroll, KaydirmaliGecis } from '@/components/KaydirmaliGecis';
import { Buton, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { akisGorselAdresi, akisIste, kayitTazele, kisiGoruldu, type AkisUyesi, type Gonderi, type UyeOzeti } from '@/lib/akis';
import { useAkisEylemleri } from '@/lib/akisEylem';
import { geriDon } from '@/lib/gezinti';
import { renk, yazi } from '@/theme';

interface Sayfa { gonderiler: Gonderi[]; dahaVar: boolean; ben: AkisUyesi }

export default function AkisUye() {
  const { id, gonderi } = useLocalSearchParams<{ id: string; gonderi?: string }>();
  const { t, dil } = useDil();
  const { top, bottom } = useSafeAreaInsets();
  const [ben, setBen] = useState<AkisUyesi | null>(null);
  const [uyeler, setUyeler] = useState<UyeOzeti[]>([]);
  const [liste, setListe] = useState<Gonderi[] | null>(null);
  const [dahaVar, setDahaVar] = useState(false);
  const [kayitMi, setKayitMi] = useState(false);
  const [acik, setAcik] = useState<string | null>(gonderi ?? null); // ızgaradan açılan paylaşım
  const [hata, setHata] = useState('');

  const yukle = useCallback(async () => {
    const [k, r, tek] = await Promise.all([
      akisIste<{ uyeler: UyeOzeti[] }>('uyeler'),
      akisIste<Sayfa>('liste', { uye: id }),
      // Hareketlerden açılan paylaşım ilk sayfada olmayabilir
      gonderi ? akisIste<Sayfa>('liste', { idler: [gonderi] }) : null,
    ]);
    if (k.hata || r.hata) return setHata(t.akis.hata[(k.hata ?? r.hata)!]);
    setHata('');
    setBen(r.ben);
    setUyeler(k.uyeler);
    if (r.gonderiler[0]) kisiGoruldu(id, r.gonderiler[0].zaman);
    if (kayitMi) {
      const s = await kayitTazele();
      if (typeof s === 'string') return setHata(t.akis.hata[s]);
      setListe(s);
      return setDahaVar(false);
    }
    const ek = tek && !tek.hata ? tek.gonderiler.filter((g) => !r.gonderiler.some((x) => x.id === g.id)) : [];
    setListe([...r.gonderiler, ...ek]);
    setDahaVar(r.dahaVar && !ek.length);
  }, [id, gonderi, kayitMi, t]);

  const { kayitOku, kart } = useAkisEylemleri(setListe, yukle, setHata);
  useFocusEffect(useCallback(() => {
    yukle();
    kayitOku();
  }, [yukle, kayitOku]));

  async function dahaGetir() {
    const son = liste?.[liste.length - 1];
    if (!son) return;
    const r = await akisIste<Sayfa>('liste', { uye: id, once: son.zaman });
    if (r.hata) return setHata(t.akis.hata[r.hata]);
    setListe((l) => [...(l ?? []), ...r.gonderiler]);
    setDahaVar(r.dahaVar);
  }

  const kisi = uyeler.find((u) => u.id === id);
  const benim = !!ben && ben.id === id;
  const sira = acik ? (liste ?? []).findIndex((g) => g.id === acik) : -1;
  const bolum = (kayit: boolean) => {
    if (kayit === kayitMi) return;
    setListe(null);
    setAcik(null);
    setKayitMi(kayit);
  };

  return (
    <KaydirmaliGecis id={acik ?? ''} onKapat={geriDon}>
      {/* Izgara ve alt alta görünüm ayrı ayrı baştan başlar */}
      <GecisScroll key={sira < 0 ? 'izgara' : acik} style={st.ekran} contentContainerStyle={{ paddingTop: top + 12, paddingBottom: bottom + 40 }}>
        <View style={st.ust}>
          <YuvarlakButon etiket={sira >= 0 ? t.akis.izgara : dil === 'tr' ? 'Geri' : 'Back'} onPress={() => (sira >= 0 ? setAcik(null) : geriDon())}>
            <Simge ad="geri" boyut={18} kalinlik={1.5} />
          </YuvarlakButon>
          <Text numberOfLines={1} style={st.ad}>{kisi?.ad ?? ''}</Text>
        </View>
        {hata ? <Pressable accessibilityRole="button" onPress={yukle} style={{ paddingHorizontal: 20, paddingBottom: 16 }}><Text style={[st.not, { color: renk.vurgu }]}>{`${hata} ${t.akis.yeniden}`}</Text></Pressable> : null}

        {sira >= 0 ? (
          liste!.slice(sira).map((g) => <AkisKarti key={g.id} {...kart(g)} sahip={!!ben?.sahip} son={uyeler.find((u) => u.id === g.uye)?.son} />)
        ) : (
          <>
            {kisi ? (
              <View style={st.ozet}>
                <AkisYuvarlak ad={kisi.ad} son={kisi.son} boyut={88} />
                <Sayi n={kisi.adet} yazi={t.akis.paylasimSayisi} />
                <Sayi n={kisi.begeni} yazi={t.akis.begeniSayisi} />
              </View>
            ) : null}
            {benim ? (
              <View accessibilityRole="tablist" style={st.bolumler}>
                {[false, true].map((k) => (
                  <Pressable key={String(k)} accessibilityRole="tab" accessibilityState={{ selected: k === kayitMi }} accessibilityLabel={k ? t.akis.kayitlilar : t.akis.paylasimlar} onPress={() => bolum(k)} style={[st.bolum, k === kayitMi ? { borderBottomColor: renk.vurgu } : null]}>
                    <Simge ad={k ? 'yerimi' : 'izgara'} boyut={22} renk={k === kayitMi ? renk.vurgu : renk.ikincil} />
                  </Pressable>
                ))}
              </View>
            ) : null}
            {!liste && !hata ? <ActivityIndicator color={renk.vurgu} style={{ marginTop: 40 }} /> : null}
            <View style={st.izgara}>
              {liste?.map((g) => (
                <Pressable key={g.id} accessibilityRole="button" accessibilityLabel={g.ad} onPress={() => setAcik(g.id)} style={({ pressed }) => [st.kare, { opacity: pressed ? 0.7 : 1 }]}>
                  <Image source={{ uri: akisGorselAdresi(g.id) }} style={st.kareGorsel} contentFit="cover" />
                </Pressable>
              ))}
            </View>
            {liste && !liste.length ? (
              <View style={st.bos}>
                <Text style={[st.not, { textAlign: 'center' }]}>{kayitMi ? t.akis.kayitBos : benim ? t.akis.bosMetin : t.akis.kisiBos}</Text>
                {benim && !kayitMi ? <Buton yazi={t.akis.paylas} onPress={() => router.push('/akis-paylas')} /> : null}
              </View>
            ) : null}
          </>
        )}
        {dahaVar ? <Buton yazi={t.akis.dahaEski} tur="ikincil" onPress={dahaGetir} style={{ margin: 20 }} /> : null}
      </GecisScroll>
    </KaydirmaliGecis>
  );
}

function Sayi({ n, yazi: y }: { n: number; yazi: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={st.sayi}>{n}</Text>
      <Text style={st.not}>{y}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  ust: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingBottom: 20 },
  ad: { flex: 1, fontFamily: yazi.serif, fontSize: 30, lineHeight: 36, color: renk.metin },
  ozet: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 22 },
  sayi: { fontFamily: yazi.govdeYari, fontSize: 20, lineHeight: 26, color: renk.metin },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  bolumler: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: renk.cizgi },
  bolum: { flex: 1, height: 48, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 1.5, borderBottomColor: 'transparent' },
  izgara: { flexDirection: 'row', flexWrap: 'wrap' },
  kare: { width: '33.3333%', aspectRatio: 0.8, padding: 1 },
  kareGorsel: { flex: 1, backgroundColor: renk.yuzey },
  bos: { paddingHorizontal: 32, paddingTop: 40, gap: 20 },
});
