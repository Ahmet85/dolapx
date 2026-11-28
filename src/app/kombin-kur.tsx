// Kendi kombinini kur (ya da kayıtlı kombini düzenle): parçalara dokun, kolaj canlı oluşsun, kaydet.
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KombinKolaj } from '@/components/KombinKolaj';
import { Buton, Etiket, YuvarlakButon } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { useDil } from '@/i18n';
import { fotoAdresi } from '@/lib/fotoDepo';
import { useGardirop, type Parca } from '@/lib/gardirop';
import { geriDon } from '@/lib/gezinti';
import { kombinOgeleri, useKombinler } from '@/lib/kombinler';
import { AKSESUAR_ROLLERI, rolu, type Rol } from '@/lib/tarz';
import { renk, urunGolgesi, yazi } from '@/theme';

// Seçim grupları: aynı gruptan tek parça seçilir (aksesuarlarda en fazla 3)
const GRUPLAR: { id: string; roller: Rol[] }[] = [
  { id: 'ust', roller: ['ust'] },
  { id: 'alt', roller: ['alt'] },
  { id: 'tek', roller: ['tek', 'takim'] },
  { id: 'dis', roller: ['dis'] },
  { id: 'ayakkabi', roller: ['ayakkabi'] },
  { id: 'aksesuar', roller: AKSESUAR_ROLLERI },
];
const grubu = (rol: Rol) => GRUPLAR.find((g) => g.roller.includes(rol))!.id;

// Düzenlemede form, kayıtlar depodan yüklendikten sonra kurulur.
export default function KombinKurEkrani() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { hazir: parcaHazir } = useGardirop();
  const { hazir } = useKombinler();
  if (id && !(hazir && parcaHazir)) return <View style={st.ekran} />;
  return <KombinKur key={id ?? 'yeni'} id={id} />;
}

