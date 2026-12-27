// Tam ekran görselin üstündeki yazılar: açılınca ve görünüm değişince birkaç saniye durur, sonra kalkar;
// görsel büyütülünce hemen gizlenir. Fotoğraf açık renk olabilir; yazılar bu yüzden koyu bir zeminde durur.
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ustuZemin, renk, yazi } from '@/theme';

const YAZI_MS = 3000;

/** Yazılar şu an görünsün mü? anahtar: ekrandaki görünüm (değişince yazılar yeniden belirir). */
export function useGeciciYazi(anahtar: string, buyuk: boolean) {
  const [biten, setBiten] = useState<string | null>(null);
  useEffect(() => {
    const z = setTimeout(() => setBiten(anahtar), YAZI_MS);
    return () => clearTimeout(z);
  }, [anahtar]);
  return !buyuk && biten !== anahtar;
}

export function TamEkranBilgi({ ad, sayac, ipuclari, alt }: { ad?: string; sayac?: string; ipuclari: string[]; alt: number }) {
  return (
    <View style={[st.kap, { bottom: alt }]} pointerEvents="none">
      <View style={st.kutu}>
        {ad ? <Text style={st.ad}>{ad}</Text> : null}
        {sayac ? <Text style={st.yazi}>{sayac}</Text> : null}
        {ipuclari.map((x) => <Text key={x} style={st.yazi}>{x}</Text>)}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  kap: { position: 'absolute', left: 12, right: 12, alignItems: 'center' },
  kutu: { alignItems: 'center', gap: 3, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 4, backgroundColor: ustuZemin },
  ad: { fontFamily: yazi.serifItalik, fontSize: 22, lineHeight: 26, color: renk.metin, textAlign: 'center' },
  yazi: { fontFamily: yazi.govde, fontSize: 12, lineHeight: 17, color: renk.metin, textAlign: 'center' },
});
