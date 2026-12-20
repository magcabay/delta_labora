// Exam questions at the end of the experiments. "YKS tarzı" ones are written by us; osym(…) ones are past ÖSYM questions (CREDITS.md).
// The ones marked magenta(id, …) come from the question bank of Magenta Campus Yayınları, given by its owner (CREDITS.md).
// The first option is the right one; the experiments shuffle them.
export const EXAM = {
  orbit: {
    title: 'YKS tarzı soru', correct: 0,
    stem: 'Dünya çevresinde dairesel yörüngede dolanan bir uydu daha yüksek bir dairesel yörüngeye alınıyor. Buna göre uydunun I. çizgisel hızı, II. dolanma süresi, III. Dünya’nın ona uyguladığı çekim kuvveti niceliklerinden hangileri azalır?',
    options: ['I ve III', 'Yalnız I', 'Yalnız III', 'II ve III', 'I, II ve III'],
    why: [
      'Doğru! Uzaklaştıkça çekim azalır. Daha zayıf çekimle dönmek için daha yavaş gitmek yeter, bu yüzden hız da azalır. Yol uzayıp hız düştüğü için dolanma süresi artar.',
      'Çekim kuvveti de azalır: uzaklık arttıkça çekim zayıflar.',
      'Hız da azalır. Deneyde gördün: daha yukarıda tam daire için gereken hız daha küçüktür.',
      'Dolanma süresi azalmaz, artar: yol uzar, hız düşer.',
      'Dolanma süresi artar, azalmaz.'
    ],
    recap: 'Uzaklık artınca çekim azalır. Tam daire için gereken hız da azalır, yol uzadığı için bir tur daha uzun sürer.'
  },
  world: {
    title: 'YKS tarzı soru', correct: 0,
    stem: 'Venüs, Güneş’e Merkür’den daha uzak olduğu hâlde yüzey sıcaklığı Merkür’ünkinden yüksektir. Bunun temel nedeni aşağıdakilerden hangisidir?',
    options: ['Kalın karbondioksit atmosferinin sera etkisi', 'Venüs’ün Merkür’den büyük olması', 'Venüs’ün kendi ekseni çevresinde yavaş dönmesi', 'Venüs’ün çekirdeğinin daha sıcak olması', 'Venüs’ün yüzeyinin koyu renkli olması'],
    why: [
      'Doğru! Kalın hava, yerden yayılan ısıyı tutar. Merkür’ün havası yoktur, ısısı uzaya kaçar.',
      'Büyüklük tek başına yüzeyi bu kadar ısıtmaz.',
      'Yavaş dönmek gece ile gündüzü uzatır ama ortalama sıcaklığı 459 °C’ye çıkarmaz.',
      'Yüzey sıcaklığını belirleyen esas olarak Güneş ışığı ve atmosferdir.',
      'Venüs bulutları ışığın çoğunu yansıtır; koyu değil, çok parlaktır.'
    ],
    recap: 'Sıcaklığı uzaklık, yansıtma ve sera etkisi birlikte belirler. Kalın hava ısıyı tutar.'
  },
  alkali: {
    title: 'YKS tarzı soru', correct: 0,
    stem: 'Lityum (Li), sodyum (Na) ve potasyum (K) elementleri için I. Değerlik elektron sayıları aynıdır. II. Suyla tepkimelerinde bazik çözelti oluşur. III. Atom yarıçapları Li > Na > K şeklindedir. yargılarından hangileri doğrudur?',
    options: ['I ve II', 'Yalnız I', 'Yalnız III', 'II ve III', 'I, II ve III'],
    why: [
      'Doğru! Üçü de 1A grubunda, dış katmanlarında tek elektron var. Suyla OH⁻ oluşur, fenolftalein pembeye döner. Yarıçap ise aşağı indikçe büyür: K > Na > Li.',
      'II de doğru: deneyde fenolftalein pembeye döndü, çözelti bazik oldu.',
      'III yanlış: grupta aşağı indikçe atom büyür, sıralama K > Na > Li.',
      'I de doğru, III ise yanlış: yarıçap aşağı indikçe büyür.',
      'III yanlış: en büyük atom potasyumdur.'
    ],
    recap: 'Aynı gruptaki atomların dış katmanında aynı sayıda elektron vardır. Grupta aşağı indikçe atom büyür. Alkali metal suyla bazik çözelti verir.'
  }
}

