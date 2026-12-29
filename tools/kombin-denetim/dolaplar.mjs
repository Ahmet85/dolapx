// Örnek dolaplar (uydurma): her satır "tür renk [desen] [kumaş] [rN sN] ['Ad']"
export const DOLAPLAR = {
  'ofis kadın': { tarzlar: ['klasik', 'sik'], parcalar: [
    'gomlek beyaz', 'gomlek acik-mavi cizgili', 'bluz krem ipek', 'bluz bordo', 'bluz siyah puantiyeli', 'kazak gri', 'kazak pembe', 'hirka lacivert', 'tisort beyaz',
    'pantolon siyah', 'pantolon bej', 'pantolon lacivert', 'etek siyah', 'etek gri kareli', 'jean mavi', 'elbise siyah', 'elbise kirmizi', 'elbise lacivert cicekli', 'dopiyes lacivert',
    'blazer siyah', 'blazer bej', 'trenckot bej', 'kaban deve-tuyu', 'mont siyah',
    'topuklu siyah', 'topuklu kirmizi', 'babet bej', 'loafer kahve', 'bot siyah', 'spor-ayakkabi beyaz',
    'el siyah r4', 'omuz taba r3', 'clutch altin', 'sirt siyah', 'atki bej', 'fular kirmizi desenli', 'bere siyah', 'kolye altin', 'kupe gumus', 'saat altin r4', 'gozluk siyah'] },
  'genç kadın': { tarzlar: ['sokak', 'sportif'], parcalar: [
    'tisort beyaz', 'tisort siyah desenli', 'tisort sari', 'atlet siyah', 'atlet pembe', 'sweatshirt gri', 'sweatshirt mor desenli', 'kazak yesil', 'gomlek kirmizi kareli r2', 'hirka krem',
    'jean mavi', 'jean siyah', 'sort mavi denim', 'etek siyah r2', 'esofman gri', 'tayt siyah', 'spor-ustu pembe', 'elbise yesil cicekli r2', 'pantolon haki r2',
    'ceket mavi denim', 'ceket siyah deri', 'mont pembe', 'blazer siyah oversize',
    'spor-ayakkabi beyaz', 'spor-ayakkabi siyah', 'bot siyah', 'sandalet taba', 'topuklu siyah',
    'sirt siyah', 'omuz siyah r2', "sapka siyah r1 'Siyah kep'", 'bere turuncu', 'kolye gumus', 'kupe altin', 'gozluk siyah', 'atki kirmizi kareli'] },
  'ofis erkek': { tarzlar: ['klasik'], parcalar: [
    'gomlek beyaz', 'gomlek acik-mavi', 'gomlek pembe', 'gomlek lacivert kareli', 'tisort beyaz', 'tisort lacivert', 'kazak bordo', 'kazak gri', 'hirka antrasit',
    'pantolon lacivert', 'pantolon gri', 'pantolon bej', 'jean mavi', 'takim-elbise lacivert', 'takim-elbise siyah',
    'blazer lacivert', 'kaban antrasit', 'mont siyah', 'trenckot bej', 'yelek gri', 'klasik siyah', 'klasik kahve', 'loafer taba', 'spor-ayakkabi beyaz', 'bot kahve',
    'evrak kahve', 'sirt siyah', 'atki gri', 'kasket gri kareli yun r3', 'bere siyah', 'saat gumus r4', 'saat altin r4', 'kravat bordo', 'kemer siyah deri', 'gozluk siyah', 'eldiven siyah deri'] },
  'genç erkek': { tarzlar: ['sokak', 'sportif'], parcalar: [
    'tisort siyah desenli', 'tisort beyaz', 'tisort yesil', 'tisort kirmizi', 'sweatshirt gri', 'sweatshirt turuncu', 'gomlek kirmizi kareli r2', 'kazak lacivert',
    'jean mavi', 'jean siyah', 'esofman siyah', 'sort haki', 'sort siyah', 'pantolon haki r2', 'mont kirmizi', 'mont siyah', 'ceket mavi denim',
    'spor-ayakkabi beyaz', "spor-ayakkabi mavi 'Mavi parlak sneaker'", 'spor-ayakkabi siyah', 'bot kahve', 'terlik siyah',
    'sirt gri', "sapka kirmizi r1 'Kırmızı kep'", "sapka siyah r1 'Siyah kep'", 'bere mor', 'bileklik siyah deri', 'saat siyah r2', 'gozluk siyah'] },
  'küçük dolap K': { tarzlar: ['minimal'], parcalar: [
    'tisort beyaz', 'gomlek beyaz', 'kazak bej', 'jean mavi', 'pantolon siyah', 'elbise siyah', 'blazer siyah', 'mont siyah', 'spor-ayakkabi beyaz', 'topuklu siyah', 'bot siyah', 'omuz siyah'] },
  'küçük dolap E': { tarzlar: [], parcalar: [
    'tisort beyaz', 'tisort siyah', 'gomlek acik-mavi', 'kazak lacivert', 'sweatshirt gri', 'jean mavi', 'pantolon bej', 'mont siyah', 'spor-ayakkabi beyaz', 'bot kahve', 'sirt siyah', 'saat siyah'] },
  'tesettür': { tarzlar: ['klasik'], tesettur: true, parcalar: [
    'tunik bej', 'tunik lacivert', 'tunik yesil', 'gomlek beyaz bol', 'kazak bordo', 'hirka krem', 'pantolon siyah bol', 'pantolon lacivert bol', 'etek gri', 'etek siyah', 'jean mavi bol',
    'elbise lacivert', 'elbise bordo cicekli', 'abaya siyah', 'ferace lacivert', 'kap siyah', 'trenckot bej', 'kaban siyah', 'mont gri', 'blazer siyah',
    'esarp bej', 'esarp pembe cicekli', 'sal-ortu siyah', 'sal-ortu lacivert', 'sal-ortu mor', 'bone siyah', 'babet siyah', 'topuklu bej', 'spor-ayakkabi beyaz', 'bot siyah', 'omuz siyah', 'el taba r4', 'sirt siyah', 'saat gumus r3', 'bros altin r4'] },
  'bohem kadın': { tarzlar: ['bohem'], parcalar: [
    'bluz beyaz keten', 'bluz turuncu desenli', 'atlet beyaz', 'gomlek yesil keten r2', 'kazak sari', 'hirka kahve desenli', 'etek turuncu cicekli', 'etek beyaz keten r2', 'jean mavi', 'pantolon bej keten r2', 'sort beyaz keten',
    'elbise yesil cicekli r3', 'elbise beyaz keten r2', 'elbise mor desenli r3', 'tulum haki', 'ceket kahve suet', 'kaban deve-tuyu', 'yelek kahve suet',
    'sandalet taba', 'bot kahve suet', 'spor-ayakkabi beyaz', 'babet altin', 'omuz taba suet r2', 'sapka bej', 'sal kirmizi desenli', 'fular sari cicekli', 'kolye gumus', 'kolye altin', 'kupe altin', 'bileklik kahve deri', 'gozluk kahve'] },
  'renkli kadın': { tarzlar: ['sik'], parcalar: [
    'bluz kirmizi', 'bluz mor', 'bluz sari', 'gomlek pembe', 'kazak turuncu', 'kazak yesil', 'tisort mavi', 'pantolon yesil', 'pantolon pembe', 'pantolon beyaz', 'etek kirmizi', 'jean mavi', 'elbise sari', 'elbise mor',
    'blazer pembe', 'kaban kirmizi', 'mont mavi', 'topuklu altin', 'topuklu mavi', 'spor-ayakkabi pembe', 'bot bordo', 'loafer beyaz', 'el yesil r4', 'omuz sari r3', 'clutch gumus', 'atki turuncu', 'bere pembe', 'kolye altin', 'saat pembe r2'] },
  'şık erkek': { tarzlar: ['sik', 'minimal'], parcalar: [
    'gomlek siyah', 'gomlek beyaz', 'kazak siyah kasmir', "kazak krem 'Krem balıkçı kazak'", 'tisort siyah', 'pantolon siyah', 'pantolon antrasit', 'jean siyah', 'jean mavi', 'takim-elbise antrasit',
    'blazer siyah kadife', 'blazer gri', 'kaban siyah', "mont siyah 'Siyah parlak şişme mont'", 'ceket siyah deri', 'klasik siyah', 'loafer siyah', "spor-ayakkabi siyah 'Siyah kroko sneaker'", 'bot siyah',
    "kasket siyah deri 'Siyah deri kasket'", 'bere antrasit', 'atki gri', "bileklik gumus metal 'Gümüş tüy bileklik'", 'yuzuk gumus', 'saat gumus r4', 'omuz siyah deri', 'gozluk siyah'] },
};

