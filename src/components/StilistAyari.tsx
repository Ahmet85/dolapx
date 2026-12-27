// Profil > Yapay zekâ stilist: Worker adresi ve kişisel erişim kodu (yalnız bu cihazda saklanır).
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Buton, Etiket } from '@/components/Ortak';
import { useDil } from '@/i18n';
import { stilistAyariOku, stilistAyariYaz, stilistiDene } from '@/lib/stilist';
import { renk, yazi } from '@/theme';

/** Kopyalarken karışan tırnak, ` ve boşlukları atar. */
const temizle = (v: string) => v.replace(/[\s`'"‘’“”´]/g, '');

export function StilistAyari() {
  const { t } = useDil();
  const [adres, setAdres] = useState('');
  const [kod, setKod] = useState('');
  const [bagli, setBagli] = useState(false);
  const [deneniyor, setDeneniyor] = useState(false);
  const [sonuc, setSonuc] = useState('');
  const [oldu, setOldu] = useState(false);
  const [acik, setAcik] = useState(false); // bağlandıktan sonra adres ve kod katlı durur

  useEffect(() => {
    stilistAyariOku().then((a) => {
      if (!a) return;
      setAdres(a.adres);
      setKod(a.kod);
      setBagli(true);
    });
  }, []);

  async function kaydet() {
    const a = { adres: temizle(adres).replace(/\/+$/, ''), kod: temizle(kod) };
    setAdres(a.adres);
    setKod(a.kod);
    Keyboard.dismiss(); // telefonda sonuç klavyenin arkasında kalmasın
    setOldu(false);
    if (!/^https:\/\/\S+$/.test(a.adres) || a.kod.length < 8) return setSonuc(t.stilist.eksik);
    setDeneniyor(true);
    setSonuc('');
    const d = await stilistiDene(a);
    setDeneniyor(false);
    setSonuc(t.stilist.sonuc[d]);
    setOldu(d === 'tamam');
    if (d === 'tamam' || d === 'anahtar') {
      await stilistAyariYaz(a);
      setBagli(true);
      setAcik(true); // sonuç yazısı görünür kalsın
    }
  }

  async function kaldir() {
    await stilistAyariYaz(null);
    setAdres('');
    setKod('');
    setBagli(false);
    setOldu(false);
    setSonuc(t.stilist.kaldirildi);
  }

  return (
    <View style={st.bolum}>
      <Etiket>{t.stilist.etiket}</Etiket>
      <Text style={st.not}>{bagli ? t.stilist.bagli : t.stilist.aciklama}</Text>
      {bagli ? (
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: acik }} onPress={() => setAcik(!acik)} hitSlop={8} style={{ alignSelf: 'flex-start' }}>
          <Etiket renk={renk.vurgu}>{acik ? t.stilist.gizle : t.stilist.ayarlar}</Etiket>
        </Pressable>
      ) : null}
      {acik || !bagli ? <>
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
      {sonuc ? (
        <View style={[st.sonuc, oldu && { borderColor: renk.vurgu }]} accessibilityLiveRegion="polite">
          <Text style={st.sonucYazi}>{oldu ? `✓ ${sonuc}` : sonuc}</Text>
        </View>
      ) : null}
      <Buton yazi={deneniyor ? t.stilist.deneniyor : t.stilist.kaydet} onPress={kaydet} devreDisi={deneniyor} />
      {bagli ? <Buton yazi={t.stilist.kaldir} tur="ikincil" onPress={kaldir} /> : null}
      <Text style={st.not}>{t.stilist.guvenlik}</Text>
      </> : null}
    </View>
  );
}

const st = StyleSheet.create({
  bolum: { gap: 12, paddingTop: 18, borderTopWidth: 1, borderTopColor: renk.cizgi },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  sonuc: { borderWidth: 1, borderColor: renk.metin, padding: 12 },
  sonucYazi: { fontFamily: yazi.govde, fontSize: 15, lineHeight: 21, color: renk.metin },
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