function KombinKur({ id }: { id?: string }) {
  const { t } = useDil();
  const { parcalar } = useGardirop();
  const { kombinler, kaydet, guncelle } = useKombinler();
  const { top, bottom } = useSafeAreaInsets();
  const mevcut = kombinler.find((k) => k.id === id);

  const [secili, setSecili] = useState<string[]>(() => mevcut?.parcaIdler.filter((pid) => parcalar.some((p) => p.id === pid)) ?? []);
  const [ad, setAd] = useState(mevcut?.ad ?? '');

  const gruplar = useMemo(
    () =>
      GRUPLAR.map((g) => ({ ...g, parcalar: parcalar.filter((p) => g.roller.includes(rolu(p))) })).filter((g) => g.parcalar.length > 0),
    [parcalar],
  );
  const ogeler = kombinOgeleri({ parcaIdler: secili }, parcalar);

  function dokun(p: Parca) {
    setSecili((once) => {
      if (once.includes(p.id)) return once.filter((x) => x !== p.id);
      const g = grubu(rolu(p));
      const rolOf = (pid: string) => {
        const x = parcalar.find((y) => y.id === pid);
        return x ? grubu(rolu(x)) : '';
      };
      let yeni = once;
      if (g === 'aksesuar') {
        const aksesuarlar = yeni.filter((x) => rolOf(x) === 'aksesuar');
        if (aksesuarlar.length >= 3) yeni = yeni.filter((x) => x !== aksesuarlar[0]); // en eskisi çıkar
      } else {
        yeni = yeni.filter((x) => rolOf(x) !== g);
        // Elbise/takım ile üst+alt birlikte olmaz
        if (g === 'tek') yeni = yeni.filter((x) => rolOf(x) !== 'ust' && rolOf(x) !== 'alt');
        if (g === 'ust' || g === 'alt') yeni = yeni.filter((x) => rolOf(x) !== 'tek');
      }
      return [...yeni, p.id];
    });
  }

  function kaydetVeKapat() {
    const temizAd = ad.trim() || `${t.kombin.varsayilanAd} ${kombinler.length + (mevcut ? 0 : 1)}`;
    if (mevcut) guncelle(mevcut.id, { parcaIdler: secili, ad: temizAd });
    else kaydet({ parcaIdler: secili, ad: temizAd, kaynak: 'elle' });
    geriDon();
  }

  return (
    <KeyboardAvoidingView style={st.ekran} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: top + 12, paddingBottom: 24, gap: 22 }}>
        <View style={st.ustSatir}>
          <YuvarlakButon etiket={t.kombin.vazgec} onPress={() => geriDon()}>
            <Simge ad="kapat" boyut={16} />
          </YuvarlakButon>
          <Etiket renk={renk.vurgu}>{mevcut ? t.kombin.duzenleBaslik : t.kombin.yeniBaslik}</Etiket>
          <View style={{ width: 44 }} />
        </View>

        <View style={{ paddingHorizontal: 16 }}>
          <KombinKolaj ogeler={ogeler} yukseklik={320} />
          {ogeler.length === 0 ? <Text style={st.ipucu}>{t.kombin.secimYok}</Text> : null}
        </View>

        <View style={{ paddingHorizontal: 24 }}>
          <TextInput
            value={ad}
            onChangeText={setAd}
            placeholder={t.kombin.adYer}
            placeholderTextColor={renk.bosNokta}
            style={st.adGirdi}
            accessibilityLabel={t.kombin.adYer}
          />
        </View>

        {gruplar.map((g) => (
          <View key={g.id} style={{ gap: 10 }}>
            <Etiket style={{ paddingHorizontal: 24 }}>{t.kombin.rolAd[g.id]}</Etiket>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.serit}>
              {g.parcalar.map((p) => {
                const sec = secili.includes(p.id);
                return (
                  <Pressable
                    key={p.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: sec }}
                    accessibilityLabel={p.ad}
                    onPress={() => dokun(p)}
                    style={({ pressed }) => [st.karo, sec && st.karoSecili, { opacity: pressed ? 0.8 : p.durum === 'temizlemede' ? 0.5 : 1 }]}
                  >
                    <Image source={{ uri: fotoAdresi(p.foto) }} style={st.karoFoto} contentFit="contain" />
                    <Text style={[st.karoAd, sec && { color: renk.vurgu }]} numberOfLines={1}>{p.ad}</Text>
                    {sec ? (
                      <View style={st.tik}>
                        <Simge ad="tik" boyut={10} renk={renk.zemin} kalinlik={2.4} />
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ))}
      </ScrollView>

      <View style={[st.butonlar, { paddingBottom: bottom + 16 }]}>
        <Buton yazi={t.kombin.vazgec} tur="ikincil" onPress={() => geriDon()} style={{ flex: 1 }} />
        <Buton yazi={mevcut ? t.kombin.guncelle : t.kombin.kaydet} onPress={kaydetVeKapat} devreDisi={secili.length < 2} style={{ flex: 1.5 }} />
      </View>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  ustSatir: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  ipucu: { position: 'absolute', alignSelf: 'center', top: '46%', fontFamily: yazi.govde, fontSize: 13, color: renk.ikincil },
  adGirdi: { fontFamily: yazi.serif, fontSize: 30, lineHeight: 36, color: renk.metin, padding: 0, borderBottomWidth: 1, borderBottomColor: renk.cizgi, paddingBottom: 8 },
  serit: { paddingHorizontal: 24, gap: 10 },
  karo: { width: 96, gap: 6, padding: 6, borderWidth: 1, borderColor: renk.cizgi, borderRadius: 4 },
  karoSecili: { borderColor: renk.vurgu, backgroundColor: 'rgba(201,169,110,0.08)' },
  karoFoto: { width: '100%', height: 84, ...urunGolgesi(4, 6, 0.5) },
  karoAd: { fontFamily: yazi.govdeOrta, fontSize: 11, color: renk.metin },
  tik: { position: 'absolute', top: 6, right: 6, width: 18, height: 18, borderRadius: 9, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  butonlar: { flexDirection: 'row', gap: 12, paddingHorizontal: 24, paddingTop: 12, borderTopWidth: 1, borderTopColor: renk.cizgi, backgroundColor: renk.zemin },
});
