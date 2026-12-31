// İndirim kovalayıcı: favori mağazaların haftalık kampanyaları ve beğenilen ürünlerin haftalık fiyat takibi.
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GecisScroll, KaydirmaliGecis } from '@/components/KaydirmaliGecis';
import { Buton, Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import type { ListeOgesi } from '@/lib/bakim';
import { bakimDegistir, useBakim } from '@/lib/bakimDurum';
import { gunAnahtari } from '@/lib/gardirop';
import { geriDon } from '@/lib/gezinti';
import { ihtiyacAdi } from '@/lib/ihtiyac';
import { bakmaZamani, fiyatOzeti, fiyatYaz, gecerliKampanyalar, gunFarki, kampanyaDurumu, type Kampanya } from '@/lib/indirim';
import { useIndirimler } from '@/lib/indirimDurum';
import { ayniMagaza, magazaAdi, magazaAnaSayfasi } from '@/lib/magazalar';
import { fiyatOku, para } from '@/lib/ozet';
import { useProfil } from '@/lib/profil';
import { kose, renk, yazi } from '@/theme';

export default function Indirimler() {
  const { t, dil } = useDil();
  const { top, bottom } = useSafeAreaInsets();
  const { magazalar } = useProfil();
  const { liste: ogeler, hazir } = useBakim();
  const { liste, bakildi } = useIndirimler();
  const bugun = gunAnahtari(new Date());
  const gunYaz = (g: string) => new Date(`${g}T12:00:00`).toLocaleDateString(dil === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long' });

  const kampanyalar = liste ? gecerliKampanyalar(liste, bugun) : [];
  const favoride = (k: Kampanya) => magazalar.some((m) => ayniMagaza(m, k.magaza));
  const favoriler = kampanyalar.filter(favoride);
  const oburleri = kampanyalar.filter((k) => !favoride(k));
  const duyurusuz = liste ? magazalar.filter((m) => !favoriler.some((k) => ayniMagaza(k.magaza, m))) : [];
  const bakilan = duyurusuz.filter((m) => liste?.bakilan.some((x) => ayniMagaza(x, m)));
  const bakilmayan = duyurusuz.filter((m) => !bakilan.includes(m));

  // Sıra sabit: fiyat kaydedilince satır yer değiştirmesin
  const urunler = ogeler.filter((o) => o.adres).map((o) => ({ o, zamani: bakmaZamani(o.fiyatlar, bugun) }));

  const kampanyaCiz = (k: Kampanya, i: number) => {
    const d = kampanyaDurumu(k, bugun);
    const tarih = [k.baslangic ? (k.durum === 'bekleniyor' ? t.indirim.beklenen : t.indirim.baslar)(gunYaz(k.baslangic)) : '', k.bitis ? t.indirim.biter(gunYaz(k.bitis)) : ''].filter(Boolean).join(' · ');
    return (
      <View key={`${k.magaza}-${i}`} style={st.satir}>
        <View style={st.ust}>
          <Text style={st.ad}>{k.magaza}</Text>
          <Etiket boyut={10} renk={d === 'basladi' ? renk.vurgu : undefined}>{`${t.indirim.durum[d]}${k.oran ? ` · ${t.indirim.oran(k.oran)}` : ''}`}</Etiket>
        </View>
        <Text style={st.metin}>{dil === 'tr' ? k.tr : k.en}</Text>
        {tarih ? <Text style={st.not}>{tarih}</Text> : null}
        <View style={st.baglar}>
          <Pressable accessibilityRole="link" accessibilityLabel={`${k.magaza}: ${t.indirim.magazayaGit}`} onPress={() => Linking.openURL(magazaAnaSayfasi(k.magaza))} style={st.bag}><Etiket boyut={10} renk={renk.vurgu}>{`${t.indirim.magazayaGit} ›`}</Etiket></Pressable>
          <Pressable accessibilityRole="link" accessibilityLabel={`${t.indirim.kaynak}: ${k.kaynakAd}`} onPress={() => Linking.openURL(k.kaynak)} style={st.bag}><Etiket boyut={10}>{`${t.indirim.kaynak}: ${k.kaynakAd}`}</Etiket></Pressable>
        </View>
      </View>
    );
  };

  return (
    <KaydirmaliGecis onKapat={geriDon}>
      <GecisScroll style={st.ekran} contentContainerStyle={[st.icerik, { paddingTop: top + 12, paddingBottom: bottom + 40 }]} keyboardShouldPersistTaps="handled">
        <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()}>
          <Simge ad="geri" boyut={18} kalinlik={1.5} />
        </YuvarlakButon>
        <View style={{ gap: 10 }}>
          <Text style={st.baslik}>{t.indirim.baslik}</Text>
          <Text style={st.not}>{t.indirim.giris}</Text>
        </View>

        <View>
          <Etiket renk={renk.vurgu}>{t.indirim.magazalarim}</Etiket>
          {liste ? <Text style={[st.not, { paddingTop: 6 }]}>{`${t.indirim.guncel(gunYaz(liste.guncel))}${gunFarki(liste.guncel, bugun) > 9 ? ` ${t.indirim.eskidi}` : ''}`}</Text> : null}
          {!liste && !bakildi ? <ActivityIndicator color={renk.vurgu} style={{ paddingVertical: 20 }} /> : null}
          {!liste && bakildi ? <Text style={[st.not, { paddingTop: 10 }]}>{t.indirim.alinamadi}</Text> : null}
          {favoriler.map(kampanyaCiz)}
          {bakilan.length ? <Text style={[st.not, { paddingTop: 14 }]}>{t.indirim.duyuruYok(bakilan.join(', '))}</Text> : null}
          {bakilmayan.length ? <Text style={[st.not, { paddingTop: 8 }]}>{t.indirim.bakilmiyor(bakilmayan.join(', '))}</Text> : null}
          {!magazalar.length ? <Text style={[st.not, { paddingTop: 10 }]}>{t.indirim.favoriYok}</Text> : null}
          <Pressable accessibilityRole="link" onPress={() => router.push('/magazalar')} style={[st.bag, { marginTop: 8 }]}><Etiket boyut={10} renk={renk.vurgu}>{magazalar.length ? t.magazalar.duzenle : t.magazalar.ekle}</Etiket></Pressable>
        </View>

        <View>
          <Etiket renk={renk.vurgu}>{t.indirim.urunlerim}</Etiket>
          <Text style={[st.not, { paddingTop: 6 }]}>{urunler.length ? t.indirim.urunNot : hazir ? t.indirim.urunYok : ''}</Text>
          {urunler.map(({ o, zamani }) => (
            <Urun key={o.id} o={o} zamani={zamani} bugun={bugun} gunYaz={gunYaz} indirimde={kampanyalar.some((k) => o.magaza && ayniMagaza(k.magaza, magazaAdi(o.magaza)) && kampanyaDurumu(k, bugun) === 'basladi')} />
          ))}
          <Pressable accessibilityRole="link" onPress={() => router.push('/yakisir')} style={[st.bag, { marginTop: 8 }]}><Etiket boyut={10} renk={renk.vurgu}>{t.indirim.urunEkle}</Etiket></Pressable>
        </View>

        {oburleri.length ? (
          <View>
            <Etiket renk={renk.vurgu}>{t.indirim.oburleri}</Etiket>
            {oburleri.map(kampanyaCiz)}
          </View>
        ) : null}
      </GecisScroll>
    </KaydirmaliGecis>
  );
}

function Urun({ o, zamani, bugun, gunYaz, indirimde }: { o: ListeOgesi; zamani: boolean; bugun: string; gunYaz: (g: string) => string; indirimde: boolean }) {
  const { t, dil } = useDil();
  const [metin, setMetin] = useState('');
  const f = fiyatOzeti(o.fiyatlar);
  const tl = fiyatOku(metin);
  const ad = o.parca ? ihtiyacAdi(o.parca, dil) : (o.ad ?? '');
  const kaydet = () => {
    if (!tl) return;
    bakimDegistir((v) => ({ ...v, liste: v.liste.map((x) => (x.id === o.id ? { ...x, fiyatlar: fiyatYaz(x.fiyatlar, tl, bugun) } : x)) }));
    setMetin('');
  };
  const degisim = !f || f.ilk === f.son ? '' : f.fark < 0 ? t.indirim.dustu(para(-f.fark, dil), f.yuzde) : f.fark > 0 ? t.indirim.artti(para(f.fark, dil), f.yuzde) : t.indirim.ayni;
  return (
    <View style={st.satir}>
      <View style={st.ust}>
        <Text style={[st.ad, { flex: 1 }]}>{ad}</Text>
        {f ? <Text style={st.fiyat}>{para(f.son.tl, dil)}</Text> : null}
      </View>
      <Text numberOfLines={2} style={st.not}>{[o.magaza, o.parca ? o.ad : ''].filter(Boolean).join(' · ')}</Text>
      {degisim ? <Text style={[st.metin, f!.fark < 0 && { color: renk.vurgu, fontFamily: yazi.govdeYari }]}>{`${degisim}${f!.enUcuz ? ` ${t.indirim.enUcuz}` : ''}`}</Text> : null}
      {f ? <Text style={st.not}>{t.indirim.sonBakis(gunYaz(f.son.gun))}</Text> : null}
      {indirimde ? <Text style={[st.not, { color: renk.vurgu }]}>{t.indirim.magazadaVar(magazaAdi(o.magaza ?? ''))}</Text> : null}
      <Buton yazi={zamani ? t.indirim.bak : t.indirim.yineBak} tur={zamani ? 'ana' : 'ikincil'} onPress={() => Linking.openURL(o.adres!)} />
      <View style={st.yazSatir}>
        <TextInput value={metin} onChangeText={(m) => setMetin(m.replace(/[^\d.,]/g, '').slice(0, 10))} onSubmitEditing={kaydet} placeholder={t.indirim.kacTl} placeholderTextColor={renk.soluk} inputMode="decimal" returnKeyType="done" style={st.girdi} accessibilityLabel={`${ad}: ${t.indirim.kacTl}`} />
        <Pressable accessibilityRole="button" accessibilityLabel={`${ad}: ${t.indirim.kaydet}`} accessibilityState={{ disabled: !tl }} disabled={!tl} onPress={kaydet} style={st.kaydet}><Etiket renk={tl ? renk.vurgu : renk.soluk}>{t.indirim.kaydet}</Etiket></Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, gap: 30 },
  baslik: { fontFamily: yazi.serif, fontSize: 40, lineHeight: 44, color: renk.metin, letterSpacing: -0.4 },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  metin: { fontFamily: yazi.govde, fontSize: 14, lineHeight: 21, color: renk.metin },
  satir: { paddingVertical: 16, gap: 8, borderBottomWidth: 1, borderBottomColor: renk.cizgi },
  ust: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  ad: { fontFamily: yazi.serif, fontSize: 23, lineHeight: 27, color: renk.metin },
  fiyat: { fontFamily: yazi.govdeYari, fontSize: 17, color: renk.metin },
  baglar: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 22 },
  bag: { alignSelf: 'flex-start', minHeight: 36, justifyContent: 'center' },
  yazSatir: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  girdi: { flex: 1, minWidth: 0, minHeight: 44, borderBottomWidth: 1, borderBottomColor: renk.cizgiAcik, borderRadius: kose.buton, color: renk.metin, fontFamily: yazi.govde, fontSize: 16 },
  kaydet: { minHeight: 44, paddingHorizontal: 8, justifyContent: 'center' },
});
