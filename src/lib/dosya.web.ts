// Web: dosyayı indirir / dosya seçtirir (iPhone'da Dosyalar uygulaması açılır).

export const dosyaSecilebilir = true;

/** Metni dosya olarak indirir. */
export async function dosyaKaydet(ad: string, icerik: string): Promise<void> {
  const blob = new Blob([icerik], { type: 'application/json' });
  const adres = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = adres;
  a.download = ad;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(adres), 60_000);
}

/** Kullanıcıya bir .json dosyası seçtirir, içeriğini döner; vazgeçerse null. */
export function dosyaSec(): Promise<string | null> {
  return new Promise((coz) => {
    const girdi = document.createElement('input');
    girdi.type = 'file';
    girdi.accept = '.json,application/json';
    girdi.style.display = 'none';
    document.body.appendChild(girdi);
    let bitti = false;
    const sonlandir = (deger: string | null) => {
      if (bitti) return;
      bitti = true;
      girdi.remove();
      coz(deger);
    };
    girdi.addEventListener('change', () => {
      const dosya = girdi.files?.[0];
      if (!dosya) return sonlandir(null);
      dosya.text().then(sonlandir, () => sonlandir(null));
    });
    girdi.addEventListener('cancel', () => sonlandir(null));
    girdi.click();
  });
}
