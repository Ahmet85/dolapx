// iPhone'da mağaza uygulamaları bağlantıyı çoğu zaman düz yazı değil "adres" (text/uri-list) olarak kopyalar;
// readText bunu boş görür. Bu yüzden pano tek seferde bütün türleriyle okunur (iki okuma ikinci izin ister ve reddedilir).
export async function panoOku(): Promise<string> {
  try {
    if (!navigator.clipboard?.read) return (await navigator.clipboard?.readText()) ?? '';
    const ogeler = await navigator.clipboard.read();
    for (const tur of ['text/plain', 'text/uri-list', 'text/html'])
      for (const o of ogeler) {
        if (!o.types.includes(tur)) continue;
        const ham = await (await o.getType(tur)).text();
        const m = (tur === 'text/html' ? (ham.match(/href="(https?:[^"]+)"/i)?.[1] ?? '').replace(/&amp;/g, '&') : ham).trim();
        if (m) return m;
      }
  } catch {
    // izin verilmedi ya da pano boş
  }
  return '';
}
