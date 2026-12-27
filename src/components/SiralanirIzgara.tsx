// Gardırop ızgarası: karta basılı tutunca kart kalkar, parmağı izler; diğerleri yer açar, bırakınca yeni sıra bildirilir.
// Liste sürükleme boyunca değişmez (kartlar yalnız kaydırılır): dokunulan öğe ekrandan sökülürse iPhone parmağı kaybeder.
import { useEffect, useRef, useState, type ComponentRef, type ReactElement, type RefObject } from 'react';
import { Animated, Easing, FlatList, PanResponder, Platform, StyleSheet, View, type GestureResponderEvent, type ViewStyle } from 'react-native';
import type { Parca } from '@/lib/gardirop';
import { kose, renk } from '@/theme';
import { VitrinKart } from './VitrinKart';

type Gorunum = ComponentRef<typeof View>;

const BASILI_MS = 380;
const KENAR = 90; // listenin üst/alt kenarına bu kadar yaklaşınca liste kendi kayar

interface Kutu { x: number; y: number; w: number; h: number }
interface Suruk { id: string; gen: number; kaymalar: Record<string, { x: number; y: number }> }

interface Ozellikler {
  veri: Parca[];
  listeRef: RefObject<FlatList | null>;
  /** Yalnız kendi sıralamasında yer değiştirilebilir. */
  siralanir: boolean;
  onAc: (p: Parca) => void;
  onSirala: (idler: string[]) => void;
  ust?: ReactElement;
  bos: ReactElement;
  stil: ViewStyle;
}

