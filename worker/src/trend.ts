// Sezon trend raporu: uygulamayı güncellemeden değiştirilebilsin diye Worker'da durur.
// Güncellemek için bu dosyayı düzenleyip `npm run deploy` yeterli. Ağırlığı %20: yalnız dolapta karşılığı varsa kullanılır.
export const SEZON_TREND_RAPORU = `
SONBAHAR/KIŞ 2026-27 (kaynaklar: Numéro, Lyst, Hypebeast, FashionUnited, Style Arcade, Mango sezon raporları)
- Renk: bordo ve şarap tonları; kahve + bordo eşleşmesi; kamel; kış beyazı (krem) üzerine kırmızı ailesinden tek vurgu; buz mavisi kontrastı.
- Siyah total look: dokulu yüzeylerle (triko, süet, peluş, deri) tek renk; "gotik" koyu monokrom.
- Gömlek-kravat yerine balıkçı yaka triko; şal yaka ve desenli hırka öne çıkan triko katmanı.
- Peluş ve kürk dokulu palto; kalın tabanlı dokulu deri ayakkabı ve bot; açık taba deri.
- Desen: kazayağı, ekose (kasket ve aksesuarda küçük dozda).
- Karışım: spor detay (lastikli bel, outdoor ayakkabı) klasik parçalarla; dokunsal süet.

İLKBAHAR/YAZ 2027 (kaynaklar: facesmag, nomannersmagazine, tfashion.ai, thedesignagent)
- Preppy, "country club" terzilik; canlı renkli preppy, polo yaka; bordo gibi tek renk vurgusu.
- Yumuşak yapılı, akışkan, rahat terzilik (blazer altında tişört ya da ince triko).
- Sessiz lüks: ton sür ton giyim, krem ve gümüş, hafif dış katman.
- Çizgiler (pantolon ve gömlekte) ve sporun dokunuşu (lastikli bel, sneaker).
- Resimsel/sahne baskılı tişörtler; doğa ve zanaat (kilim) motifleri; ekose ve dokunsal deri.
`.trim();