const q = (stem, options, why, recap) => ({ title: 'YKS tarzı soru', correct: 0, stem, options, why, recap })
const magenta = (id, ...question) => ({ ...q(...question), id, source: 'Magenta TYT' })
// ÖSYM questions as printed in "YKS Çıkmış Sorular" of MEB (Ortaöğretim Genel Müdürlüğü), word for word. Not for commercial use (CREDITS.md).
export const osym = (exam, ...question) => ({ ...q(...question), title: 'Çıkmış soru', source: `ÖSYM ${exam}` })
const OSYM = {
  orbit: osym('2021-AYT', 'Ekvator düzlemindeki bir çembersel yörüngede Yerküre’nin dönme hareketi ile aynı yönde dolanan bir televizyon uydusu, Türkiye’de herhangi bir yerde sabit bulunan birine göre doğuya doğru hareket etmektedir. Yeryüzündeki televizyon antenlerinin bu uydudan kesintisiz olarak sinyal almaları için uydunun, Türkiye’de herhangi bir yerde sabit bulunan birine göre gökyüzündeki konumunun hep aynı kalması gerekmektedir.<br><b>Uydu ile ilgili bu sorunun düzeltilmesi için aşağıdakilerden hangisi yapılmalıdır?</b>',
    ['Uydunun daha büyük yarıçaplı bir çembersel yörüngede dolanması sağlanmalıdır.', 'Uydunun kütlesi azaltılarak tekrar aynı yarıçaplı çembersel yörüngede dolanması sağlanmalıdır.', 'Uydunun kütlesi artırılarak tekrar aynı yarıçaplı çembersel yörüngede dolanması sağlanmalıdır.', 'Uydunun daha küçük yarıçaplı bir çembersel yörüngede dolanması sağlanmalıdır.', 'Uydunun aynı yarıçaplı yörüngede fakat Yerküre’nin kendi ekseni etrafındaki dönme yönüne ters yönde dolanması sağlanmalıdır.'],
    ['Doğru! Uydu doğuya kayıyorsa turunu Dünya’dan önce bitiriyor. Daha yükseğe çıkınca yavaşlar, turu uzar ve Dünya ile aynı sürede döner.', 'Yörüngedeki hız uydunun kütlesine bağlı değildir.', 'Yörüngedeki hız uydunun kütlesine bağlı değildir.', 'Daha aşağıda uydu daha hızlı döner; kayma artar.', 'Ters yönde dönen uydu gökyüzünde hızla yer değiştirir.'],
    'Çembersel yörüngede hız yalnız yarıçapa bağlıdır, kütleye bağlı değildir. Yükseldikçe uydu yavaşlar ve bir tur daha uzun sürer.'),
  spring: osym('2020-AYT', 'Bir öğretmen sınıfta basit sarkaç ve kütle-yay sistemlerinin periyotlarını belirlemek amacıyla sürtünmelerin ihmal edildiği bir ortamda aşağıdaki deneyleri öğrencilerine yapmıştır:<br>• Kendi tasarladığı bir basit sarkacın, küçük açısal genlikli salınımlarının periyodunu T<sub>B</sub> olarak ölçmüştür.<br>• Bir ucu tavana bağlı esnek yayın diğer ucuna astığı kütlenin düşey doğrultudaki salınımlarının periyodunu T<sub>Y</sub> olarak ölçmüştür.<br><b>Öğretmen, bu sistemlerin fiziksel özelliklerini değiştirmeden aynı deneyleri simülasyonla yeryüzü yerine ay yüzeyinde gerçekleştirseydi T<sub>B</sub> ve T<sub>Y</sub> periyotlarının değerleri ilk duruma göre nasıl değişirdi?</b>',
    ['T<sub>B</sub>: Artar · T<sub>Y</sub>: Değişmez', 'T<sub>B</sub>: Artar · T<sub>Y</sub>: Artar', 'T<sub>B</sub>: Azalır · T<sub>Y</sub>: Artar', 'T<sub>B</sub>: Azalır · T<sub>Y</sub>: Değişmez', 'T<sub>B</sub>: Değişmez · T<sub>Y</sub>: Değişmez'],
    ['Doğru! Sarkacın periyodu yerçekimine bağlı (T = 2π√(L/g)); Ay’da g küçük, periyot artar. Yayınki yalnız kütle ve yaya bağlı (T = 2π√(m/k)).', 'Kütle-yay periyodu g’ye bağlı değil: deneyde Ay’da da aynı süreyi ölçtün.', 'Sarkaç Ay’da yavaşlar, periyodu artar; yayınki değişmez.', 'g azalınca sarkacın periyodu azalmaz, artar.', 'Sarkacın periyodu g’ye bağlıdır, değişir.'],
    'Kütle-yay sisteminin periyodu T = 2π√(m/k): kütleye ve yaya bağlıdır, yerçekimine bağlı değildir. Sarkaç ise yerçekimiyle salınır.'),
  circuit: osym('2023-TYT', 'Bir odadaki çalışma masasının yüzeyinde ortalama 750 candela’lık aydınlanma şiddeti;<br>I. 75 watt’lık akkor filamanlı,<br>II. 13 watt’lık LED,<br>III. 40 watt’lık floresan<br>ampullerinden herhangi biri ile tek başına sağlanabilmektedir.<br><b>Bu ampuller eşit süre çalıştırıldıklarında akkor filamanlı, LED ve floresan ampullerin harcadıkları elektrik enerjileri sırasıyla E<sub>I</sub>, E<sub>II</sub> ve E<sub>III</sub> ise bunlar arasındaki ilişki aşağıdakilerin hangisinde doğrudur?</b>',
    ['E<sub>I</sub> > E<sub>III</sub> > E<sub>II</sub>', 'E<sub>I</sub> = E<sub>II</sub> = E<sub>III</sub>', 'E<sub>I</sub> > E<sub>II</sub> = E<sub>III</sub>', 'E<sub>I</sub> = E<sub>III</sub> > E<sub>II</sub>', 'E<sub>III</sub> > E<sub>II</sub> > E<sub>I</sub>'],
    ['Doğru! Aynı sürede harcanan enerji güçle orantılıdır: E = P·t ve 75 W > 40 W > 13 W.', 'Aynı ışığı verseler de güçleri farklı; enerji güce bağlıdır.', 'LED ile floresanın gücü farklı: 13 W ve 40 W.', 'Akkor ile floresanın gücü farklı: 75 W ve 40 W.', 'Sıralama ters: en çok enerjiyi en güçlü ampul harcar.'],
    'Elektrik enerjisi güç çarpı süredir (E = P·t). Aynı sürede gücü büyük olan ampul daha çok enerji harcar; LED aynı ışığı en az enerjiyle verir.'),
  faraday: osym('2025-TYT', 'Başlangıçta elektriksel olarak nötr olduğu bilinen Ayşe, Ezgi ve Seda; öğretmenlerinin vermiş olduğu ödev gereğince kendilerini elektrik yüklü hâle getirmek için aşağıdaki işlemleri yapmışlardır.<br>• <b>Ayşe:</b> Halı üzerinde ayaklarını sürtüp halıdan elektron alarak yürümüştür.<br>• <b>Ezgi:</b> Çalışmakta olan Van de Graff jeneratörüne bir süre dokunmuş ve elektron kaybederek saçları havaya kalkmıştır.<br>• <b>Seda:</b> Kazağını hızlı bir şekilde çıkarırken elektronların kazağa geçmesi sonucu kolundaki tüyler diken diken olmuştur.<br><b>Buna göre hangi öğrenciler yaptıkları işlemlerden hemen sonra negatif yüklü hâle gelmiştir?</b>',
    ['Yalnız Ayşe', 'Yalnız Ezgi', 'Yalnız Seda', 'Ayşe ve Seda', 'Ezgi ve Seda'],
    ['Doğru! Elektron alan cisim negatif yüklenir. Ayşe halıdan elektron aldı; Ezgi ve Seda elektron kaybetti.', 'Ezgi elektron kaybetti: pozitif yüklendi.', 'Seda’nın elektronları kazağa geçti: pozitif yüklendi.', 'Seda elektron kaybetti, pozitif yüklendi.', 'İkisi de elektron kaybetti: pozitif yüklendiler.'],
    'Yükü elektronlar taşır. Elektron alan cisim negatif, elektron veren cisim pozitif yüklenir; protonlar yer değiştirmez.'),
  alkali: osym('2022-TYT', 'Aşağıda bazı element atomlarının temel hâldeki katman elektron dağılımı verilmiştir.<br>Li: 2e⁻ 1e⁻ · F: 2e⁻ 7e⁻ · Mg: 2e⁻ 8e⁻ 2e⁻ · Ar: 2e⁻ 8e⁻ 8e⁻ · Ca: 2e⁻ 8e⁻ 8e⁻ 2e⁻<br><b>Bu elementlerin periyodik sistemdeki yerleriyle ilgili aşağıdaki ifadelerden hangisi doğrudur?</b>',
    ['Mg ve Ca elementleri aynı grupta yer alır.', 'F elementi 2A (2. grup) grubundadır.', 'Li elementi 3. periyottadır.', 'Li ve F elementleri aynı grupta yer alır.', 'Ar ve Ca elementleri aynı periyotta yer alır.'],
    ['Doğru! İkisinin de son katmanında 2 elektron var: 2A grubu.', 'F’nin son katmanında 7 elektron var: 7A grubu.', 'Li’nin 2 katmanı var: 2. periyot.', 'Li 1A, F 7A grubunda: son katmanlarındaki elektron sayısı farklı.', 'Ar’ın 3, Ca’nın 4 katmanı var: periyotları farklı.'],
    'Katman sayısı periyodu, son katmandaki elektron sayısı grubu verir. Lityum da sodyum ve potasyum gibi son katmanında tek elektronla 1A grubundadır.'),
  refraction: osym('2025-TYT', 'Dalış eğitmeni Burak, eğitim teknesinde ayakta durmaktadır. Öğrencisi Mert ise dibi rahatlıkla görülen bir denizin içinde durgundur. Burak, B noktasından; Mert, M noktasından birbirlerine bakmaktadır.<br><b>Deniz suyunun kırılma indisinin havanınkinden büyük olduğu bilindiğine göre Burak’ın ve Mert’in birbirlerini gördükleri konumlar ile ilgili aşağıdakilerden hangisi doğru olabilir?</b> (Burak’ın Mert’i gördüğü konum · Mert’in Burak’ı gördüğü konum)',
    ['M’nin yukarısı · B’nin yukarısı', 'M’nin aşağısı · B’nin aşağısı', 'M’nin bulunduğu konum · B’nin aşağısı', 'M’nin yukarısı · B’nin bulunduğu konum', 'M’nin aşağısı · B’nin yukarısı'],
    ['Doğru! Sudan havaya çıkan ışık normalden uzaklaşır, Mert olduğundan yukarıda görünür. Havadan suya giren ışık normale yaklaşır, Burak da olduğundan yukarıda görünür.', 'İkisi de yukarıda görünür: göz, kırılan ışığı dümdüz geriye uzatır.', 'Kırılma olduğu için ikisi de gerçek yerinde görünmez.', 'Havadan suya giren ışık da kırılır; Burak gerçek yerinde görünmez.', 'Mert aşağıda değil yukarıda görünür: deniz bu yüzden sığ görünür.'],
    'Işık ortam değiştirirken kırılır. Göz ışığı geldiği doğrultuda geriye uzatır; bu yüzden suyun içindeki ve dışındaki cisimler karşı taraftan olduklarından yukarıda görünür.'),
  division: osym('2025-TYT', '<b>Bir bitki hücresindeki mitozla ilgili aşağıdaki ifadelerden hangisi doğrudur?</b>',
    ['Sitokinez, hücre plağı oluşumuyla gerçekleşir.', 'Profaz evresinde DNA replikasyonu gerçekleşir.', 'Profaz evresinde bir çift sentrozom oluşur.', 'Kromozomlar, anafaz evresinde ekvatoral düzlemde sıralanır.', 'Homolog kromozomlar metafaz evresinde kutuplara çekilir.'],
    ['Doğru! Bitki hücresi çeperi yüzünden boğumlanamaz; ortada hücre plağı oluşur.', 'DNA bölünmeden önce, interfazda eşlenir.', 'Bitki hücrelerinde sentrozom yoktur.', 'Kromozomlar metafazda ortaya dizilir; anafazda kutuplara çekilir.', 'Mitozda homologlar ayrılmaz; anafazda kardeş kromatitler kutuplara gider.'],
    'Mitozda DNA interfazda eşlenir, kromozomlar metafazda ortaya dizilir, anafazda kardeş kromatitler kutuplara gider. Bitki hücresinde sitokinez hücre plağıyla olur.'),
  biodiversity: osym('2025-TYT', '<b>Aşağıdakilerden hangisinin, biyolojik çeşitliliğin korunmasına katkı sağlaması <u>beklenmez</u>?</b>',
    ['Sazlık ve bataklık alanların kurutulmasının', 'Tarım ilaçlarının kullanımının azaltılmasının', 'Kontrolsüz avcılığın yasaklanmasının', 'Geri dönüşümün teşvik edilmesinin', 'Endemik türlerin korunmasının'],
    ['Doğru! Sulak alanlar pek çok türün yaşam alanıdır; kurutulunca o türler yok olur.', 'İlaç azalınca böcekler ve kuşlar zarar görmez: katkı sağlar.', 'Avcılık yasağı türlerin azalmasını önler: katkı sağlar.', 'Geri dönüşüm doğal alanlara olan baskıyı azaltır: katkı sağlar.', 'Endemik türler yalnız bir bölgede yaşar; korunmaları çeşitliliği korur.'],
    'Biyolojik çeşitliliği en çok yaşam alanlarının yok olması azaltır. Sulak alanları kurutmak, oradaki türlerin evini yok etmektir.')
}

