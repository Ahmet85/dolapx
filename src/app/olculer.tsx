// Beden ölçüleri: yazılan ölçüden her tür için beden hesaplanır; bilinen beden yazılırsa o geçerlidir.
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GecisScroll, KaydirmaliGecis } from '@/components/KaydirmaliGecis';
import { Cip, Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { geriDon } from '@/lib/gezinti';
import { ARALIK, bedenBul, bedenYazisi, BILINENLER, bilinenSade, olcuGecerli, OLCULER, type BilinenAdi, type OlcuAdi } from '@/lib/olcu';
import { useProfil } from '@/lib/profil';
import { renk, yazi } from '@/theme';

const ORNEKLER = [['ust', 'gomlek'], ['dis', 'blazer'], ['alt', 'pantolon'], ['alt', 'jean'], ['ayakkabi', 'bot']] as const;

export default function OlculerEkrani() {
  const { hazir } = useProfil();
  return hazir ? <Form /> : <View style={st.ekran} />;
}

function Form() {
  const { t, dil } = useDil();
  const o = t.olcu;
  const { olculer, cinsiyet, cinsiyetSec, guncelle } = useProfil();
  const { top, bottom } = useSafeAreaInsets();
  const [yazilan, setYazilan] = useState<Partial<Record<OlcuAdi, string>>>(() => Object.fromEntries(OLCULER.flatMap((a) => (olculer[a] ? [[a, String(olculer[a]).replace('.', dil === 'tr' ? ',' : '.')]] : []))));

  const olcuYaz = (ad: OlcuAdi, m: string) => {
    const metin = m.replace(/[^\d.,]/g, '').slice(0, 5);
    setYazilan((y) => ({ ...y, [ad]: metin }));
    const n = Number(metin.replace(',', '.'));
    guncelle({ olculer: { ...olculer, [ad]: metin && olcuGecerli(ad, n) ? n : undefined } });
  };
  const bilinenYaz = (ad: BilinenAdi, m: string) => guncelle({ olculer: { ...olculer, [ad]: bilinenSade(m) || undefined } });

  const sonuc = ORNEKLER.flatMap(([kategori, altKategori]) => {
    const b = bedenBul({ kategori, altKategori }, olculer, cinsiyet);
    return b ? [{ ad: o.sonucAd[altKategori], b }] : [];
  });
  const alanlar = OLCULER.filter((a) => a !== 'basen' || cinsiyet !== 'erkek');

  return (
    <KaydirmaliGecis onKapat={geriDon}>
      <GecisScroll style={st.ekran} contentContainerStyle={[st.icerik, { paddingTop: top + 12, paddingBottom: bottom + 40 }]} keyboardShouldPersistTaps="handled">
        <YuvarlakButon etiket={dil === 'tr' ? 'Geri' : 'Back'} onPress={() => geriDon()}>
          <Simge ad="geri" boyut={18} kalinlik={1.5} />
        </YuvarlakButon>
        <View style={{ gap: 10 }}>
          <Text style={st.baslik}>{o.baslik}</Text>
          <Text style={st.not}>{o.giris}</Text>
        </View>

        {!cinsiyet ? (
          <View style={{ gap: 12 }}>
            <Etiket renk={renk.vurgu}>{o.once}</Etiket>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Cip yazi={t.profil.kadin} secili={false} onPress={() => cinsiyetSec('kadin')} />
              <Cip yazi={t.profil.erkek} secili={false} onPress={() => cinsiyetSec('erkek')} />
            </View>
          </View>
        ) : null}

        <View>
          <Etiket renk={renk.vurgu}>{o.olculerin}</Etiket>
          {alanlar.map((a) => {
            const hatali = !!yazilan[a] && !olculer[a];
            return (
              <View key={a} style={st.satir}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={st.ad}>{o.ad[a]}</Text>
                  <Text style={[st.not, hatali && { color: renk.vurgu }]}>{hatali ? o.aralik(...ARALIK[a]) : o.nasil[a]}</Text>
                </View>
                <TextInput value={yazilan[a] ?? ''} onChangeText={(m) => olcuYaz(a, m)} inputMode="decimal" placeholder="–" placeholderTextColor={renk.soluk} style={st.girdi} accessibilityLabel={`${o.ad[a]} (cm)`} />
                <Text style={st.not}>cm</Text>
              </View>
            );
          })}
        </View>

        <View>
          <Etiket renk={renk.vurgu}>{o.bildigin}</Etiket>
          <Text style={[st.not, { marginTop: 8 }]}>{o.bildiginNot}</Text>
          {BILINENLER.map((a) => (
            <View key={a} style={st.satir}>
              <Text style={[st.ad, { flex: 1 }]}>{o.bilinenAd[a]}</Text>
              <TextInput value={olculer[a] ?? ''} onChangeText={(m) => bilinenYaz(a, m)} autoCapitalize="characters" autoCorrect={false} placeholder={o.bilinenYer[a]} placeholderTextColor={renk.soluk} style={st.girdi} accessibilityLabel={o.bilinenAd[a]} />
            </View>
          ))}
        </View>

        {sonuc.length ? (
          <View style={st.sonuc}>
            <Etiket renk={renk.vurgu}>{o.sonuc}</Etiket>
            {sonuc.map((s) => (
              <View key={s.ad} style={st.sonucSatir}>
                <Text style={st.not}>{s.ad}</Text>
                <Text style={st.beden}>{bedenYazisi(s.b)}</Text>
              </View>
            ))}
          </View>
        ) : null}
        <Text style={st.not}>{o.not}</Text>
      </GecisScroll>
    </KaydirmaliGecis>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, gap: 28 },
  baslik: { fontFamily: yazi.serif, fontSize: 40, lineHeight: 44, color: renk.metin, letterSpacing: -0.4 },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  satir: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: renk.cizgi },
  ad: { fontFamily: yazi.serif, fontSize: 21, lineHeight: 26, color: renk.metin },
  girdi: { width: 84, minHeight: 44, borderBottomWidth: 1, borderBottomColor: renk.cizgiAcik, color: renk.metin, fontFamily: yazi.govde, fontSize: 18, textAlign: 'center' },
  sonuc: { gap: 8, borderWidth: 1, borderColor: renk.cizgiAcik, padding: 18 },
  sonucSatir: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  beden: { fontFamily: yazi.serif, fontSize: 22, color: renk.metin },
});
