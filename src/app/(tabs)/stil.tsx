import { Yakinda } from '@/components/Yakinda';
import { useDil } from '@/i18n';

export default function Stil() {
  const { t } = useDil();
  return <Yakinda simge="stil" baslik={t.yakinda.stilBaslik} metin={t.yakinda.stilMetin} />;
}
