// 👎 alan kombinin yerine gelen bölüm: "Neden beğenmedin?" Her dokunuş hemen kaydedilir; nedensiz de geçilebilir.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDil } from '@/i18n';
import { useKombinler } from '@/lib/kombinler';
import type { EtkinlikId, HavaId, KombinOgesi } from '@/lib/tarz';
import { NEDEN_TURLERI, nedenDegistir, type BegenmemeNedeni } from '@/lib/zevk';
import { renk, yazi } from '@/theme';
import { Buton, Cip, Etiket } from './Ortak';

export function NedenBegenmedin({ anahtar, ogeler, etkinlik, hava, tamamYazi, onTamam, onGeriAl }: {
  anahtar: string;
  ogeler: KombinOgesi[];
  etkinlik: EtkinlikId;
  hava: HavaId;
  tamamYazi: string;
  onTamam: () => void;
  onGeriAl: () => void;
}) {
  const { t } = useDil();
  const { nedenler, nedenYaz, begenmeGeriAl } = useKombinler();
  const n: BegenmemeNedeni = nedenler[anahtar] ?? { turler: [], etkinlik, hava };
  const secilen = n.parcalar ?? [];
  const parcaSec = (id: string) => nedenYaz(anahtar, { ...n, parcalar: secilen.includes(id) ? secilen.filter((x) => x !== id) : [...secilen, id] });
  const parcaBekliyor = n.turler.includes('parca') && !secilen.length;
  return (
    <View style={st.kutu}>
      <Text style={st.baslik}>{t.neden.baslik}</Text>
      <View style={st.cipler}>
        {NEDEN_TURLERI.map((x) => (
          <Cip key={x} yazi={t.neden.ad[x]} secili={n.turler.includes(x)} onPress={() => nedenYaz(anahtar, nedenDegistir(n, x))} />
        ))}
      </View>
      {n.turler.includes('parca') ? (
        <View style={{ gap: 10 }}>
          <Etiket boyut={10}>{t.neden.hangisi}</Etiket>
          <View style={st.cipler}>
            {ogeler.map((o) => (
              <Cip key={o.parca.id} yazi={o.parca.ad} secili={secilen.includes(o.parca.id)} onPress={() => parcaSec(o.parca.id)} />
            ))}
          </View>
        </View>
      ) : null}
      <Text style={st.not}>{n.turler.length && !parcaBekliyor ? t.neden.ogrendim : t.neden.not}</Text>
      <Buton yazi={tamamYazi} tur="ikincil" onPress={onTamam} />
      <Pressable
        accessibilityRole="button"
        hitSlop={8}
        style={st.geriAl}
        onPress={() => {
          begenmeGeriAl(anahtar);
          onGeriAl();
        }}
      >
        <Text style={st.geriAlYazi}>{t.neden.geriAl}</Text>
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  kutu: { gap: 14 },
  baslik: { fontFamily: yazi.serif, fontSize: 24, lineHeight: 30, color: renk.metin },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  geriAl: { alignSelf: 'center', paddingVertical: 6 },
  geriAlYazi: { fontFamily: yazi.govde, fontSize: 13, color: renk.soluk },
});
