// Web: dosyayı indirir / dosya seçtirir (iPhone'da Dosyalar uygulaması açılır).

export const dosyaSecilebilir = true;

/** Bölüm bölüm yazılan metni dosya olarak indirir. Her bölüm hemen Blob olur, metni bellekte kalmaz. */
export function dosyaYazici() {
  const bolumler: Blob[] = [];
  return {
    yaz: (metin: string) => void bolumler.push(new Blob([metin])),
    kaydet: async (ad: string) => indir(ad, new Blob(bolumler, { type: 'application/json' })),
  };
}

function indir(ad: string, blob: Blob) {
  const adres = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = adres;
  a.download = ad;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(adres), 60_000);
}

const OKUMA = 4 * 1024 * 1024;
const FOTO = '"data:image/';
let secilenFotolar: string[] = [];

/**
 * Yedek yüzlerce MB olabilir. Dosya azar azar okunur; içindeki her fotoğraf blob: adresine çevrilir,
 * geriye JSON.parse'a verilecek küçük bir metin kalır.
 */
async function hafifOku(dosya: Blob): Promise<string> {
  secileniBirak();
  const cozucu = new TextDecoder();
  const cikti: string[] = [];
  let tampon = '';
  for (let i = 0; i < dosya.size; i += OKUMA) {
    tampon += cozucu.decode(await dosya.slice(i, i + OKUMA).arrayBuffer(), { stream: i + OKUMA < dosya.size });
    for (;;) {
      const bas = tampon.indexOf(FOTO);
      if (bas < 0) {
        // Aranan başlık iki okumanın arasına düşmüş olabilir
        const kes = Math.max(0, tampon.length - FOTO.length);
        cikti.push(tampon.slice(0, kes));
        tampon = tampon.slice(kes);
        break;
      }
      cikti.push(tampon.slice(0, bas));
      const son = tampon.indexOf('"', bas + 1);
      if (son < 0) {
        tampon = tampon.slice(bas);
        break;
      }
      cikti.push(await fotoyuAyir(tampon.slice(bas + 1, son)));
      tampon = tampon.slice(son + 1);
    }
  }
  return cikti.join('') + tampon;
}

async function fotoyuAyir(veri: string): Promise<string> {
  try {
    if (!/^data:image\/(png|jpeg|webp);base64,/.test(veri)) return `"${veri}"`;
    const adres = URL.createObjectURL(await (await fetch(veri)).blob());
    secilenFotolar.push(adres);
    return `"${adres}"`;
  } catch {
    return `"${veri}"`;
  }
}

/** İçe aktarma bitince seçilen dosyanın fotoğraf adresleri bırakılır. */
export function secileniBirak() {
  secilenFotolar.forEach((a) => URL.revokeObjectURL(a));
  secilenFotolar = [];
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
      hafifOku(dosya).then(sonlandir, () => sonlandir(null));
    });
    girdi.addEventListener('cancel', () => sonlandir(null));
    girdi.click();
  });
}
