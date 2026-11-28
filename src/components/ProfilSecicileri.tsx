// İlk açılış akışı ve Profil'de ortak seçiciler: tarz kartları ve şehir arama.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useDil } from '@/i18n';
import { sehirAra } from '@/lib/hava';
import { TARZLAR, type Sehir, type TarzTercihi } from '@/lib/profil';
import { kose, renk, yazi } from '@/theme';
import { Etiket } from './Ortak';
import { Simge } from './Simge';

export function TarzSecici({ secili, onDegis }: { secili: TarzTercihi[]; onDegis: (t: TarzTercihi[]) => void }) {
  const { t } = useDil();
  return (
    <View style={st.izgara}>
      {TARZLAR.map((x) => {
        const sec = secili.includes(x);
        return (
          <Pressable
            key={x}
            accessibilityRole="button"
            accessibilityState={{ selected: sec }}
            accessibilityLabel={t.tarz.ad[x]}
            onPress={() => {
              if (sec) onDegis(secili.filter((y) => y !== x));
              else onDegis([...(secili.length >= 3 ? secili.slice(1) : secili), x]); // en fazla 3: en eskisi çıkar
            }}
            style={({ pressed }) => [st.kart, sec && st.kartSecili, { opacity: pressed ? 0.8 : 1 }]}
          >
            <Text style={[st.kartAd, sec && { color: renk.vurgu }]}>{t.tarz.ad[x]}</Text>
            <Text style={st.kartMetin}>{t.tarz.aciklama[x]}</Text>
            {sec ? (
              <View style={st.tik}>
                <Simge ad="tik" boyut={10} renk={renk.zemin} kalinlik={2.4} />
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function SehirSecici({ secili, onSec }: { secili: Sehir | null; onSec: (s: Sehir | null) => void }) {
  const { t, dil } = useDil();
  const [arama, setArama] = useState('');
  const [sonuc, setSonuc] = useState<{ q: string; liste: Sehir[]; hata: boolean } | null>(null);
  const q = arama.trim();

  useEffect(() => {
    if (q.length < 2) return;
    const zaman = setTimeout(() => {
      sehirAra(q, dil)
        .then((liste) => setSonuc({ q, liste, hata: false }))
        .catch(() => setSonuc({ q, liste: [], hata: true }));
    }, 350);
    return () => clearTimeout(zaman);
  }, [q, dil]);

  const gorunen = q.length >= 2 && sonuc?.q === q ? sonuc : null;
  const araniyor = q.length >= 2 && !gorunen;

  return (
    <View style={{ gap: 12 }}>
      {secili ? (
        <View style={st.secili}>
          <Simge ad="tik" boyut={14} renk={renk.vurgu} kalinlik={2} />
          <View style={{ flex: 1 }}>
            <Text style={st.seciliAd}>{secili.ad}</Text>
            {secili.bolge ? <Text style={st.bolge}>{secili.bolge}</Text> : null}
          </View>
          <Pressable accessibilityRole="button" onPress={() => onSec(null)} hitSlop={8}>
            <Etiket renk={renk.vurgu}>{t.sehir.kaldir}</Etiket>
          </Pressable>
        </View>
      ) : null}
      <View style={st.aramaKap}>
        <Simge ad="ara" boyut={16} renk={renk.soluk} />
        <TextInput
          value={arama}
          onChangeText={setArama}
          placeholder={secili ? t.sehir.degistir : t.sehir.ara}
          placeholderTextColor={renk.soluk}
          style={st.arama}
          autoCorrect={false}
          accessibilityLabel={t.sehir.ara}
        />
        {araniyor ? <ActivityIndicator size="small" color={renk.vurgu} /> : null}
      </View>
      {gorunen?.hata ? <Text style={st.bilgi}>{t.sehir.hata}</Text> : null}
      {gorunen && !gorunen.hata && gorunen.liste.length === 0 ? <Text style={st.bilgi}>{t.sehir.sonucYok}</Text> : null}
      {gorunen?.liste.map((s) => (
        <Pressable
          key={`${s.enlem},${s.boylam}`}
          accessibilityRole="button"
          onPress={() => {
            onSec(s);
            setArama('');
          }}
          style={({ pressed }) => [st.sonuc, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Text style={st.sonucAd}>{s.ad}</Text>
          {s.bolge ? <Text style={st.bolge}>{s.bolge}</Text> : null}
        </Pressable>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  izgara: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kart: {
    width: '48%',
    flexGrow: 1,
    minHeight: 92,
    padding: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: renk.cizgi,
    borderRadius: kose.kart,
  },
  kartSecili: { borderColor: renk.vurgu, backgroundColor: 'rgba(201,169,110,0.08)' },
  kartAd: { fontFamily: yazi.serif, fontSize: 24, color: renk.metin },
  kartMetin: { fontFamily: yazi.govde, fontSize: 12, lineHeight: 17, color: renk.ikincil },
  tik: { position: 'absolute', top: 10, right: 10, width: 18, height: 18, borderRadius: 9, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  secili: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: renk.cizgi },
  seciliAd: { fontFamily: yazi.serif, fontSize: 24, color: renk.metin },
  bolge: { fontFamily: yazi.govde, fontSize: 12, color: renk.ikincil },
  aramaKap: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, borderBottomWidth: 1, borderBottomColor: renk.cizgiAcik },
  arama: { flex: 1, color: renk.metin, fontFamily: yazi.govde, fontSize: 15, height: 48 },
  bilgi: { fontFamily: yazi.govde, fontSize: 13, color: renk.ikincil },
  sonuc: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: renk.cizgi, gap: 2 },
  sonucAd: { fontFamily: yazi.govdeOrta, fontSize: 15, color: renk.metin },
});
