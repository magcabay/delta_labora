// Formula card, skills and questions of every experiment. The keys are the page ids of "Defterim" (src/core/journal.js).
// skills: names from "Fen Bilimleri Alan Becerileri" of the Türkiye Yüzyılı Maarif Modeli (tymm.meb.gov.tr).
// questions: ids of the Magenta TYT question bank; scripts/magenta.mjs copies them into src/assets/magenta.json.
export const STUDY = {
  'chem-lab': {
    title: 'Suya atılan metaller', area: 'Kimya', topic: 'alkali metaller, asit ve baz',
    formulas: [['2M + 2H₂O → 2MOH + H₂', 'M yerine Li, Na ya da K gelir. Çıkan gaz hidrojendir.'], ['K > Na > Li', 'Atom yarıçapı ve tepkime şiddeti grupta aşağı indikçe artar.'], ['Li > Na > K', 'İyonlaşma enerjisi aşağı indikçe azalır: elektron kolay kopar.'], ['OH⁻ → bazik', 'Fenolftalein bazda pembe, asitte ve nötrde renksizdir.']],
    skills: ['Bilimsel gözlem', 'Bilimsel gözleme dayalı tahmin', 'Tümevarımsal akıl yürütme', 'Kanıt kullanma'],
    questions: ['KIM-U08-K01-0001', 'KIM-U08-K01-0003', 'KIM-U08-K01-0005', 'KIM-U08-K01-0012', 'KIM-U02-K03-0018']
  },
  'orbit-lab': {
    title: 'Uyduyu yörüngeye oturt', area: 'Uzay', topic: 'kütle, ağırlık ve yerçekimi',
    formulas: [['v = √(G·M / r)', 'Tam daire hızı. Uydunun kütlesi formülde yoktur. 400 km için 7,7 km/s.'], ['F = G·M·m / r²', 'Uzaklık 2 katına çıkarsa çekim 4’te 1’e iner.'], ['G = m·g', 'Ağırlık. Kütle her yerde aynı, ağırlık g’ye bağlıdır. Buradaki G ağırlıktır, çekim sabiti değil.']],
    skills: ['Hipotez oluşturma', 'Deney yapma', 'Bilimsel model oluşturma', 'Kanıt kullanma'],
    questions: ['FIZ-U03-K03-0001', 'FIZ-U01-K03-0006', 'FIZ-U03-K02-0006', 'FIZ-U09-K04-0001']
  },
  'world-lab': {
    title: 'Gezegenini şekillendir', area: 'Uzay', topic: 'sera etkisi ve iklim',
    formulas: [['ışık ∝ 1 / d²', 'Yıldıza uzaklık 2 katına çıkarsa birim alana düşen ışık 4’te 1’e iner.'], ['T(K) = T(°C) + 273', 'Kelvin ile Celsius arasındaki geçiş.'], ['T = 278,6 · (1 − A)^¼ / √d + sera', 'Deneydeki model. A: yansıtma, d: uzaklık (AB), sera: havanın tuttuğu ısı (K).']],
    skills: ['Bilimsel veriye dayalı tahmin', 'Bilimsel model oluşturma', 'Bilimsel çıkarım yapma', 'Kanıt kullanma'],
    questions: ['KIM-U05-K02-0009', 'KIM-U05-K02-0010', 'KIM-U05-K02-0017', 'BIY-U06-K02-0003', 'BIY-U06-K04-0005']
  },
  'optics-lab': {
    title: 'Işığın kırılması', area: 'Fizik', topic: 'kırılma ve tam yansıma',
    formulas: [['n₁·sin θ₁ = n₂·sin θ₂', 'Snell yasası. Açılar normale göre ölçülür.'], ['n = c / v', 'Kırılma indisi: ışık suda 1,33 kat yavaştır.'], ['sin θs = n₂ / n₁', 'Sınır açısı. Yalnız çok kırandan az kırana geçerken tam yansıma olur.']],
    skills: ['Deney yapma', 'Bilimsel veriye dayalı tahmin', 'Tümevarımsal akıl yürütme'],
    questions: ['FIZ-U10-K05-0003', 'FIZ-U10-K05-0011', 'FIZ-U10-K07-0003', 'FIZ-U10-K05-0018', 'FIZ-U10-K05-0020']
  },
  circuit: {
    title: 'Elektrik devresi', area: 'Fizik', topic: 'elektrik devreleri',
    formulas: [['I = V / R', 'Ohm yasası. Direnç aynıysa gerilim 2 kat, akım 2 kat.'], ['Seri: R = R₁ + R₂', 'Akım her yerde aynıdır, gerilim paylaşılır.'], ['Paralel: 1/R = 1/R₁ + 1/R₂', 'Gerilim aynıdır, akım paylaşılır.'], ['P = V · I', 'Güç: bir saniyede dönüşen enerji.']],
    skills: ['Deney yapma', 'Kanıt kullanma', 'Bilimsel sorgulama'],
    questions: ['FIZ-U07-K01-0010', 'FIZ-U07-K02-0003', 'FIZ-U07-K02-0007', 'FIZ-U07-K02-0002', 'FIZ-U07-K02-0008']
  },
  spring: {
    title: 'Yay ve kütle', area: 'Fizik', topic: 'yay ve kuvvet',
    formulas: [['F = k · x', 'Hooke yasası: yay, kuvvetle doğru orantılı uzar.'], ['x = m·g / k', 'Asılı kütlede uzama. Ay’da g küçük, uzama az.'], ['T = 2π · √(m / k)', 'Periyot. Kütle 4 kat, periyot 2 kat. g formülde yoktur.']],
    skills: ['Deney yapma', 'Bilimsel veriye dayalı tahmin', 'Bilimsel çıkarım yapma'],
    questions: ['FIZ-U03-K02-0003', 'FIZ-U03-K03-0018', 'FIZ-U03-K02-0008']
  },
  faraday: {
    title: 'Yıldırım kafesi', area: 'Fizik', topic: 'elektrostatik',
    formulas: [['E(iç) = 0', 'Dengedeki iletkenin içinde elektrik alan sıfırdır.'], ['Yük dış yüzeyde', 'İletkende fazla yük dış yüzeye dağılır.'], ['q₁ + q₂ = q₁′ + q₂′', 'Dokunmada toplam yük korunur; özdeş küreler eşit paylaşır.']],
    skills: ['Hipotez oluşturma', 'Deney yapma', 'Bilimsel sorgulama'],
    questions: ['FIZ-U06-K02-0011', 'FIZ-U06-K02-0003', 'FIZ-U06-K01-0010', 'FIZ-U06-K02-0004', 'FIZ-U06-K01-0012']
  },
  'piano-lab': {
    title: 'Piyano: oktavın sırrı', area: 'Müzik', topic: 'ses dalgaları',
    formulas: [['f = 440 · 2^(n/12)', 'n: La4’ten kaç yarım ses uzakta. 12 yarım ses = 2 kat frekans.'], ['v = λ · f', 'Dalga hızı. Aynı havada frekans artarsa dalga boyu kısalır.'], ['T = 1 / f', 'Periyot: bir titreşimin süresi.']],
    skills: ['Bilimsel gözlem', 'Tümevarımsal akıl yürütme', 'Bilimsel çıkarım yapma'],
    questions: ['FIZ-U09-K01-0014', 'FIZ-U09-K01-0001', 'FIZ-U09-K04-0003', 'FIZ-U09-K04-0004']
  },
  'guitar-lab': {
    title: 'Gitar: telin sesi', area: 'Müzik', topic: 'dalgalar',
    formulas: [['f = 1 / (2L) · √(T / μ)', 'L: tel boyu, T: gerginlik, μ: bir metrenin kütlesi.'], ['L yarıya → f 2 kat', '12. perde telin ortasıdır: bir oktav yukarı.'], ['v = λ · f', 'Frekans sesin inceliğini, genlik şiddetini belirler.']],
    skills: ['Deney yapma', 'Bilimsel çıkarım yapma', 'Kanıt kullanma'],
    questions: ['FIZ-U09-K01-0001', 'FIZ-U09-K01-0002', 'FIZ-U09-K01-0004', 'FIZ-U09-K04-0004']
  },
  'bio-lab': {
    title: 'Hücre bölünmesi', area: 'Biyoloji', topic: 'mitoz ve mayoz',
    formulas: [['Mitoz: 2n → 2 hücre, 2n', 'Kromozom sayısı değişmez.'], ['Mayoz: 2n → 4 hücre, n', 'Kromozom sayısı yarıya iner.'], ['hücre sayısı = 2ⁿ', 'Bir hücre n kez mitoz geçirirse. Buradaki n bölünme sayısıdır.'], ['evrenin süresi = sayılan / toplam · 24 saat', 'Çok görülen evre uzun süren evredir.']],
    skills: ['Bilimsel gözlem', 'Sınıflandırma', 'Bilimsel çıkarım yapma'],
    questions: ['BIY-U04-K02-0001', 'BIY-U04-K02-0009', 'BIY-U04-K01-0018', 'BIY-U04-K01-0010', 'BIY-U04-K02-0003']
  },
  'field-lab': {
    title: 'Biyoçeşitlilik', area: 'Biyoloji', topic: 'canlılar ve ekosistem',
    formulas: [['tür zenginliği = farklı tür sayısı', 'Canlı sayısı aynı olsa da tür sayısı değişebilir.'], ['yoğunluk = birey sayısı / alan', 'Popülasyon yoğunluğu.'], ['Cins tür', 'İkili adlandırma: cins büyük, tür küçük harfle başlar ve eğik yazılır.']],
    skills: ['Sınıflandırma', 'Operasyonel tanımlama', 'Kanıt kullanma'],
    questions: ['BIY-U03-K01-0001', 'BIY-U03-K01-0009', 'BIY-U06-K03-0001', 'BIY-U06-K03-0002', 'BIY-U06-K01-0003']
  }
}

