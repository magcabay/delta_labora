// Exam-style questions at the end of the ready experiments. Written by us in the style of YKS, not taken from ÖSYM.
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
