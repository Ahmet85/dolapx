// Bakım: evdeki kişisel bakım ürünleri. Azalan ve biten kendiliğinden alışveriş listesine geçer.
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ListeButonu } from '@/components/ListeButonu';
import { Buton, Cip, Etiket } from '@/components/Ortak';
import { Simge } from '@/components/Simge';
import { APP_NAME } from '@/config';
import { useDil } from '@/i18n';
import { BAKIM_DURUMLARI, BAKIM_GRUPLARI, bakimGrubu, DIGER_GRUP, durumDegistir, kalanGun, profilinGruplari, profilinListesi, profilinUrunu, urunAdi, urunSil, UYARI_GUNU, type BakimUrunu } from '@/lib/bakim';
import { useBasaDonen } from '@/lib/basaDon';
import { bakimDegistir, useBakim, yeniKimlik } from '@/lib/bakimDurum';
import { gunAnahtari } from '@/lib/gardirop';
import { useProfil } from '@/lib/profil';
import { kose, renk, yazi } from '@/theme';

const SURELER = [30, 60, 90, 180];

export default function Bakim() {
  const { t, dil } = useDil();
  const veri = useBakim();
  const kaydirma = useBasaDonen<ScrollViewInstance>('bakim');
  const { hazir } = veri;
  const { cinsiyet } = useProfil();
  const urunler = veri.urunler.filter((u) => profilinUrunu(u, cinsiyet));
  const liste = profilinListesi(veri, cinsiyet);
  const ust = useSafeAreaInsets().top;
  const [ekleAcik, setEkleAcik] = useState(false);
  const [acikId, setAcikId] = useState<string | null>(null);
  const bugun = gunAnahtari(new Date());
  const bos = hazir && urunler.length === 0;
  const ekleme = ekleAcik || bos;
  const gruplar = [...BAKIM_GRUPLARI.map((g) => ({ id: g.id, ad: g.ad[dil] })), { id: DIGER_GRUP, ad: t.bakim.diger }]
    .map((g) => ({ ...g, urunler: urunler.filter((u) => bakimGrubu(u) === g.id) }))
    .filter((g) => g.urunler.length);

  return (
    <ScrollView ref={kaydirma} style={st.ekran} contentContainerStyle={[st.icerik, { paddingTop: ust + 16 }]} keyboardShouldPersistTaps="handled">
      <View style={st.ustSatir}>
        <Text style={st.logo}>{APP_NAME.toUpperCase()}</Text>
        <ListeButonu />
      </View>
      <View style={{ gap: 6 }}>
        <Text style={st.baslik}>{t.bakim.baslik}</Text>
        <Text style={st.not}>{urunler.length ? t.bakim.sayac(urunler.length, liste.filter((x) => x.bakimId).length) : t.bakim.bos}</Text>
      </View>

      {hazir && !bos ? <Buton yazi={ekleAcik ? t.bakim.ekleBitti : t.bakim.ekle} tur={ekleAcik ? 'ana' : 'ikincil'} onPress={() => setEkleAcik(!ekleAcik)} /> : null}
      {hazir && ekleme ? <EklemeAlani urunler={urunler} onIlk={() => setEkleAcik(true)} /> : null}

      {!ekleme
        ? gruplar.map((g) => (
            <View key={g.id} style={st.grup}>
              <Etiket renk={renk.vurgu}>{g.ad}</Etiket>
              {g.urunler.map((u) => (
                <UrunSatiri key={u.id} u={u} bugun={bugun} acik={acikId === u.id} onAc={() => setAcikId(acikId === u.id ? null : u.id)} />
              ))}
            </View>
          ))
        : null}
    </ScrollView>
  );
}

