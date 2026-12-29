// "Bugün kalan: 36 stilist isteği · 13 görsel". Stilist bağlı değilse ya da sayı bilinmiyorsa hiç görünmez.
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useDil } from '@/i18n';
import { hakTazele, useHak, yenilenmeSaati, type HakTuru } from '@/lib/hak';
import { stilistAyariOku } from '@/lib/stilist';
import { renk, yazi } from '@/theme';

export function KalanHak({ turler }: { turler: HakTuru[] }) {
  const { t } = useDil();
  const haklar = useHak();
  useFocusEffect(
    useCallback(() => {
      stilistAyariOku().then((a) => a && hakTazele(a));
    }, []),
  );
  const bilinen = turler.flatMap((x) => (haklar[x] === undefined ? [] : [{ x, n: haklar[x] }]));
  if (!bilinen.length) return null;
  const biten = bilinen.some(({ n }) => n === 0);
  return (
    <Text style={[st.yazi, biten && { color: renk.vurgu }]}>
      {`${t.hak.kalan}: ${bilinen.map(({ x, n }) => t.hak.ad[x](n)).join(' · ')}${biten ? `. ${t.hak.yenilenir(yenilenmeSaati())}` : ''}`}
    </Text>
  );
}

const st = StyleSheet.create({
  yazi: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil, textAlign: 'center' },
});
