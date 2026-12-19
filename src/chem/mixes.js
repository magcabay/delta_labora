/** The free laboratory: eight things from the kitchen and checked results. Nothing here is invented by a model. */
export const THINGS = {
  water: { name: 'Su', type: 'water', color: 0x8fd0ea },
  vinegar: { name: 'Sirke', type: 'acid', color: 0xe6d9a2 },
  lemon: { name: 'Limon suyu', type: 'acid', color: 0xf0e68a },
  soda: { name: 'Karbonat', type: 'soda', color: 0xffffff, powder: true },
  salt: { name: 'Tuz', type: 'salt', color: 0xf4f8fb, powder: true },
  cabbage: { name: 'Mor lahana suyu', type: 'cabbage', color: 0x7a3fb0 },
  oil: { name: 'Sıvı yağ', type: 'oil', color: 0xe8b92e },
  bleach: { name: 'Çamaşır suyu', type: 'bleach', color: 0xdfe9b8 }
}
export const GUESSES = ['Köpürür', 'Rengi değişir', 'Karışır ya da ayrılır, o kadar', 'Tehlikeli, karıştırmam']
const FOAM = 0, COLOR = 1, CALM = 2, DANGER = 3

/** Every discovery needs a why. The first option is always the right one here; the laboratory shuffles them. */
export const MIXES = {
  gas: {
    title: 'Köpüren asit', result: FOAM, text: 'Köpürdü! Çıkan gaz karbondioksit.', stem: 'Köpükteki karbondioksitin karbonu nereden geldi?',
    options: ['Karbonattan', 'Sudan', 'Cam kaptan'], recap: 'Karbonatın formülü NaHCO₃, suyunki H₂O. Karbonun simgesi C.',
    why: ['Doğru. Karbonat NaHCO₃: içindeki C, asitle tepkimede CO₂ olarak ayrılır.', 'H₂O içinde C yok.', 'Cam bu tepkimeye girmez.'], home: 'Evde bir yetişkinle denenebilir.'
  },
  red: {
    title: 'Kızaran lahana', result: COLOR, text: 'Mor, kırmızıya döndü!', stem: 'Asit eklenince renk neden kızardı?',
    options: ['H⁺, boya molekülünün yapısını değiştirdi', 'Asidin içinde kırmızı boya vardı', 'Karışım çok ısındı'], recap: 'Sirke ve limon suyu kırmızı değildi. Değişen, lahananın kendi boyası.',
    why: ['Doğru. Boya, asitte kırmızı görünen biçime geçer. Yani lahana suyu bir belirteçtir.', 'Şişeye bak: eklediğin sıvı kırmızı değildi.', 'Sıcaklık neredeyse hiç değişmedi.'], home: 'Evde bir yetişkinle denenebilir.'
  },
  blue: {
    title: 'Mavileşen lahana', result: COLOR, text: 'Mor, mavi-yeşile döndü!', stem: 'Beyaz karbonat, moru neden maviye çevirdi?',
    options: ['Karbonat suda baziktir', 'Karbonatın rengi mavidir', 'Su mavi olduğu için'], recap: 'Lahana suyu asitte kızarır. Karbonat ise asidin tersi yönde davranır.',
    why: ['Doğru. Bazik ortamda aynı boya mavi-yeşil görünür.', 'Karbonat beyaz bir toz.', 'Bardaktaki su renksizdi.'], home: 'Evde bir yetişkinle denenebilir.'
  },
  layers: {
    title: 'İki kat', result: CALM, text: 'Karışmadılar. Yağ üstte bir kat oldu.', stem: 'Yağ neden üstte kaldı?',
    options: ['Yoğunluğu daha az', 'Daha ağır bir sıvı olduğu için', 'Daha sıcak olduğu için'], recap: 'Az yoğun olan üste çıkar. Yağın yoğunluğu yaklaşık 0,92 g/cm³, suyunki 1 g/cm³.',
    why: ['Doğru: 0,92, 1’den küçük. Molekülleri suyla karışmadığı için de ayrı durur.', 'Tam tersi: aynı hacimde yağ daha hafif.', 'İkisi de oda sıcaklığında.'], home: 'Evde denenebilir.'
  },
  sinks: {
    title: 'Dibe çöken toz', result: CALM, text: 'Toz çözünmedi, yağın dibine çöktü.', stem: 'Suda çözünen toz yağda neden çözünmedi?',
    options: ['Yağ, tozun iyonlarını ayıramaz', 'Yağ çok soğuktu', 'Toz yağda görünmez oldu'], recap: 'Su molekülünün bir ucu artı, bir ucu eksidir ve iyonları çeker. Yağ molekülünde böyle uçlar yok.',
    why: ['Doğru. Su kutupludur ve iyonları çekip ayırır; yağ kutupsuzdur.', 'Isıtsan da çözünmez.', 'Dibe bak: tanecikler duruyor.'], home: 'Evde denenebilir.'
  },
  dissolves: {
    title: 'Kaybolan tanecikler', result: CALM, text: 'Toz gözden kayboldu: çözündü.', stem: 'Toz yok mu oldu?',
    options: ['Hayır, iyonlarına ayrılıp dağıldı', 'Evet, artık hiçbir yerde yok', 'Buharlaşıp uçtu'], recap: 'Tuzlu suyun tadını düşün. Suyu buharlaştırsan dipte ne kalır?',
    why: ['Doğru. Su uçunca toz yeniden ortaya çıkar; madde kaybolmaz.', 'Tuzlu su neden tuzlu o zaman?', 'Tuz oda sıcaklığında buharlaşmaz.'], home: 'Evde denenebilir.'
  },
  powders: {
    title: 'İki kuru toz', result: CALM, text: 'İki beyaz toz yan yana duruyor. Başka bir şey olmadı.', stem: 'Bu nasıl bir değişim?',
    options: ['Fiziksel: iki madde de aynı kaldı', 'Kimyasal: yeni bir madde oluştu', 'Hiç karışmadılar, hâlâ ayrılar'], recap: 'Kimyasal değişimde yeni bir madde oluşur: gaz, renk ya da ısı gibi bir iz bırakır.',
    why: ['Doğru. Yeni madde yok, yalnız bir karışım var.', 'Gaz, renk ya da ısı gördün mü?', 'Tanecikler birbirine karıştı, ama ikisi de kendisi.'], home: 'Evde denenebilir.'
  },
  dilute: {
    title: 'Yalnız karıştı', result: CALM, text: 'Sıvılar karıştı, başka bir şey olmadı.', stem: 'Yeni bir madde oluştu mu?',
    options: ['Hayır, yalnız birbirine dağıldılar', 'Evet, görünmez bir gaz oluştu', 'Evet, su yok oldu'], recap: 'Yeni madde iz bırakır: köpük, renk değişimi ya da ısı.',
    why: ['Doğru. Karışım seyreldi ama maddeler aynı kaldı.', 'Kabarcık hiç görmedin.', 'Su hâlâ karışımın içinde.'], home: 'Evde denenebilir.'
  },
  chlorine: {
    title: 'Zehirli gaz', result: DANGER, text: 'Dur! Çamaşır suyu ile asit birleşince zehirli klor gazı çıkar. Nefes yolunu yakar.', stem: 'Asit, çamaşır suyundan neden gaz çıkarır?',
    options: ['H⁺, çamaşır suyundaki maddeyi klora dönüştürür', 'Çamaşır suyu çok soğuk olduğu için', 'Her karışım gaz çıkarır'], recap: 'Çamaşır suyunda klorlu bir madde var: NaClO. Asit ona H⁺ veriyor.',
    why: ['Doğru. Bu yüzden iki temizlik ürünü asla karıştırılmaz. Zehir Danışma: 114.', 'Sıcaklığın bununla ilgisi yok.', 'Tuz ile su gaz çıkarmadı, hatırla.'], home: 'Evde asla deneme.'
  },
  bleach: {
    title: 'Çamaşır suyu kuralı', result: DANGER, text: 'Dur! Çamaşır suyu hiçbir maddeyle karıştırılmaz. Deriyi ve boyayı parçalar, bazı maddelerle zehirli gaz verir.', stem: 'Temizlik ürünlerini neden “nasıl olsa bir şey olmaz” diye karıştırmayız?',
    options: ['İçindekileri bilmeden sonucu bilemeyiz', 'Rengi çirkin olur', 'Daha pahalıya gelir'], recap: 'Sirke de zararsız görünür ama çamaşır suyuyla zehirli gaz verir.',
    why: ['Doğru. Önce etiket okunur; bilinmeyen karışım yapılmaz.', 'Asıl sorun renk değil, güvenlik.', 'Asıl sorun para değil, güvenlik.'], home: 'Evde asla deneme.'
  }
}

/** Key of MIXES for two different things, in any order. */
export function mixOf(a, b) {
  const types = [THINGS[a].type, THINGS[b].type], has = type => types.includes(type), powders = [a, b].filter(id => THINGS[id].powder).length
  if (has('bleach')) return has('acid') ? 'chlorine' : 'bleach'
  if (has('acid') && has('soda')) return 'gas'
  if (has('oil')) return powders ? 'sinks' : 'layers'
  if (has('cabbage') && has('acid')) return 'red'
  if (has('cabbage') && has('soda')) return 'blue'
  return ['dilute', 'dissolves', 'powders'][powders]
}
