// Profil > Yapay zekâ stilist: Worker adresi ve kişisel erişim kodu (yalnız bu cihazda saklanır).
import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Buton, Etiket } from '@/components/Ortak';
import { useDil } from '@/i18n';
import { stilistAyariOku, stilistAyariYaz, stilistiDene } from '@/lib/stilist';
import { renk, yazi } from '@/theme';

export function StilistAyari() {
  const { t } = useDil();
  const [adres, setAdres] = useState('');
  const [kod, setKod] = useState('');
  const [bagli, setBagli] = useState(false);
  const [deneniyor, setDeneniyor] = useState(false);
  const [sonuc, setSonuc] = useState('');

  useEffect(() => {
    stilistAyariOku().then((a) => {
      if (!a) return;
      setAdres(a.adres);
      setKod(a.kod);
      setBagli(true);
    });
  }, []);

  async function kaydet() {
    if (!/^https:\/\/\S+$/.test(adres.trim()) || kod.trim().length < 8) return setSonuc(t.stilist.eksik);
    setDeneniyor(true);
    setSonuc('');
    const d = await stilistiDene({ adres, kod });
    setDeneniyor(false);
    setSonuc(t.stilist.sonuc[d]);
    if (d === 'tamam' || d === 'anahtar') {
      await stilistAyariYaz({ adres, kod });
      setBagli(true);
    }
  }

  async function kaldir() {
    await stilistAyariYaz(null);
    setAdres('');
    setKod('');
    setBagli(false);
    setSonuc(t.stilist.kaldirildi);
  }

  return (
    <View style={st.bolum}>
      <Etiket>{t.stilist.etiket}</Etiket>
      <Text style={st.not}>{bagli ? t.stilist.bagli : t.stilist.aciklama}</Text>
      <TextInput
        value={adres}
        onChangeText={setAdres}
        placeholder={t.stilist.adresYer}
        placeholderTextColor={renk.bosNokta}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        style={st.girdi}
        accessibilityLabel={t.stilist.adres}
      />
      <TextInput
        value={kod}
        onChangeText={setKod}
        placeholder={t.stilist.kodYer}
        placeholderTextColor={renk.bosNokta}
        autoCapitalize="none"
        autoCorrect={false}
        secureTextEntry
        style={st.girdi}
        accessibilityLabel={t.stilist.kod}
      />
      <Buton yazi={deneniyor ? t.stilist.deneniyor : t.stilist.kaydet} onPress={kaydet} devreDisi={deneniyor} />
      {bagli ? <Buton yazi={t.stilist.kaldir} tur="ikincil" onPress={kaldir} /> : null}
      {sonuc ? <Text style={[st.not, { color: renk.metin }]}>{sonuc}</Text> : null}
      <Text style={st.not}>{t.stilist.guvenlik}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  bolum: { gap: 12, paddingTop: 18, borderTopWidth: 1, borderTopColor: renk.cizgi },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  girdi: {
    fontFamily: yazi.govde,
    fontSize: 14,
    color: renk.metin,
    padding: 0,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: renk.cizgi,
  },
});