function kur() {
  const konum = new Animated.ValueXY({ x: 0, y: 0 });
  const buyume = new Animated.Value(1);
  const kartlar = new Map<string, Gorunum>();
  const kutular = new Map<string, Kutu>(); // içerik koordinatında (kaydırmadan etkilenmez)
  const d = {
    idler: [] as string[],
    onSirala: (() => {}) as (idler: string[]) => void,
    goster: (() => {}) as (s: Suruk | null) => void,
    kaydir: (() => {}) as (y: number) => void,
    kap: null as Gorunum | null,
    kapKutu: { x: 0, y: 0, w: 0, h: 0 } as Kutu,
    scroll: 0,
    icerikYuk: 0,
    id: '', // sürüklenen; boşsa sürükleme yok
    hazir: false, // ölçüm bitti, kart kalktı
    yakalandi: false, // hareketi ızgara devraldı
    bas: { x: 0, y: 0 },
    parmak: { x: 0, y: 0 },
    ilk: { x: 0, y: 0 },
    nereye: 0,
    saat: undefined as ReturnType<typeof setInterval> | undefined,
    olcum: 0,
  };

  const olc = (bitince?: () => void) => {
    d.kap?.measureInWindow((x, y, w, h) => {
      d.kapKutu = { x, y, w, h };
      let kalan = kartlar.size;
      if (!kalan) bitince?.();
      kartlar.forEach((v, id) =>
        v.measureInWindow((kx, ky, kw, kh) => {
          if (kw) kutular.set(id, { x: kx - x, y: ky - y + d.scroll, w: kw, h: kh });
          if (--kalan === 0) bitince?.();
        }),
      );
    });
  };

  const yerlestir = (zorla = false) => {
    konum.setValue({ x: d.ilk.x + d.parmak.x - d.bas.x, y: d.ilk.y + d.parmak.y - d.bas.y });
    const px = d.parmak.x - d.kapKutu.x;
    const py = d.parmak.y - d.kapKutu.y + d.scroll;
    let enYakin = d.nereye;
    let enAz = Infinity;
    d.idler.forEach((id, i) => {
      const k = kutular.get(id);
      if (!k) return;
      const uzak = Math.hypot(px - k.x - k.w / 2, py - k.y - k.h / 2);
      if (uzak < enAz) {
        enAz = uzak;
        enYakin = i;
      }
    });
    if (enYakin === d.nereye && !zorla) return;
    d.nereye = enYakin;
    const nereden = d.idler.indexOf(d.id);
    const kaymalar: Suruk['kaymalar'] = {};
    const [a, b, yon] = nereden < enYakin ? [nereden + 1, enYakin, -1] : [enYakin, nereden - 1, 1];
    for (let i = a; i <= b; i++) {
      const eski = kutular.get(d.idler[i]);
      const yeni = kutular.get(d.idler[i + yon]);
      if (eski && yeni) kaymalar[d.idler[i]] = { x: yeni.x - eski.x, y: yeni.y - eski.y };
    }
    d.goster({ id: d.id, gen: kutular.get(d.id)?.w ?? 0, kaymalar });
  };

  const kenardaKay = () => {
    if (!d.hazir) return;
    const ustten = d.parmak.y - d.kapKutu.y;
    const alttan = d.kapKutu.h - ustten;
    const hiz = ustten < KENAR ? -(KENAR - ustten) : alttan < KENAR ? KENAR - alttan : 0;
    if (!hiz) return;
    const yeni = Math.max(0, Math.min(d.icerikYuk - d.kapKutu.h, d.scroll + Math.max(-10, Math.min(10, hiz / 7))));
    if (yeni === d.scroll) return;
    d.scroll = yeni;
    d.kaydir(yeni);
    // Kaydıkça ekrana yeni giren kartlar da ölçülsün
    if (Date.now() - d.olcum > 150) {
      d.olcum = Date.now();
      olc(() => d.hazir && yerlestir(true));
    } else yerlestir();
  };

  const bitir = () => {
    clearInterval(d.saat);
    d.id = '';
    d.hazir = false;
    d.yakalandi = false;
    d.goster(null);
  };

  const basla = (id: string, e: GestureResponderEvent) => {
    if (d.id || d.idler.length < 2) return;
    d.id = id;
    d.bas = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
    d.parmak = { ...d.bas };
    kutular.clear();
    olc(() => {
      const k = kutular.get(id);
      if (d.id !== id || !k) return bitir();
      d.ilk = { x: k.x, y: k.y - d.scroll };
      d.nereye = d.idler.indexOf(id);
      d.hazir = true;
      buyume.setValue(1);
      Animated.timing(buyume, { toValue: 1.06, duration: 140, useNativeDriver: false }).start();
      yerlestir(true);
      d.saat = setInterval(kenardaKay, 16);
    });
  };

  const birak = () => {
    if (!d.id) return;
    if (!d.hazir) return bitir();
    d.hazir = false;
    clearInterval(d.saat);
    const { id, nereye } = d;
    const k = kutular.get(d.idler[nereye]);
    const son = k ? { x: k.x, y: k.y - d.scroll } : d.ilk;
    Animated.parallel([
      Animated.timing(konum, { toValue: son, duration: 160, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
      Animated.timing(buyume, { toValue: 1, duration: 160, useNativeDriver: false }),
    ]).start(() => {
      const kalan = d.idler.filter((x) => x !== id);
      if (d.idler.includes(id) && d.idler.indexOf(id) !== nereye) d.onSirala([...kalan.slice(0, nereye), id, ...kalan.slice(nereye)]);
      bitir();
    });
  };

  const yonetici = PanResponder.create({
    onMoveShouldSetPanResponderCapture: () => {
      if (!d.id) return false;
      d.yakalandi = true;
      return true;
    },
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_e, g) => {
      d.parmak = { x: g.moveX, y: g.moveY };
      if (d.hazir) yerlestir();
    },
    onPanResponderRelease: birak,
    onPanResponderTerminate: birak,
  });

  return {
    konum,
    buyume,
    yonetici,
    basla,
    /** Kart hiç sürüklenmeden bırakıldı. */
    kalkti: () => {
      if (d.id && !d.yakalandi) birak();
    },
    guncelle: (o: Partial<typeof d>) => Object.assign(d, o),
    kartRef: (id: string, v: Gorunum | null) => {
      if (v) kartlar.set(id, v);
      else kartlar.delete(id);
    },
    kapRef: (v: Gorunum | null) => {
      d.kap = v;
    },
    suruyor: () => !!d.id,
    kapat: () => clearInterval(d.saat),
  };
}

export function SiralanirIzgara({ veri, listeRef, siralanir, onAc, onSirala, ust, bos, stil }: Ozellikler) {
  const [m] = useState(kur);
  const [suruk, setSuruk] = useState<Suruk | null>(null);
  const [tasindi, setTasindi] = useState(false);
  const kap = useRef<Gorunum>(null);

  useEffect(() => {
    m.guncelle({
      idler: veri.map((p) => p.id),
      onSirala: (idler) => {
        setTasindi(true);
        onSirala(idler);
      },
      goster: setSuruk,
      kaydir: (y) => listeRef.current?.scrollToOffset({ offset: y, animated: false }),
    });
  }, [m, veri, onSirala, listeRef]);

  useEffect(() => {
    m.kapRef(kap.current);
    if (Platform.OS !== 'web') return m.kapat;
    // Sürüklerken sayfa kaymasın; telefonun "resmi kaydet" menüsü ve farenin resim taşıması araya girmesin
    const el = kap.current as unknown as HTMLElement;
    // iPhone'un "Paylaş / Fotoğraflar'a Kaydet" menüsü: resim dokunuşu kendisi almaz, karta bırakır
    el.style.setProperty('-webkit-touch-callout', 'none');
    el.style.setProperty('-webkit-user-select', 'none');
    if (!document.getElementById('izgara-stil')) {
      const s = document.createElement('style');
      s.id = 'izgara-stil';
      s.textContent = '[data-testid="izgara"] img{-webkit-touch-callout:none;-webkit-user-drag:none;pointer-events:none}';
      document.head.appendChild(s);
    }
    const tut = (e: Event) => {
      if (m.suruyor() && e.cancelable) e.preventDefault();
    };
    const engelle = (e: Event) => e.preventDefault();
    el.addEventListener('touchmove', tut, { passive: false });
    el.addEventListener('contextmenu', tut);
    el.addEventListener('dragstart', engelle);
    return () => {
      m.kapat();
      el.removeEventListener('touchmove', tut);
      el.removeEventListener('contextmenu', tut);
      el.removeEventListener('dragstart', engelle);
    };
  }, [m]);

  const tasinan = suruk && veri.find((p) => p.id === suruk.id);

  return (
    <View ref={kap} testID="izgara" style={[st.kap, Platform.OS === 'web' ? (st.secilmez as ViewStyle) : null]} {...m.yonetici.panHandlers}>
      <FlatList
        ref={listeRef}
        data={veri}
        extraData={suruk}
        keyExtractor={(p) => p.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 14 }}
        contentContainerStyle={stil}
        scrollEnabled={Platform.OS === 'web' || !suruk}
        scrollEventThrottle={16}
        onScroll={(e) => m.guncelle({ scroll: e.nativeEvent.contentOffset.y })}
        onContentSizeChange={(_g, y) => m.guncelle({ icerikYuk: y })}
        renderItem={({ item, index }) => (
          <>
            <View ref={(v) => m.kartRef(item.id, v)} style={{ flex: 1 }}>
              <Kayan kayma={suruk?.kaymalar[item.id]} suruyor={!!suruk} gizli={suruk?.id === item.id}>
                <VitrinKart
                  parca={item}
                  gecissiz={tasindi}
                  onPress={() => onAc(item)}
                  onLongPress={siralanir ? (e) => m.basla(item.id, e) : undefined}
                  onPressOut={m.kalkti}
                  basiliMs={BASILI_MS}
                />
              </Kayan>
            </View>
            {/* Tek kalan son kart tüm satırı kaplamasın */}
            {index === veri.length - 1 && veri.length % 2 === 1 ? <View style={{ flex: 1 }} /> : null}
          </>
        )}
        ListHeaderComponent={ust}
        ListEmptyComponent={bos}
      />
      {tasinan ? (
        <Animated.View pointerEvents="none" testID="tasinan" style={[st.tasinan, { width: suruk.gen, transform: [...m.konum.getTranslateTransform(), { scale: m.buyume }] }]}>
          <VitrinKart parca={tasinan} gecissiz onPress={() => {}} />
        </Animated.View>
      ) : null}
    </View>
  );
}

/** Yer açmak için kayan kart; sürükleme bitince yeni sıra çizildiğinden anında yerine döner. */
function Kayan({ kayma, suruyor, gizli, children }: { kayma?: { x: number; y: number }; suruyor: boolean; gizli: boolean; children: ReactElement }) {
  const [v] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }));
  const x = kayma?.x ?? 0;
  const y = kayma?.y ?? 0;
  useEffect(() => {
    if (!suruyor) {
      v.stopAnimation();
      v.setValue({ x: 0, y: 0 });
      return;
    }
    const a = Animated.timing(v, { toValue: { x, y }, duration: 170, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [v, x, y, suruyor]);
  return <Animated.View style={{ flex: 1, opacity: gizli ? 0 : 1, transform: v.getTranslateTransform() }}>{children}</Animated.View>;
}

const st = StyleSheet.create({
  kap: { flex: 1 },
  secilmez: { userSelect: 'none' } as ViewStyle,
  tasinan: {
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 5,
    backgroundColor: renk.zemin,
    borderRadius: kose.kart,
    outlineColor: renk.vurgu,
    outlineWidth: 1,
    outlineStyle: 'solid',
    boxShadow: '0 14px 30px rgba(0,0,0,0.6)',
  },
});
