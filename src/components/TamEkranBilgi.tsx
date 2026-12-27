// Tam ekran görselin altındaki bilgi: ad ve sıra hep durur, kullanım ipuçları birkaç saniye sonra kalkar.
// Fotoğraf açık renk olabilir; yazılar bu yüzden koyu bir zeminde durur.
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ustuZemin, renk, yazi } from '@/theme';

const IPUCU_MS = 5000;

export function TamEkranBilgi({ ad, sayac, ipuclari, alt }: { ad?: string; sayac?: string; ipuclari: string[]; alt: number }) {
  const [ipucu, setIpucu] = useState(true);
  useEffect(() => {
    const z = setTimeout(() => setIpucu(false), IPUCU_MS);
    return () => clearTimeout(z);
  }, []);
  return (
    <View style={[st.kap, { bottom: alt }]} pointerEvents="none">
      <View style={st.kutu}>
        {ad ? <Text style={st.ad}>{ad}</Text> : null}
        {sayac ? <Text style={st.yazi}>{sayac}</Text> : null}
        {ipucu ? ipuclari.map((x) => <Text key={x} style={st.yazi}>{x}</Text>) : null}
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
