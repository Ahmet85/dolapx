import { Yakinda } from '@/components/Yakinda';
import { useDil } from '@/i18n';

export default function Kombinler() {
  const { t } = useDil();
  return <Yakinda simge="kalp" baslik={t.yakinda.kombinBaslik} metin={t.yakinda.kombinMetin} />;
}