/** The exam at the end of each experiment, about that experiment only. */
export const TESTS = {
  orbit: [
    EXAM.orbit,
    q('400 km yükseklikte dairesel yörüngede dolanan bir uyduya, kaçış hızından küçük olmak üzere daha büyük bir hız veriliyor. Uydunun yeni yörüngesi için ne söylenebilir?',
      ['Elips olur: uydu daha yükseğe çıkıp yine aynı noktaya döner', 'Daire kalır, uydu yalnızca daha hızlı döner', 'Uydu hemen uzaya kaçar', 'Uydu Dünya’ya düşer', 'Yörünge düz bir çizgiye dönüşür'],
      ['Doğru! Deneyde gördün: biraz fazla hız oval bir yörünge çizer.', 'Tam daire için tek bir hız vardır; fazlası yörüngeyi uzatır.', 'Kaçmak için kaçış hızı gerekir; bu hız ondan küçük.', 'Düşmek için hız azalmalı, artmamalı.', 'Çekim sürdükçe yol eğilir, düz olmaz.'],
      'Tam daire için gereken hızdan fazlası yörüngeyi elips yapar; kaçış hızına ulaşınca uydu geri dönmez.'),
    q('Uzay istasyonundaki astronotlar istasyonun içinde süzülür. Bunun asıl nedeni nedir?',
      ['Astronotlar da istasyon da sürekli serbest düşüştedir', 'O yükseklikte yerçekimi yoktur', 'İstasyonda hava olmadığı için', 'Dünya’dan çok uzak oldukları için çekim sıfırdır', 'İstasyonun manyetik alanı onları kaldırır'],
      ['Doğru! Hepsi birlikte Dünya’ya düşer ama yana gittikleri için yere yetişemez.', '400 km’de yerçekimi yerdekinin yaklaşık %89’u kadardır.', 'İstasyonun içi havayla doludur.', 'Çekim uzaklıkla azalır ama sıfır olmaz.', 'Süzülmenin manyetik alanla ilgisi yoktur.'],
      'Yörüngede her şey birlikte serbest düşer; bu yüzden ağırlıksız görünür.'),
    q('Aynı yükseklikte iki uydudan birinin kütlesi diğerinin iki katıdır. Dairesel yörüngede kalmaları için gereken hızlar için ne söylenebilir?',
      ['İkisi için de aynıdır', 'Ağır uydu iki kat hızlı gitmelidir', 'Ağır uydu yarı hızla gitmelidir', 'Hafif uydu hiç dönemez', 'Ağır uydunun hızı dört katı olmalıdır'],
      ['Doğru! Gereken hız yalnız Dünya’nın kütlesine ve uzaklığa bağlıdır, uydunun kütlesine bağlı değildir.', 'Kütle iki katına çıkınca çekim de iki katına çıkar; ikisi birbirini götürür.', 'Hız kütleye bağlı değildir.', 'Hafif uydu da aynı hızla döner.', 'Hız kütleye bağlı değildir.'],
      'Yörünge hızı uydunun kütlesine bağlı değildir; tüy ile gülle aynı yörüngede aynı hızla döner.'),
    q('Dairesel yörüngede sabit süratle dolanan bir uydu için I. Yerçekimi kuvveti uydu üzerinde iş yapmaz. II. Uyduya etki eden net kuvvet sıfırdır. III. Uydunun hız vektörü sürekli değişir. yargılarından hangileri doğrudur?',
      ['I ve III', 'Yalnız I', 'Yalnız II', 'II ve III', 'I, II ve III'],
      ['Doğru! Çekim hep harekete dik olduğu için iş yapmaz, sürat değişmez; ama yön her an döner.', 'III de doğru: sürat aynı kalsa da hızın yönü her an değişir.', 'Net kuvvet sıfır olsaydı uydu dümdüz giderdi; deneyde yerçekimini kapatınca gördün.', 'II yanlış: net kuvvet çekim kuvvetidir. I doğrudur, çünkü kuvvet harekete diktir.', 'II yanlış: yolu eğen net kuvvet, yerçekimidir.'],
      'Yerçekimi uydunun yolunu eğer ama harekete dik olduğu için iş yapmaz. Net kuvvet sıfır olsa uydu dümdüz giderdi.'),
    magenta('MC-TYT-FIZ-U01-K03-0009', 'Bir astronot, aynı taşı önce Dünya’da sonra Ay’da, eşit kollu terazi ve dinamometreyle ölçüyor. I. Eşit kollu terazinin ölçtüğü değer Dünya’da ve Ay’da aynıdır. II. Dinamometrenin ölçtüğü niceliğin SI birimi kilogramdır. III. Dinamometre Ay’da, Dünya’dakinden daha küçük bir değer gösterir. Bu ölçümlerle ilgili yargılardan hangileri doğrudur?',
      ['I ve III', 'Yalnız I', 'Yalnız II', 'I ve II', 'II ve III'],
      ['Doğru! Terazi kütleyi ölçer, kütle değişmez. Ay’ın çekimi küçük olduğu için ağırlık azalır.', 'III de doğru: Ay’ın çekimi küçük, taşın ağırlığı orada azdır.', 'Dinamometre ağırlığı ölçer; birimi newtondur.', 'II yanlış: dinamometre kuvvet ölçer, birimi newtondur.', 'II yanlış, I doğru: kütle her yerde aynıdır.'],
      'Kütle her yerde aynıdır, terazi onu ölçer. Ağırlık çekime bağlıdır, dinamometre onu newton olarak ölçer.')
  ],
  world: [
    EXAM.world,
    q('Bir gezegenin yıldızına uzaklığı 2 katına çıkarsa, gezegenin birim alanına düşen ışık nasıl değişir?',
      ['4’te 1’ine iner', 'Yarıya iner', 'Değişmez', '2 katına çıkar', '8’de 1’ine iner'],
      ['Doğru! Işık küre yüzeyine yayılır; yüzey uzaklığın karesiyle büyür.', 'Işık bir çizgiye değil, bir yüzeye yayılır: kare ile azalır.', 'Uzaklaştıkça gezegen soğudu; ışık azalır.', 'Uzaklaştıkça ışık azalır, artmaz.', 'Küp değil, kare ile azalır.'],
      'Işık uzaklığın karesiyle azalır: 2 kat uzak, 4 kat az ışık.'),
    q('Dünya’da sera etkisi hiç olmasaydı yüzeyin ortalama sıcaklığı yaklaşık kaç olurdu?',
      ['−18 °C', '15 °C', '0 °C', '100 °C', '−100 °C'],
      ['Doğru! Sera etkisi Dünya’yı yaklaşık 33 °C ısıtır: −18 °C yerine 15 °C.', '15 °C bugünkü ortalama; sera etkisiyle.', 'Biraz daha soğuk olurdu: yaklaşık −18 °C.', 'Bu suyun kaynama noktası.', 'Bu kadar soğuk olmazdı; Güneş ışığı yine gelir.'],
      'Sera etkisi olmasa Dünya yaklaşık −18 °C olurdu; hava ısıyı tutar ve 15 °C yapar.'),
    q('Mars, Dünya’dan soğuktur. Bunun iki nedeni hangi seçenekte birlikte verilmiştir?',
      ['Güneş’e daha uzaktır ve atmosferi çok incedir', 'Daha küçüktür ve kırmızıdır', 'Suyu çoktur ve hızlı döner', 'Çekirdeği soğuktur ve uydusu vardır', 'Güneş’e daha yakındır ve atmosferi kalındır'],
      ['Doğru! Az ışık alır ve ince havası ısıyı tutamaz.', 'Renk ve büyüklük asıl neden değildir.', 'Mars’ta sıvı su yok denecek kadar azdır.', 'Yüzey sıcaklığını Güneş ışığı ve hava belirler.', 'Tersi: daha uzak, havası ince.'],
      'Sıcaklığı uzaklık ve sera etkisi birlikte belirler; Mars’ta ikisi de soğutur.'),
    magenta('MC-TYT-BIY-U06-K04-0002', 'Atmosferdeki bazı gazlar, Güneş’ten gelen kısa dalga boylu ışınımın büyük bölümünün Dünya yüzeyine ulaşmasına izin verirken yer yüzeyinden yansıyan uzun dalga boylu (kızılötesi) ışınımın bir kısmını tutarak atmosferin ısınmasına neden olur. Bu olayla (sera etkisi) ilgili aşağıdaki ifadelerden hangisi yanlıştır?',
      ['Sera etkisi tamamen insan kaynaklı bir olay olup doğal süreçlerde hiç görülmez.', 'Karbondioksit, metan ve su buharı bu etkiye katkıda bulunan başlıca gazlardandır.', 'Fosil yakıtların yakılması atmosferdeki karbondioksit miktarını artırarak etkiyi güçlendirir.', 'Bu gazların atmosferdeki oranının artması ortalama yüzey sıcaklığının yükselmesine (küresel ısınmaya) yol açar.', 'Ormansızlaşma, atmosferdeki karbondioksitin fotosentezle tutulan miktarını azaltarak etkiyi artırabilir.'],
      ['Doğru, yanlış olan bu! Sera etkisi doğaldır ve Dünya’yı yaşanabilir tutar; insan onu güçlendirir.', 'Bu ifade doğru; bizden yanlış olanı istiyor.', 'Bu doğru: fosil yakıt karbondioksiti artırır.', 'Bu doğru: sera gazı artınca ortalama sıcaklık yükselir.', 'Bu doğru: ağaç azalınca daha az karbondioksit tutulur.'],
      'Sera etkisi doğal bir olaydır ve Dünya’yı yaşanabilir tutar. İnsan etkinlikleri onu güçlendirir, bu da küresel ısınmaya yol açar.')
  ],
  alkali: [
    EXAM.alkali,
    q('Fenolftalein damlatılmış suya sodyum atılınca su pembeleşir. Bu renk neyi gösterir?',
      ['Suda OH⁻ iyonları oluştu, çözelti bazik oldu', 'Suda asit oluştu', 'Sodyum suda boyandı', 'Su ısındığı için renk değişti', 'Hidrojen gazı pembe renklidir'],
      ['Doğru! 2Na + 2H₂O → 2NaOH + H₂; NaOH bir bazdır.', 'Fenolftalein asitte renksiz kalır.', 'Renk belirteçten gelir, metalden değil.', 'Renk sıcaklıktan değil, bazdan gelir.', 'Hidrojen renksizdir.'],
      'Alkali metal suyla baz (OH⁻) ve hidrojen oluşturur; fenolftalein bazda pembeleşir.'),
    q('Lityumdan potasyuma inildikçe suyla tepkime şiddetlenir. Bunun nedeni nedir?',
      ['Atom büyür, en dıştaki elektron daha kolay kopar', 'Atom küçülür, elektron daha sıkı tutulur', 'Elektron sayısı azalır', 'Metal daha ağır olduğu için suya daha hızlı batar', 'Potasyumun erime noktası daha yüksektir'],
      ['Doğru! Son elektron çekirdekten uzaklaşır, daha kolay verilir.', 'Tersi: aşağı indikçe atom büyür.', 'Aşağı indikçe elektron sayısı artar.', 'Şiddeti batmak değil, elektronun kolay kopması belirler.', 'Potasyumun erime noktası daha düşüktür.'],
      'Grupta aşağı inildikçe atom yarıçapı artar, iyonlaşma enerjisi azalır, tepkime şiddetlenir.'),
    q('Sodyum ve potasyum laboratuvarda neden gazyağı içinde saklanır?',
      ['Havadaki nem ve oksijenle tepkimeye girmesinler diye', 'Gazyağı onları daha parlak yapar', 'Erimesinler diye', 'Ağırlaşıp batsınlar diye', 'Kokularını gizlemek için'],
      ['Doğru! Havadaki su buharı ve oksijenle hemen tepkimeye girerler.', 'Gazyağı yalnız havadan korur.', 'Oda sıcaklığında zaten erimezler.', 'Saklamanın amacı havayla temasını kesmek.', 'Kokuyla ilgisi yoktur.'],
      'Alkali metaller çok etkindir; havayla temas etmesinler diye gazyağı altında saklanır.'),
    magenta('MC-TYT-KIM-U08-K01-0011', 'Aşağıdaki sulu çözeltilerden hangisine birkaç damla fenolftalein damlatıldığında çözelti pembe renk alır?',
      ['Kireç suyu [Ca(OH)₂]', 'Sirke', 'Limon suyu', 'Yemek tuzu çözeltisi', 'Şekerli su'],
      ['Doğru! Kireç suyu baziktir; deneydeki su gibi pembeleşir.', 'Sirke asittir; fenolftalein asitte renksiz kalır.', 'Limon suyu asittir; fenolftalein asitte renksiz kalır.', 'Sodyum klorür çözeltisi nötrdür, renk değişmez.', 'Şekerli su nötrdür, renk değişmez.'],
      'Fenolftalein asidik ve nötr ortamda renksiz, bazik ortamda pembedir.')
  ],
  // For the physics experiments (docs/AHMET.md): examSection(pad, ask, TESTS.circuit, say).
  circuit: [
    q('Pil, anahtar ve ampulden oluşan basit bir devrede ampermetre önce ampulün önüne, sonra arkasına bağlanıyor. Okunan değerler için ne söylenebilir?',
      ['İkisi eşittir', 'Ampulden önceki büyüktür', 'Ampulden sonraki büyüktür', 'Ampulden sonraki sıfırdır', 'Ampulün gücüne göre biri büyük olur'],
      ['Doğru! Tek yollu devrede akım her noktada aynıdır; ampul akımı değil enerjiyi dönüştürür.', 'Akım ampulde harcanmaz; harcanan enerjidir.', 'Ampul akım üretmez.', 'Sıfır olsaydı ampul yanmazdı.', 'Gücü ne olursa olsun tek yolda akım aynıdır.'],
      'Tek yollu devrede akım her yerde aynıdır. Ampulde azalan akım değil, elektrik enerjisidir.'),
    q('Direnci değişmeyen bir dirençten 1,5 V’luk pille 0,2 A akım geçiyor. Pil sayısı seri olarak 2’ye çıkarılırsa akım kaç amper olur?',
      ['0,4', '0,2', '0,1', '0,8', '1,5'],
      ['Doğru! Gerilim 3 V olur; I = V / R, akım da 2 katına çıkar.', 'Gerilim arttı, akım da artar.', 'Gerilim artınca akım azalmaz.', 'Gerilim 2 katına çıktı, akım da 2 katına çıkar; 4 katına değil.', 'Bu gerilimin sayısıdır, akımın değil.'],
      'Direnç aynı kalırsa akım gerilimle doğru orantılıdır: I = V / R.'),
    q('Pilin iki ucu ampule uğramadan bir telle birleştirilirse (kısa devre) ne olur?',
      ['Telden çok büyük akım geçer, tel ve pil ısınır', 'Akım sıfır olur', 'Ampul daha parlak yanar', 'Pilin gerilimi iki katına çıkar', 'Hiçbir şey değişmez'],
      ['Doğru! Telin direnci çok küçüktür, akım çok büyür. Bu yüzden tehlikelidir.', 'Tersi: direnç çok küçük, akım çok büyük olur.', 'Akım kolay yoldan, telden geçer; ampul söner.', 'Gerilim artmaz.', 'Pil hızla ısınır ve biter.'],
      'Kısa devrede direnç çok küçüktür; akım çok büyür ve tel ısınır. Sigorta bu yüzden vardır.')
  ],
  spring: [
    q('Bir yaya 100 g kütle asılınca periyot T oluyor. Aynı yaya 400 g kütle asılırsa periyot kaç T olur?',
      ['2', '4', '1', '1/2', '16'],
      ['Doğru! Periyot kütlenin kareköküyle artar: √4 = 2.', 'Uzama 4 katına çıkar ama periyot karekökle artar.', 'Kütle artınca salınım yavaşlar.', 'Kütle artınca periyot azalmaz, artar.', 'Karesi değil, karekökü alınır.'],
      'Yaylı sarkaçta T = 2π·√(m/k). Kütle 4 katına çıkınca periyot 2 katına çıkar.'),
    q('Yaya asılı bir kütle daha çok çekilip bırakılıyor. Yay esneklik sınırını aşmadığına göre periyot için ne söylenebilir?',
      ['Değişmez', 'Artar', 'Azalır', 'İki katına çıkar', 'Sıfır olur'],
      ['Doğru! Yol uzar ama yay daha kuvvetli çektiği için hız da artar; süre aynı kalır.', 'Yol uzar ama hız da artar.', 'Hız artar ama yol da uzar.', 'Çekme miktarı periyot formülünde yoktur.', 'Salınım sürer, periyot sıfır olamaz.'],
      'Yaylı sarkacın periyodu ne kadar çektiğine bağlı değildir; kütleye ve yaya bağlıdır.'),
    q('Yaya asılı bir kütle Dünya’dan Ay’a götürülüyor. Yayın denge durumundaki uzaması ve periyodu nasıl değişir?',
      ['Uzama azalır, periyot değişmez', 'İkisi de azalır', 'İkisi de değişmez', 'Uzama değişmez, periyot artar', 'Uzama artar, periyot azalır'],
      ['Doğru! Ağırlık azalır, yay daha az uzar. Periyot yalnız kütleye ve yaya bağlıdır.', 'Periyot formülünde yerçekimi yoktur.', 'Ay’da ağırlık azalır, yay daha az uzar.', 'Tersi: uzama azalır, periyot aynı kalır.', 'Ay’ın çekimi küçüktür, uzama artmaz.'],
      'Uzama x = m·g/k yerçekimine bağlıdır; periyot T = 2π·√(m/k) bağlı değildir.')
  ],
  faraday: [
    q('Yıldırım düşen bir otomobilin içindeki yolcuların korunmasının asıl nedeni nedir?',
      ['Yükün metal gövdenin dış yüzeyinden akması', 'Lastiklerin yalıtkan olması', 'Camların elektriği geçirmemesi', 'Otomobilin yerden yüksek olması', 'Koltukların kumaş olması'],
      ['Doğru! İletken gövde yükü dışında taşır, içeride elektrik alan oluşmaz.', 'Lastiksiz kafeste de içerisi korunuyordu; deneyde gördün.', 'Koruyan cam değil, çevredeki metaldir.', 'Yükseklik korumaz.', 'Koltuğun etkisi yoktur.'],
      'Faraday kafesi: yük iletkenin dış yüzeyinde kalır, içerideki elektrik alan sıfırdır. Koruyan lastik değil metaldir.'),
    q('Yüklü ve içi boş bir metal kürenin, yük dengesi kurulduğunda iç bölgesindeki elektrik alan nasıldır?',
      ['Sıfırdır', 'Yüzeydekinden büyüktür', 'Yüzeydekiyle aynıdır', 'Merkezde en büyüktür', 'Yükün işaretine göre değişir'],
      ['Doğru! Yükler dış yüzeye dağılır ve içerideki etkileri birbirini yok eder.', 'İçeride alan kalmaz.', 'Yüzeyin dışında alan vardır, içeride yoktur.', 'Merkezde de sıfırdır.', 'Yükün işareti fark etmez.'],
      'Dengedeki iletkenin içinde elektrik alan sıfırdır; yükler dış yüzeyde toplanır.'),
    q('Aşağıdaki kabinlerden hangisi, içindeki alıcıyı dışarıdaki elektrik alandan korur?',
      ['Bakır telden örülmüş sık kafes', 'Kalın plastik kutu', 'Cam fanus', 'Tahta sandık', 'Karton kutu'],
      ['Doğru! İletken kafesin yükleri yer değiştirip içerideki alanı yok eder; delikler küçükse kafes yeter.', 'Plastik yalıtkandır; yükleri serbestçe yer değiştiremez.', 'Cam yalıtkandır, alan içeri geçer.', 'Kuru tahta yalıtkandır, korumaz.', 'Karton yalıtkandır, korumaz.'],
      'Korumayı kalınlık değil iletkenlik sağlar: iletkende yükler yer değiştirip içerideki alanı yok eder.')
  ]
}
// Every experiment ends with a past ÖSYM question; the ones without an exam get it alone.
// Işığın kırılması had only its ÖSYM question (Ahmet's tour, issue 48).
TESTS.refraction = [
  q('Işık havadan suya eğik olarak geçiyor. Suyun kırılma indisi havanınkinden büyük olduğuna göre ışık için hangisi doğrudur?',
    ['Yavaşlar ve normale yaklaşarak kırılır', 'Hızlanır ve normalden uzaklaşarak kırılır', 'Yavaşlar ve normalden uzaklaşarak kırılır', 'Hızı değişmez, yalnız yönü değişir', 'Hiç kırılmadan doğrultusunu korur'],
    ['Doğru! Deneyde gördün: suya giren ışık normale yaklaştı; su ışığı yavaşlatır.', 'Suda ışık yavaşlar, hızlanmaz.', 'Yavaşlayan ışık normale yaklaşır, uzaklaşmaz.', 'Kırılmanın nedeni hızın değişmesidir.', 'Eğik gelen ışık ortam değiştirince kırılır.'],
    'Kırılma indisi büyük olan ortamda ışık yavaşlar ve normale yaklaşır. Su havadan yoğundur.'),
  q('Havuzun dibindeki bir para, kenardan bakan birine olduğundan nasıl görünür?',
    ['Daha yakında, yani daha sığda görünür', 'Daha derinde görünür', 'Olduğu yerde görünür', 'Hiç görünmez', 'Ters dönmüş görünür'],
    ['Doğru! Sudan havaya çıkan ışık normalden uzaklaşır; göz onu daha yukarıdan geliyor sanır.', 'Işık sudan çıkarken normalden uzaklaşır; görüntü yükselir, alçalmaz.', 'Kırılma görüntünün yerini değiştirir.', 'Işık sudan çıkıp göze ulaşır.', 'Düz bir su yüzeyi görüntüyü ters çevirmez.'],
    'Sudan havaya geçen ışık normalden uzaklaşır. Göz ışığı düz bir çizgide geliyor sandığı için cisim olduğundan sığ görünür. Kurtarma ekibinin hikayesi buydu.')
]
for (const [id, question] of Object.entries(OSYM)) (TESTS[id] ??= []).push(question)


