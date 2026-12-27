// Örnekler artık Kombinler sekmesinin içinde; eski adres (yer imi, açık kalmış sayfa) oraya gider.
import { Redirect } from 'expo-router';

export default function EskiOrnekler() {
  return <Redirect href={{ pathname: '/kombinler', params: { bolum: 'ornek' } }} />;
}