/** Türlere dokunarak hızlı ekleme: "Evde var" ya da "Almam lazım" (doğrudan listeye). */
function EklemeAlani({ urunler, onIlk }: { urunler: BakimUrunu[]; onIlk: () => void }) {
  const { t, dil } = useDil();
  const { cinsiyet, cinsiyetSec } = useProfil();
  const [lazim, setLazim] = useState(false);
  const [ad, setAd] = useState('');
  const [uyari, setUyari] = useState('');
  const onceki = useRef(new Map<string, BakimUrunu>()); // "Almam lazım"a geçmeden önceki hâli: vazgeçilirse geri gelir
  const ekle = (u: Pick<BakimUrunu, 'tur' | 'ad'>) => {
    onIlk();
    setUyari('');
    const id = yeniKimlik();
    bakimDegistir((v) => {
      const yeni = { ...v, urunler: [...v.urunler, { ...u, id, durum: 'var' as const }] };
      return lazim ? durumDegistir(yeni, id, 'bitti', gunAnahtari(new Date())) : yeni;
    });
  };
  // İki seçenek ayrı ayrı: "Evde var"da olanlar, "Almam lazım"da azalan ve bitenler seçili görünür
  const secili = (u?: BakimUrunu) => !!u && (u.durum === 'var') !== lazim;
  const urunBas = (u: BakimUrunu) => {
    setUyari('');
    const bugun = gunAnahtari(new Date());
    if (!secili(u)) {
      if (lazim) onceki.current.set(u.id, u);
      return bakimDegistir((v) => durumDegistir(v, u.id, lazim ? 'bitti' : 'var', bugun));
    }
    const eski = onceki.current.get(u.id);
    if (lazim && eski) {
      onceki.current.delete(u.id);
      return bakimDegistir((v) => {
        const y = durumDegistir(v, u.id, 'var', bugun);
        return { ...y, urunler: y.urunler.map((x) => (x.id === u.id ? eski : x)) };
      });
    }
    // İçine bilgi girilmiş ürün tek dokunuşla silinmez
    if (u.tur ? u.ad || u.acilis || u.sure : u.acilis || u.sure) return setUyari(t.bakim.silinmez(urunAdi(u, dil)));
    bakimDegistir((v) => urunSil(v, u.id));
  };
  const turBas = (tur: string) => {
    const u = urunler.find((x) => x.tur === tur);
    if (u) urunBas(u);
    else ekle({ tur });
  };
  const elleEkle = () => {
    const m = ad.trim();
    if (!m) return;
    ekle({ ad: m });
    setAd('');
  };

  const elleler = urunler.filter((u) => !u.tur);

  return (
    <View style={{ gap: 22 }}>
      <View style={st.cipler}>
        <Cip yazi={t.bakim.evdeVar} secili={!lazim} onPress={() => { setLazim(false); setUyari(''); }} />
        <Cip yazi={t.bakim.almamLazim} secili={lazim} onPress={() => { setLazim(true); setUyari(''); }} />
      </View>
      <Text style={st.not}>{lazim ? t.bakim.lazimNot : t.bakim.varNot}</Text>
      {uyari ? <Text style={[st.not, { color: renk.vurgu }]}>{uyari}</Text> : null}
      {cinsiyet ? null : (
        <View style={{ gap: 10 }}>
          <Text style={st.not}>{t.bakim.kiminIcin}</Text>
          <View style={st.cipler}>
            <Cip yazi={t.profil.kadin} secili={false} onPress={() => cinsiyetSec('kadin')} />
            <Cip yazi={t.profil.erkek} secili={false} onPress={() => cinsiyetSec('erkek')} />
          </View>
        </View>
      )}
      {profilinGruplari(cinsiyet).map((g) => (
        <View key={g.id} style={{ gap: 10 }}>
          <Etiket>{g.ad[dil]}</Etiket>
          <View style={st.cipler}>
            {g.turler.map((x) => (
              <Cip key={x.id} yazi={x.ad[dil]} secili={secili(urunler.find((u) => u.tur === x.id))} onPress={() => turBas(x.id)} />
            ))}
          </View>
        </View>
      ))}
      <View style={{ gap: 10 }}>
        <Etiket>{t.bakim.diger}</Etiket>
        {elleler.length ? <View style={st.cipler}>{elleler.map((u) => <Cip key={u.id} yazi={u.ad ?? ''} secili={secili(u)} onPress={() => urunBas(u)} />)}</View> : null}
        <View style={st.yazSatir}>
          <TextInput value={ad} onChangeText={setAd} onSubmitEditing={elleEkle} placeholder={t.bakim.elleYer} placeholderTextColor={renk.soluk} style={st.girdi} returnKeyType="done" accessibilityLabel={t.bakim.elleYer} />
          <Pressable accessibilityRole="button" accessibilityLabel={t.bakim.elleEkle} onPress={elleEkle} style={st.artiButon}>
            <Simge ad="arti" boyut={18} renk={ad.trim() ? renk.vurgu : renk.soluk} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function UrunSatiri({ u, bugun, acik, onAc }: { u: BakimUrunu; bugun: string; acik: boolean; onAc: () => void }) {
  const { t, dil } = useDil();
  const kalan = kalanGun(u, bugun);
  const guncelle = (d: Partial<BakimUrunu>) => bakimDegistir((v) => ({ ...v, urunler: v.urunler.map((x) => (x.id === u.id ? { ...x, ...d } : x)) }));
  const adi = urunAdi(u, dil);
  const altYazi = [u.tur ? u.ad : undefined, kalan === null ? undefined : kalan <= UYARI_GUNU ? t.bakim.bitiyor : t.bakim.kalan(kalan)].filter(Boolean).join(' · ');
  return (
    <View style={st.urun}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: acik }} accessibilityLabel={adi} onPress={onAc} style={st.urunUst}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={st.urunAd}>{adi}</Text>
          {altYazi ? <Text style={[st.not, kalan !== null && kalan <= UYARI_GUNU ? { color: renk.vurgu } : null]}>{altYazi}</Text> : null}
        </View>
        <View style={{ transform: [{ rotate: acik ? '90deg' : '-90deg' }] }}><Simge ad="geri" boyut={14} renk={renk.soluk} kalinlik={1.6} /></View>
      </Pressable>
      <View style={st.durumlar}>
        {BAKIM_DURUMLARI.map((d) => {
          const sec = u.durum === d;
          return (
            <Pressable
              key={d}
              accessibilityRole="button"
              accessibilityState={{ selected: sec }}
              accessibilityLabel={`${adi}: ${t.bakim.durum[d]}`}
              onPress={() => bakimDegistir((v) => durumDegistir(v, u.id, d, bugun))}
              style={[st.durum, sec && (d === 'var' ? st.durumVar : st.durumEksik)]}
            >
              <Text style={[st.durumYazi, sec && { color: d === 'var' ? renk.metin : renk.zemin }]}>{t.bakim.durum[d]}</Text>
            </Pressable>
          );
        })}
      </View>
      {acik ? (
        <View style={st.ayrinti}>
          <TextInput defaultValue={u.ad} onChangeText={(m) => guncelle({ ad: m.trim() || (u.tur ? undefined : u.ad) })} placeholder={t.bakim.markaYer} placeholderTextColor={renk.soluk} style={st.girdi} accessibilityLabel={t.bakim.markaYer} />
          <View style={st.cipler}>
            <Cip yazi={u.acilis ? t.bakim.acildi(u.acilis.split('-').reverse().join('.')) : t.bakim.bugunActim} secili={!!u.acilis} onPress={() => guncelle({ acilis: u.acilis === bugun ? undefined : bugun })} />
          </View>
          <Text style={st.not}>{t.bakim.sureSor}</Text>
          <View style={st.cipler}>
            {SURELER.map((s) => (
              <Cip key={s} yazi={t.bakim.ay(s / 30)} secili={u.sure === s} onPress={() => guncelle({ sure: u.sure === s ? undefined : s })} />
            ))}
            {u.sure && !SURELER.includes(u.sure) ? <Cip yazi={t.bakim.ogrenilen(u.sure)} secili onPress={() => guncelle({ sure: undefined })} /> : null}
          </View>
          <Pressable accessibilityRole="button" onPress={() => bakimDegistir((v) => urunSil(v, u.id))} style={st.sil}>
            <Simge ad="cop" boyut={14} renk={renk.ikincil} />
            <Etiket boyut={10}>{t.bakim.sil}</Etiket>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: 24, paddingBottom: 60, gap: 24 },
  ustSatir: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  logo: { fontFamily: yazi.serifKalin, fontSize: 20, letterSpacing: 6.4, color: renk.vurgu },
  baslik: { fontFamily: yazi.serif, fontSize: 46, lineHeight: 50, color: renk.metin, letterSpacing: -0.4 },
  not: { fontFamily: yazi.govde, fontSize: 13, lineHeight: 19, color: renk.ikincil },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  grup: { gap: 4 },
  urun: { paddingVertical: 14, gap: 12, borderBottomWidth: 1, borderBottomColor: renk.cizgi },
  urunUst: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 36 },
  urunAd: { fontFamily: yazi.serif, fontSize: 22, lineHeight: 26, color: renk.metin },
  durumlar: { flexDirection: 'row', borderWidth: 1, borderColor: renk.cizgi, borderRadius: kose.buton, overflow: 'hidden' },
  durum: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  durumVar: { backgroundColor: renk.cizgiAcik },
  durumEksik: { backgroundColor: renk.vurgu },
  durumYazi: { fontFamily: yazi.govdeOrta, fontSize: 13, color: renk.ikincil },
  ayrinti: { gap: 14, paddingTop: 2 },
  yazSatir: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  girdi: { flex: 1, minHeight: 44, borderBottomWidth: 1, borderBottomColor: renk.cizgiAcik, color: renk.metin, fontFamily: yazi.govde, fontSize: 16 },
  artiButon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  sil: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36, alignSelf: 'flex-start' },
});
