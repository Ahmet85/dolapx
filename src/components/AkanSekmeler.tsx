// Gardırop kategori barı: Tümü'ndeyken kendiliğinden yavaşça ve sonsuz döngüyle akar (Yayın Kumandası'ndaki etiket şeridi gibi).
// Dokununca durur, elle iki yana kaydırılır, bırakınca biraz sonra kaldığı yerden akar. Kategori seçiliyken durur, seçili sekme ortada kalır.
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { renk, yazi } from '@/theme';

const HIZ = 0.03; // px/ms, saniyede yaklaşık 30 px
const ARA = 22;
const BEKLE = 2500; // dokunuştan sonra yeniden akmadan önce

interface Sekme { id: string; ad: string }

export function AkanSekmeler({ sekmeler, aktif, onSec }: { sekmeler: Sekme[]; aktif: string; onSec: (id: string) => void }) {
  const kaydirici = useRef<ComponentRef<typeof ScrollView>>(null);
  const [en, setEn] = useState(0);
  const [takim, setTakim] = useState(0); // sekmelerin bir takımının genişliği
  const tasiyor = en > 0 && takim + 48 > en + 4;
  const dongu = tasiyor ? takim + ARA : 0;
  const akar = aktif === 'tumu';

  useEffect(() => {
    if (Platform.OS !== 'web' || !dongu) return;
    const kutu = kaydirici.current?.getScrollableNode() as unknown as HTMLElement | undefined;
    if (!kutu) return;

    if (!akar) {
      // Seçili sekmeyi ortala; iki kopyadan yakın olanına git
      const secili = kutu.querySelector<HTMLElement>('[role=tab][aria-selected=true]');
      if (!secili) return;
      const orta = kutu.scrollLeft + secili.getBoundingClientRect().left - kutu.getBoundingClientRect().left + secili.offsetWidth / 2 - en / 2;
      const son = kutu.scrollWidth - en;
      const hedef = [orta, orta + dongu].filter((x) => x >= 0 && x <= son).sort((a, b) => Math.abs(a - kutu.scrollLeft) - Math.abs(b - kutu.scrollLeft))[0];
      kaydirici.current?.scrollTo({ x: hedef ?? Math.max(0, orta), y: 0, animated: true });
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let x = kutu.scrollLeft;
    let tutuluyor = false;
    let dur = Date.now() + BEKLE;
    let once = 0;
    const bas = () => { tutuluyor = true; };
    const birak = () => { tutuluyor = false; dur = Date.now() + BEKLE; };
    const ertele = () => { dur = Date.now() + BEKLE; };
    const saat = setInterval(() => {
      const simdi = Date.now();
      const gecen = once ? Math.min(100, simdi - once) : 0;
      once = simdi;
      if (tutuluyor || !kutu.offsetParent) return;
      // Parmak hızıyla hâlâ kayıyorsa bekle
      if (Math.abs(kutu.scrollLeft - x) > 2) { x = kutu.scrollLeft; dur = Math.max(dur, simdi + 800); return; }
      if (simdi < dur) return;
      x += gecen * HIZ;
      if (x >= dongu) x -= dongu;
      kutu.scrollLeft = x;
    }, 33);
    kutu.addEventListener('touchstart', bas, { passive: true });
    kutu.addEventListener('touchend', birak, { passive: true });
    kutu.addEventListener('touchcancel', birak, { passive: true });
    kutu.addEventListener('wheel', ertele, { passive: true });
    return () => {
      clearInterval(saat);
      kutu.removeEventListener('touchstart', bas);
      kutu.removeEventListener('touchend', birak);
      kutu.removeEventListener('touchcancel', birak);
      kutu.removeEventListener('wheel', ertele);
    };
  }, [dongu, en, akar, aktif]);

  const cizTakim = (kopya: boolean) => sekmeler.map((k) => {
    const sec = k.id === aktif;
    return (
      <Pressable
        key={k.id}
        accessibilityRole={kopya ? undefined : 'tab'}
        aria-selected={kopya ? undefined : sec}
        focusable={!kopya}
        onPress={() => onSec(k.id)}
        style={[st.sekme, { borderBottomColor: sec ? renk.vurgu : 'transparent' }]}
      >
        <Text style={[st.yazi, { color: sec ? renk.metin : renk.soluk }]}>{k.ad}</Text>
      </Pressable>
    );
  });

  return (
    <View style={st.cizgi} onLayout={(e) => setEn(e.nativeEvent.layout.width)}>
      <ScrollView ref={kaydirici} testID="akan-sekmeler" horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.icerik} accessibilityRole="tablist">
        <View style={st.takim} onLayout={(e) => setTakim(e.nativeEvent.layout.width)}>{cizTakim(false)}</View>
        {tasiyor && Platform.OS === 'web' ? <View style={st.takim} aria-hidden>{cizTakim(true)}</View> : null}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  cizgi: { borderBottomWidth: 1, borderBottomColor: renk.cizgi, marginTop: 24 },
  icerik: { paddingHorizontal: 24, gap: ARA },
  takim: { flexDirection: 'row', gap: ARA, flexShrink: 0 },
  sekme: { height: 44, justifyContent: 'center', borderBottomWidth: 1, marginBottom: -1 },
  yazi: { fontFamily: yazi.govdeYari, fontSize: 12, letterSpacing: 1.7 },
});
