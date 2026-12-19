// The exam at the end of the physics experiments, like TESTS in src/chem/exam.js: one YKS-style question and three more.
// Written by us in the style of YKS, not taken from ÖSYM. The first option is the right one; the scenes shuffle them.
// A stem is HTML in the tablet: <br> puts the numbered claims on their own lines, as in the exam booklet.
const q = (stem, options, why, recap) => ({ title: 'YKS tarzı soru', correct: 0, stem, options, why, recap })

export const PHYSICS_TESTS = {
  circuit: [
    q('Bir üreteç, bir anahtar, bir lamba ve iki ampermetreden oluşan seri devrede A₁ lambadan önce, A₂ lambadan sonra bağlıdır. Anahtar kapalıyken üretecin gerilimi iki katına çıkarılıyor. Lambanın direnci değişmediğine göre<br>I. A₁ ile A₂ aynı değeri gösterir.<br>II. A₁’in gösterdiği değer iki katına çıkar.<br>III. Lambanın gücü iki katına çıkar.<br>yargılarından hangileri doğrudur?',
      ['I ve II', 'Yalnız I', 'Yalnız II', 'I, II ve III', 'II ve III'],
      ['Doğru! Seri devrede akım her noktada aynıdır, iki ampermetre de aynı değeri gösterir. I = V / R: gerilim iki katı olunca akım da iki katı olur. Güç ise P = V·I olduğundan dört katına çıkar.',
        'II de doğru: direnç aynıyken gerilim iki katına çıkınca akım da iki katına çıkar (I = V / R).',
        'I de doğru: akım lambada harcanmaz, lambadan önce ve sonra aynıdır. Deneyde iki ölçüm de aynı çıktı.',
        'III yanlış: P = V·I. Hem gerilim hem akım iki katına çıktığı için güç dört katına çıkar.',
        'I de doğru, III ise yanlış: güç iki katına değil, dört katına çıkar.'],
      'Seri devrede akım her yerde aynıdır. I = V / R: gerilim iki katı olursa akım iki katı, güç (V·I) dört katı olur.'),
    q('Direnci 10 Ω olan bir lamba 3 V’luk bir üretece bağlanıyor. Devreden geçen akım kaç amperdir?',
      ['0,3', '30', '3', '0,03', '13'],
      ['Doğru! I = V / R = 3 / 10 = 0,3 A. Deneyde 3 V’ta ampermetre de 0,3 A gösterdi.', 'Gerilimle direnç çarpılmaz, bölünür: I = V / R.', 'I = 3 / 10; sonuç 1’den küçük olur.', 'Bir basamak kaydı: 3 / 10 = 0,3.', 'Gerilim ile direnç toplanmaz: I = V / R.'],
      'Ohm yasası: I = V / R. Gerilim artarsa akım artar, direnç artarsa akım azalır.'),
    q('Bir üretece seri bağlı iki özdeş lambadan biri duyundan çıkarılıyor. Diğer lamba için ne söylenebilir?',
      ['Söner, çünkü devre açılır', 'Daha parlak yanar', 'Aynı parlaklıkta yanmaya devam eder', 'Daha sönük yanar', 'Önce parlar, sonra yanmaya devam eder'],
      ['Doğru! Seri devrede akımın tek yolu vardır; yol kopunca akım hiçbir yerden geçmez. Deneyde anahtarı açınca ampul böyle söndü.', 'Akımın geçeceği yol kalmadı; lamba yanamaz.', 'Seri devrede bir lamba çıkınca devre açılır.', 'Akım hiç geçmez, lamba tamamen söner.', 'Yol açıldığı an akım durur.'],
      'Seri devrede akımın tek yolu vardır. Bir yer açılırsa (anahtar, çıkan lamba, kopan tel) bütün devrede akım durur.'),
    q('Evlerdeki sigorta devreye nasıl bağlanır ve görevi nedir?',
      ['Seri bağlanır; akım çok artınca teli eriyip devreyi açar', 'Paralel bağlanır; fazla akımı üzerinden geçirir', 'Seri bağlanır; gerilimi artırır', 'Lambanın yerine bağlanır; ışık verir', 'Paralel bağlanır; akımı hiç kesmez'],
      ['Doğru! Sigorta bütün akımın geçtiği yola seri konur. Kısa devrede akım çok artar, ince tel ısınıp erir ve devre açılır.', 'Sigorta fazla akımı taşımak için değil, kesmek için vardır.', 'Sigorta gerilimi değiştirmez; yalnız fazla akımda devreyi açar.', 'Sigorta ışık vermez; deneyde ampulden ayrı bir parçaydı.', 'Sigortanın tek görevi fazla akımda devreyi kesmektir.'],
      'Sigorta devreye seri bağlanır. Kısa devrede akım çok artar; sigorta teli erir, devre açılır ve kablolar ısınıp yanmaz.')
  ],
  spring: [
    q('Yay sabiti k olan bir yayın ucuna m kütleli bir cisim asılıyor; cisim aşağı yukarı basit harmonik hareket yapıyor. Buna göre<br>I. Cismin kütlesi 4 katına çıkarılırsa periyot 2 katına çıkar.<br>II. Genlik 2 katına çıkarılırsa periyot 2 katına çıkar.<br>III. Düzenek Ay’a götürülürse periyot değişmez.<br>yargılarından hangileri doğrudur?',
      ['I ve III', 'Yalnız I', 'Yalnız III', 'I ve II', 'I, II ve III'],
      ['Doğru! T = 2π·√(m / k). Kütle 4 katı olunca periyot √4 = 2 katı olur. Formülde genlik ve g yok: genlik değişince de, Ay’da da periyot aynı kalır.',
        'III de doğru: yaylı sarkacın periyodunda g yok. Ay’da yay daha az uzar ama periyot aynı kalır.',
        'I de doğru: T = 2π·√(m / k), kütle 4 katı olunca periyot 2 katı olur.',
        'II yanlış: deneyde 6 cm çekince de periyot aynı kaldı. Yol uzar ama kütle daha hızlı gider.',
        'II yanlış: periyot genliğe bağlı değildir.'],
      'T = 2π·√(m / k): periyot yalnız kütleye ve yay sabitine bağlıdır; genliğe ve yerçekimine bağlı değildir.'),
    q('Yay sabiti 20 N/m olan bir yaya 400 g kütleli bir cisim asılıyor. Yay kaç cm uzar? (g = 10 m/s²)',
      ['20', '2', '8', '50', '0,2'],
      ['Doğru! Ağırlık m·g = 0,4 · 10 = 4 N. x = 4 / 20 = 0,2 m = 20 cm. Deneyde 400 g ile 19,6 cm ölçtün (g = 9,8).', 'Kütleyi kilograma çevir: 400 g = 0,4 kg. x = m·g / k = 0,2 m.', 'x = m·g / k: k ile çarpılmaz, k’ye bölünür.', 'x = 4 N / 20 N/m = 0,2 m; bu 20 cm eder.', 'Sonuç metre cinsinden 0,2; santimetre sorulduğu için 20.'],
      'Yaydaki uzama x = m·g / k. Kütle 2 katına çıkarsa uzama da 2 katına çıkar.'),
    q('Aynı kütle, yay sabiti daha büyük (daha sert) bir yaya asılıp salındırılıyor. Periyot için ne söylenebilir?',
      ['Azalır, cisim daha hızlı salınır', 'Artar, cisim daha yavaş salınır', 'Değişmez', 'Sıfır olur, cisim salınmaz', 'Yalnız genlik değiştiği için periyot artar'],
      ['Doğru! T = 2π·√(m / k): k büyüyünce periyot küçülür. Sert yay cismi daha güçlü çeker, cisim daha çabuk döner.', 'k paydada: sert yayda periyot kısalır.', 'Periyot yay sabitine bağlıdır.', 'Sert yay da salınır, yalnız daha hızlı.', 'Periyot genliğe bağlı değildir; k büyüyünce azalır.'],
      'T = 2π·√(m / k): kütle artarsa periyot artar, yay sertleşirse (k artarsa) periyot azalır.'),
    q('Yaya asılı ve aşağı yukarı salınan bir cismin hızı nerede en büyüktür?',
      ['Denge noktasından geçerken', 'En alt noktada', 'En üst noktada', 'İki uç noktada da', 'Her yerde aynıdır'],
      ['Doğru! Uç noktalarda cisim bir an durur ve döner. Yay onu denge noktasına doğru hızlandırır; hız en çok denge noktasında olur.', 'En altta cisim bir an durup geri döner; hızı sıfırdır.', 'En üstte de cisim bir an durur.', 'Uçlarda hız sıfırdır, en büyük değil.', 'Cisim uçlarda yavaşlar, ortada hızlanır.'],
      'Basit harmonik harekette hız uçlarda sıfır, denge noktasında en büyüktür; ivme ise uçlarda en büyüktür.')
  ],
  faraday: [
    q('İçi boş, iletken bir küre yükleniyor. Kürenin içinde, duvarlarına değmeyen yüksüz bir elektroskop vardır. Buna göre<br>I. Yükler kürenin dış yüzeyinde toplanır.<br>II. Kürenin içinde elektrik alanı sıfırdır.<br>III. İçerideki elektroskopun yaprakları açılır.<br>yargılarından hangileri doğrudur?',
      ['I ve II', 'Yalnız I', 'Yalnız II', 'I, II ve III', 'II ve III'],
      ['Doğru! Aynı işaretli yükler birbirini iter ve iletkenin dış yüzeyine dağılır. İçerideki alan sıfır olur; bu yüzden içerideki elektroskop etkilenmez, yaprakları kapalı kalır.',
        'II de doğru: deneyde metal kafesin içindeki sensör 0 kV/m gösterdi.',
        'I de doğru: iletkende yük dış yüzeyde toplanır.',
        'III yanlış: içeride alan sıfır olduğu için elektroskop etkilenmez, yaprakları açılmaz.',
        'I de doğru, III ise yanlış: içerideki elektroskop etkilenmez.'],
      'İletkende yük dış yüzeyde toplanır, içerideki elektrik alanı sıfırdır. Faraday kafesi içini bu yüzden korur.'),
    q('Gök gürültülü bir havada açık arazide yakalanan biri için en güvenli yer hangisidir?',
      ['Camları kapalı, metal gövdeli bir arabanın içi', 'Tek başına duran bir ağacın altı', 'Açık bir alanın ortası', 'Plastik bir çadırın içi', 'Metal bir direğin dibi'],
      ['Doğru! Metal gövde bir Faraday kafesidir: yük dıştan geçip toprağa gider, içerisi korunur. Deneyde arabanın içi 0 kV/m çıktı.', 'Yıldırım çoğu zaman yüksek ve yalnız duran şeylere düşer; ağacın altı tehlikelidir.', 'Açık alanda en yüksek nokta sen olabilirsin.', 'Plastik yalıtkandır; deneyde plastik kabinin içi 480 kV/m çıktı.', 'Direk yıldırımı çeker; dibinde durmak tehlikelidir.'],
      'Metal kabuk yükü dışından toprağa iletir, içini korur. Plastik koruyamaz; yüksek ve yalnız duran şeylerden uzak dur.'),
    q('Asansörde ya da metal kaplı bir odada cep telefonu çoğu zaman çekmez. Bunun nedeni nedir?',
      ['Metal kabuk elektromanyetik dalgaların içeri girmesini engeller', 'Asansör yüksekte olduğu için', 'İçeride hava az olduğu için', 'Metalin yanında telefonun pili biter', 'Metal sesi yuttuğu için'],
      ['Doğru! Metal kabuk bir Faraday kafesi gibi davranır; telefon dalgaları içeri giremez. Evde dene adımında folyoya sarılı telefon da bu yüzden çalmaz.', 'Yükseklik değil, çevredeki metal kabuk etkilidir.', 'Telefon dalgaları havaya ihtiyaç duymaz.', 'Pil metal yüzünden bitmez; dalgalar içeri giremez.', 'Telefon sesle değil, elektromanyetik dalgalarla haberleşir.'],
      'Metal kabuk dışarıdaki elektrik alanını ve telefon dalgalarını içeri geçirmez; buna Faraday kafesi denir.'),
    q('Yüksek binaların tepesine takılan paratonerin görevi nedir?',
      ['Yıldırımın yükünü kalın bir kabloyla güvenle toprağa iletmek', 'Yıldırımı itip binaya hiç düşmemesini sağlamak', 'Yıldırımın yükünü binada depolamak', 'Yıldırımdan elektrik üretip binaya vermek', 'Yalıtkan olduğu için akımı durdurmak'],
      ['Doğru! Paratoner iletkendir ve topraklanmıştır: yük binanın içinden değil, kablodan toprağa gider. Deneydeki toprak kablosu da bunu yaptı.', 'Paratoner yıldırımı itmez; tersine üzerine çeker ve toprağa iletir.', 'Yük depolanmaz, hemen toprağa akar.', 'Paratonerin amacı korumaktır, elektrik üretmek değil.', 'Paratoner iletkendir; yalıtkan olsaydı yükü toprağa iletemezdi.'],
      'Paratoner topraklanmış bir iletkendir: yıldırımın yükünü binanın dışından güvenle toprağa iletir.')
  ]
}
