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

const q = (stem, options, why, recap) => ({ title: 'YKS tarzı soru', correct: 0, stem, options, why, recap })

/** The exam at the end of each ready experiment: the YKS question above and three more from the same experiment. */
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
      'Yörünge hızı uydunun kütlesine bağlı değildir; tüy ile gülle aynı yörüngede aynı hızla döner.')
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
      'Sıcaklığı uzaklık ve sera etkisi birlikte belirler; Mars’ta ikisi de soğutur.')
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
      'Alkali metaller çok etkindir; havayla temas etmesinler diye gazyağı altında saklanır.')
  ]
}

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
export async function examSection(pad, ask, list, say) {
  pad.mission('Sınav zamanı', `Bu deneyden ${list.length} soru. İlk denemede doğru bulduğun her soru tam puan. Yanlışta konu kartı açılır.`)
  say?.(`Şimdi sınav! ${list.length} soru, hepsi bu deneyden.`)
  await pad.choose('Sınava başla')
  let right = 0
  const missed = []
  for (const [i, question] of list.entries()) {
    if (await ask({ ...question, title: `Sınav ${i + 1}/${list.length} · YKS tarzı` }) === 0) right++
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