/** Questions whose answer can be seen in the experiment, and what to look at there. The others have no such button. */
export const TRY = {
  'KIM-U08-K01-0001': 'Alkali metal suyla tepkimeye girince hidroksit oluşur. Belirtecin rengine bak: çözelti neye dönüştü?',
  'KIM-U02-K03-0018': 'Sodyum ile potasyumu karşılaştır: hangisi elektronunu daha kolay veriyor? Bu, metalik karakterin ölçüsüdür.',
  'FIZ-U03-K03-0001': 'Yerçekimini kapatınca uydunun nasıl gittiğine bak: kuvvet yoksa hareket değişir mi?',
  'FIZ-U03-K02-0006': 'Uyduya hiçbir şey değmiyor. Yolunu ne eğiyor? Yerçekimini kapatıp karşılaştır.',
  'KIM-U05-K02-0010': 'Sera sürgüsünü artır ve sıcaklığa bak: ısı neden uzaya kaçamıyor?',
  'BIY-U06-K04-0005': 'Sera sürgüsünü artır: sıcaklığı ne değiştiriyor? Bunun ozonla bir ilgisi var mı, düşün.',
  'FIZ-U10-K05-0003': 'Işığı sudan havaya gönder: normale yaklaşıyor mu, uzaklaşıyor mu? Hangi ortamda daha hızlı?',
  'FIZ-U10-K05-0011': 'Işığı suyun içine hapset. Tam yansıma hangi açıdan sonra başlıyor? Tablodaki açılarla karşılaştır.',
  'FIZ-U10-K07-0003': 'Işığı suyun içine hapset: tam yansıma için gelme açısı sınır açısından büyük mü olmalı, küçük mü?',
  'FIZ-U10-K05-0020': 'Işığı havadan suya gönder: yavaşladığı ortamda normale yaklaşıyor mu?',
  'FIZ-U07-K01-0010': 'İki ayrı pille akımı ölç. Gerilimi akıma böl: sonuç değişiyor mu?',
  'FIZ-U07-K02-0003': 'Devreyi kur ve anahtarı aç, kapat: ampul ne zaman yanıyor? Akımın yolu kapalı mı?',
  'FIZ-U07-K02-0008': 'Akımı ampulden önce ve sonra ölç: seri bir devrede iki yerde farklı mı?',
  'FIZ-U03-K02-0003': 'Farklı kütleler as ve uzamayı ölç: ağırlık 2 katına çıkınca uzama kaç kat oluyor?',
  'FIZ-U03-K02-0008': 'Aynı kütleyi bir de Ay’da as: uzama hangi oranda azaldı?',
  'FIZ-U06-K02-0011': 'Yıldırım metal kafese düşünce yük nereden toprağa gidiyor? İzle.',
  'FIZ-U06-K02-0003': 'Yıldırımın yolunu izle: yük toprağa neyin üzerinden akıyor?',
  'BIY-U04-K01-0010': 'Hücrenin bölünmesini izle: kromozom sayısı bölünmeden sonra değişiyor mu?',
  'BIY-U04-K01-0018': 'Hücrenin bölünmesini izle: bir mitozdan kaç hücre çıkıyor, kromozom sayısı ne oluyor?',
  'BIY-U04-K02-0001': 'Karşılaştır adımında mitoz ile mayozu yan yana gör: kaç hücre, kaç kromozom?',
  'BIY-U04-K02-0003': 'Karşılaştır adımında mayozun sonundaki hücrelere bak.',
  'BIY-U04-K02-0009': 'Karşılaştır adımında mitoz ile mayozu yan yana gör: kaç hücre, kaç kromozom?'
}