/** Can sums up the topic from the answers of this student: what was right, then the reason behind what was not. */
async function summary(list, missed) {
  const known = list.filter(question => !missed.includes(question))
  const written = missed.length
    ? `${known.length ? `${known.length} soruyu hemen bildin. ` : ''}Aklında kalsın: ${missed.slice(0, 2).map(({ recap }) => recap).join(' ')}`
    : `Konuyu kavradın. Kısaca: ${list.slice(0, 2).map(({ recap }) => recap).join(' ')}`
  try {
    const response = await fetch('/api/ask', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(9000),
      body: JSON.stringify({ question: 'Konuyu özetle.', sum: { known: known.map(({ recap }) => recap), missed: missed.map(({ stem, recap }) => ({ stem, recap })) } })
    })
    return response.ok && (await response.json()).reply || written
  } catch { return written }
}

/**
 * The exam section: a short card, the questions one by one, then the result.
 * ask(question) must resolve with the original index first chosen (0 is right).
 * @returns {Promise<number>} questions right on the first try
 */
/** The exam a student takes stays three questions long: the past ÖSYM question comes last when there is one. */
export function examOf(list) {
  const past = list.filter(one => one.source?.startsWith('ÖSYM')).slice(0, 1)
  return [...list.filter(one => !past.includes(one)).slice(0, 3 - past.length), ...past]
}

export async function examSection(pad, ask, all, say) {
  const list = examOf(all)
  pad.mission('Sınav zamanı', `Bu deneyden ${list.length} soru. İlk denemede doğru bulduğun her soru tam puan. Yanlışta konu kartı açılır.`)
  say?.(`Şimdi sınav! ${list.length} soru, hepsi bu deneyden.`)
  await pad.choose('Sınava başla')
  let right = 0
  const missed = []
  for (const [i, question] of list.entries()) {
    if (await ask({ ...question, title: `Sınav ${i + 1}/${list.length} · ${question.source ?? 'YKS tarzı'}` }) === 0) right++
    else missed.push(question)
  }
  pad.mission('Can özetliyor…', 'Cevaplarına bakıp konuyu senin için topluyor.')
  const text = await summary(list, missed)
  pad.remember({ exam: `${right}/${list.length}`, summary: text })
  pad.mission(`Sınav bitti: ${right}/${list.length}`, 'Can’ın senin için özeti (Defterim’e de yazıldı):')
  const note = Object.assign(document.createElement('p'), { className: 'pd-summary', textContent: text })
  pad.root.querySelector('[data-page="mission"] .pd-tasks').before(note)
  say?.(text)
  await pad.choose('Devam')
  return right
}