/** Kurallar yazılırken bakılmamış dolaplar: --yeni ile denenir. */
export const YENI_DOLAPLAR = {
  'öğretmen kadın': { tarzlar: ['klasik', 'bohem'], parcalar: [
    'gomlek mavi cizgili', 'gomlek beyaz', 'bluz yesil', 'bluz mor cicekli', 'kazak sari', 'kazak krem', 'kazak lacivert cizgili', 'hirka bordo', 'tisort gri', 'sweatshirt lacivert',
    'pantolon kahve', 'pantolon siyah', 'etek haki', 'etek siyah puantiyeli', 'jean lacivert', 'elbise lacivert r3', 'elbise siyah cicekli r3', 'yelek siyah', 'ceket bej', 'trenckot haki', 'mont lacivert', 'kaban gri',
    'babet siyah', 'loafer bordo', 'spor-ayakkabi gri', 'bot kahve', 'sandalet siyah', 'omuz kahve deri', 'sirt lacivert', 'el bordo r4', 'atki mor', 'sal yesil desenli', 'bere krem', 'kolye gumus', 'kupe altin', 'saat kahve deri r3', 'gozluk kahve'] },
  'orta yaş erkek': { tarzlar: ['klasik', 'sportif'], parcalar: [
    'gomlek mavi kareli', 'gomlek beyaz', 'gomlek bordo', 'tisort mavi', 'tisort gri cizgili', 'kazak haki', 'kazak lacivert', 'hirka gri', 'sweatshirt siyah', 'pantolon haki', 'pantolon lacivert', 'pantolon kahve kadife', 'jean mavi', 'jean lacivert', 'esofman lacivert', 'sort bej keten',
    'takim-elbise gri cizgili', 'ceket kahve deri', 'ceket lacivert', 'blazer kahve kareli', 'mont haki', 'kaban lacivert', 'yelek lacivert', 'klasik kahve', 'loafer lacivert', 'spor-ayakkabi lacivert', "spor-ayakkabi turuncu 'Koşu ayakkabısı'", 'bot taba',
    "sapka lacivert r2 'Beyzbol şapkası'", 'kasket kahve kareli r3', 'evrak siyah', 'omuz kahve deri', 'atki bordo kareli', 'saat gumus r4', 'yuzuk gumus', 'gozluk siyah', 'eldiven kahve deri'] },
  'lise öğrencisi': { tarzlar: ['sokak'], parcalar: [
    'sweatshirt siyah desenli oversize', 'sweatshirt yesil', 'tisort beyaz oversize', 'tisort mor desenli', 'jean siyah bol', 'jean mavi', 'esofman gri', 'mont siyah', 'spor-ayakkabi beyaz', 'spor-ayakkabi kirmizi', 'sirt siyah', "sapka yesil r1 'Yeşil kep'", 'bileklik siyah'] },
};
