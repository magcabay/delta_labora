import { EXPERIMENTS } from '../core/contracts.js'
import { TOPICS } from './concepts.js'

/**
 * Our own questions. "hints" replace the concept hints where those do not fit the question.
 * Can never says whether an option is right; "doubt" sends the student back to the evidence.
 * @type {Array<import('../core/contracts.js').Question & { convinced: string, doubt: string, hints?: Record<string, string[]> }>}
 */
export const QUESTIONS = [
  // University entrance exam style (AYT): statements and five options. Our own wording.
  {
    id: 'gravity-slopes',
    experimentId: EXPERIMENTS.gravity,
    stem: 'Havası olmayan K ve L gezegenlerinde özdeş bilyeler eşit yükseklikten serbest bırakılıyor. Hız-zaman grafiğinde K doğrusunun eğimi, L doğrusunun eğiminin 4 katıdır. Buna göre,\nI. K\'nin yerçekimi ivmesi L\'ninkinin 4 katıdır.\nII. K\'deki düşme süresi L\'dekinin yarısıdır.\nIII. Bilyeler yere eşit hızlarla çarpar.\nyargılarından hangileri doğrudur?',
    options: ['Yalnız I', 'Yalnız II', 'I ve II', 'II ve III', 'I, II ve III'],
    correct: 2,
    conceptIds: ['sure_g_ile_ilgili'],
    convinced: 'Tamam, ikna oldum! Eğim yerçekimini gösteriyor, yerçekimi büyüyünce de düşüş kısalıyor.',
    doubt: 'Hmm, eğim ile yerçekimi ilişkisini düşün. Düşüşü bir daha izleyelim, sonra yeniden çöz.',
    hints: { sure_g_ile_ilgili: ['Grafikte eğim neyi gösterir? O büyüyünce düşme süresi ne olur?', 'K\'de yerçekimi büyük. Peki bilye orada daha çabuk mu düşer, neden?'] }
  },
  {
    id: 'gravity-same-time',
    experimentId: EXPERIMENTS.gravity,
    stem: 'Hava direncinin önemsiz olduğu K gezegeninde yerçekimi ivmesi g, L gezegeninde 4g\'dir. K\'de h yüksekliğinden serbest bırakılan cisim yere t sürede düşüyor. Aynı cismin L\'de de t sürede düşmesi için hangi yükseklikten bırakılması gerekir?',
    options: ['h/4', 'h/2', 'h', '2h', '4h'],
    correct: 4,
    conceptIds: ['sure_g_ile_ilgili'],
    convinced: 'İkna oldum! Yerçekimi güçlü olunca cisim aynı sürede daha çok yol alıyor.',
    doubt: 'Hmm, h = ½ · g · t² bağıntısına bak. Düşüşü bir daha izleyelim, sonra yeniden çöz.',
    hints: { sure_g_ile_ilgili: ['Yükseklikler eşit olsaydı L\'deki cisim daha çabuk mu düşerdi? Neden?', 'Yerçekimi büyüyünce düşüş nasıl değişir? Oradan başla.'] }
  },
  {
    id: 'feather-pumped',
    experimentId: EXPERIMENTS.featherBall,
    stem: 'Hava dolu bir tüpte aynı anda serbest bırakılan tüy ve demir bilyeden bilye yere önce ulaşıyor. Tüpün havası tamamen boşaltılıp deney tekrarlanıyor. İkinci denemede,\nI. tüyün kütlesi artar,\nII. tüyün düşme süresi kısalır,\nIII. tüy ve bilye yere aynı anda ulaşır\nyargılarından hangileri doğrudur?',
    options: ['Yalnız I', 'Yalnız III', 'I ve II', 'II ve III', 'I, II ve III'],
    correct: 3,
    conceptIds: ['ayni_anda_duser', 'hava_direnci'],
    convinced: 'Tamam, ikna oldum! Hava gidince tüyü tutan bir şey kalmıyor, ikisi birlikte düşüyor.',
    doubt: 'Hmm, hava boşalınca neyin değişip neyin aynı kaldığını düşün. Düşüşü bir daha izleyelim, sonra yeniden çöz.'
  },
  {
    id: 'feather-parachute',
    experimentId: EXPERIMENTS.featherBall,
    stem: 'Bir paraşütçünün düşüşü, paraşütünü açınca belirgin biçimde yavaşlıyor. Paraşütçünün toplam kütlesi değişmediğine göre bu yavaşlamanın nedeni hangisidir?',
    options: ['Yerçekimi ivmesinin küçülmesi', 'Hava direncinin artması', 'Hava direncinin ortadan kalkması', 'Ağırlığının azalması', 'Yerçekiminin etkisinin bitmesi'],
    correct: 1,
    conceptIds: ['hava_direnci'],
    convinced: 'İkna oldum! Paraşüt daha çok havaya çarpıyor, hava da onu yavaşlatıyor. Tıpkı tüy gibi.',
    doubt: 'Hmm, tüyü yavaşlatan şeyi hatırla. Düşüşü bir daha izleyelim, sonra yeniden çöz.',
    hints: { hava_direnci: ['Paraşüt açılınca kütle aynı kaldı. Öyleyse onu yavaşlatan ne?', 'Aynı paraşütü havası olmayan Ay\'da açsaydık işe yarar mıydı? Neden?'] }
  },
  {
    id: 'circuit-rheostat',
    experimentId: EXPERIMENTS.circuit,
    stem: 'Bir pil, bir reosta ve bir ampul tek bir yol üzerinde bağlı ve ampul yanıyor. Reostanın direnci artırılıyor. Buna göre,\nI. devreden geçen akım azalır,\nII. ampul daha sönük yanar,\nIII. ampulden çıkan akım, ampule giren akımdan küçük olur\nyargılarından hangileri doğrudur?',
    options: ['Yalnız I', 'Yalnız III', 'I ve III', 'I ve II', 'I, II ve III'],
    correct: 3,
    conceptIds: ['akim_ayni'],
    convinced: 'İkna oldum! Direnç artınca akım her yerde birlikte azalıyor; ampule giren de çıkan da aynı kalıyor.',
    doubt: 'Hmm, ampulün iki yanındaki akımı hatırla. Devreyi bir daha izleyelim, sonra yeniden çöz.',
    hints: { akim_ayni: ['Üçüncü yargıya ne diyorsun? Ampule giren ve çıkan akımı karşılaştır.', 'Akım azalsa bile ampulün iki yanındaki ampermetre ne gösterir?'] }
  },
  {
    id: 'circuit-battery',
    experimentId: EXPERIMENTS.circuit,
    stem: 'Açık unutulan bir el fenerinin pili bir süre sonra bitiyor. Bir öğrenci bunu "Ampul akımı harcadığı için pil bitti." diye açıklıyor. Bu açıklamanın doğrusu hangisidir?',
    options: ['Pilin enerjisi ampulde ışık ve ısıya dönüşmüştür.', 'Akımın tamamı ampulde yok olmuştur.', 'Pile dönen akım, pilden çıkandan büyüktür.', 'Devre kapalı olduğu için akım geçmemiştir.', 'Ampul, pilden aldığı akımı depolamıştır.'],
    correct: 0,
    conceptIds: ['akim_ayni', 'enerji_donusumu'],
    convinced: 'Tamam, ikna oldum! Biten akım değil, pilin enerjisiymiş.',
    doubt: 'Hmm, akımı mı yoksa enerjiyi mi kaybediyoruz? Devreyi bir daha izleyelim, sonra yeniden çöz.'
  },

  // Shorter questions about the measurement itself.
  {
    id: 'gravity-hammer',
    experimentId: EXPERIMENTS.gravity,
    stem: 'Bir astronot aynı çekici önce Dünya\'da, sonra Mars\'ta 2 m yükseklikten serbest bırakıyor. Dünya\'da g = 9,8 m/s², Mars\'ta g = 3,7 m/s² ve hava direnci önemsizdir. Çekicin yere düşme süresi için hangisi doğrudur?',
    options: ['İki gezegende eşittir.', 'Mars\'ta daha uzundur.', 'Dünya\'da daha uzundur.', 'Mars\'ta çekiç yere düşmez.'],
    correct: 1,
    conceptIds: ['g_mars_kucuk', 'sure_g_ile_ilgili'],
    convinced: 'Tamam, atmamışsın! Yerçekimi zayıf olunca çekiç daha yavaş hızlanıyor ve yere daha geç varıyor.',
    doubt: 'Hmm, bu ölçümlerinle uyuşmuyor. Düşüşü bir daha izleyelim, sonra yeniden çöz.'
  },
  {
    id: 'gravity-planets',
    experimentId: EXPERIMENTS.gravity,
    stem: 'Havası olmayan K, L ve M gezegenlerinde aynı bilye aynı yükseklikten serbest bırakılıyor. Düşme süreleri K\'de 0,5 s, L\'de 1,0 s, M\'de 1,5 s ölçülüyor. Gezegenlerin yerçekimi ivmeleri için hangisi doğrudur?',
    options: ['K > L > M', 'M > L > K', 'K = L = M', 'L > K = M'],
    correct: 0,
    conceptIds: ['sure_g_ile_ilgili'],
    convinced: 'İkna oldum! Süre kısaysa yerçekimi güçlü demek. Üç gezegeni de bu kuralla sıraladın.',
    doubt: 'Hmm, süre ile yerçekimi arasındaki ilişkiye tekrar bakalım. Düşüşü izle, sonra yeniden çöz.',
    hints: { sure_g_ile_ilgili: ['Süreleri gördüm. Peki süre bana yerçekimi hakkında ne söylüyor?', 'En kısa sürede düşen bilyenin gezegeni için ne dersin? Neden?'] }
  },
  {
    id: 'feather-tube',
    experimentId: EXPERIMENTS.featherBall,
    stem: 'Havası tamamen boşaltılmış bir tüpte 1 kg\'lık demir bilye ile 1 g\'lık tüy aynı yükseklikten aynı anda serbest bırakılıyor. Hangisi doğrudur?',
    options: ['Bilye yere önce çarpar.', 'Tüy yere önce çarpar.', 'İkisi yere aynı anda çarpar.', 'Tüy tüpte asılı kalır.'],
    correct: 2,
    conceptIds: ['ayni_anda_duser', 'hava_direnci'],
    convinced: 'Tamam, gerçekten anlamışsın! Hava direnci olmayınca tüyü yavaşlatan bir şey kalmıyor.',
    doubt: 'Hmm, deneyde gördüğün bu değildi. Düşüşü bir daha izleyelim, sonra yeniden çöz.'
  },
  {
    id: 'feather-paper',
    experimentId: EXPERIMENTS.featherBall,
    stem: 'Özdeş iki kâğıttan biri düz bırakılıyor, diğeri buruşturulup top yapılıyor. Sınıfta aynı yükseklikten aynı anda bırakıldıklarında top yere önce ulaşıyor. Bunun nedeni hangisidir?',
    options: ['Buruşturulan kâğıdın kütlesi artmıştır.', 'Topa etki eden yerçekimi ivmesi daha büyüktür.', 'Düz kâğıda etki eden hava direnci daha büyüktür.', 'Düz kâğıda yerçekimi etki etmez.'],
    correct: 2,
    conceptIds: ['hava_direnci'],
    convinced: 'İkna oldum! Kâğıtlar özdeş, değişen yalnızca havanın onları ne kadar yavaşlattığı.',
    doubt: 'Hmm, tüy ile gülleyi düşün. Düşüşü bir daha izleyelim, sonra yeniden çöz.',
    hints: { hava_direnci: ['Kâğıtlar özdeş. Öyleyse düz olanı yavaşlatan ne?', 'Aynı şeyi havasız bir odada yapsak ne değişirdi? Neden?'] }
  },
  {
    id: 'circuit-ammeters',
    experimentId: EXPERIMENTS.circuit,
    stem: 'Bir pil, bir ampul ve iki ampermetre tek bir yol üzerinde bağlanıyor. Pil ile ampul arasındaki K ampermetresi 0,30 A gösteriyor. Ampulden pile dönen kablodaki L ampermetresi için hangisi doğrudur?',
    options: ['0 A gösterir.', '0,15 A gösterir.', '0,30 A gösterir.', '0,60 A gösterir.'],
    correct: 2,
    conceptIds: ['akim_ayni', 'enerji_donusumu'],
    convinced: 'Tamam, gerçekten anlamışsın! Akım azalmadan dönüyor, ampul yalnızca enerjiyi dönüştürüyor.',
    doubt: 'Hmm, ampulün iki yanındaki ölçümünü hatırla. Devreyi bir daha izleyelim, sonra yeniden çöz.'
  },
  {
    id: 'circuit-switch',
    experimentId: EXPERIMENTS.circuit,
    stem: 'Bir pil, bir anahtar ve bir ampul tek bir yol üzerinde bağlı. Ampul yanarken, ampul ile pilin arasındaki anahtar açılıyor. Hangisi doğrudur?',
    options: ['Ampul daha sönük yanmaya devam eder.', 'Devrenin her yerinde akım kesilir.', 'Akım yalnızca anahtardan sonra kesilir.', 'Pil daha çabuk biter.'],
    correct: 1,
    conceptIds: ['kapali_devre'],
    convinced: 'İkna oldum! Yol bir yerden kopunca akım hiçbir yerde dolaşamıyor.',
    doubt: 'Hmm, anahtar açılınca ampule ne olduğunu hatırla. Devreyi bir daha izleyelim, sonra yeniden çöz.'
  },

  // Chemistry and biology.
  {
    id: 'spring-stretch', experimentId: EXPERIMENTS.spring,
    stem: 'Düşey bir yay 100 g ile dengede 5 cm uzuyor. Esneklik sınırı aşılmadan aynı yerde 400 g asılırsa uzama kaç cm olur?',
    options: ['5', '10', '15', '20'], correct: 3, conceptIds: ['stretch_mass'],
    convinced: 'Evet! Dört kat ağırlığı dengelemek için yay dört kat uzadı.',
    doubt: 'Dengede kx = mg. Kütle kaç katına çıktı?'
  },
  {
    id: 'spring-period', experimentId: EXPERIMENTS.spring,
    stem: 'Aynı yayda küçük salınımlar yapan 100 g kütlenin periyodu T. Kütle 400 g olursa yeni periyot nedir?',
    options: ['T/2', 'T', '2T', '4T'], correct: 2, conceptIds: ['period_mass'],
    convinced: 'Doğru! Kütle dört katına çıkınca periyot iki katına çıktı.',
    doubt: 'Periyot bağıntısında kütle hangi işlemin içinde?'
  },
  {
    id: 'faraday-tyres',
    experimentId: TOPICS.faraday,
    stem: 'Yüksek gerilim laboratuvarında üç kabine yapay yıldırım düşürülüyor: plastik kabin, lastikli metal kafes ve lastiksiz metal kafes. İçerideki sensör yalnızca plastik kabinde elektrik alanı algılıyor. Buna göre,\nI. Korumayı sağlayan lastiklerdir.\nII. Korumayı sağlayan metal kafestir.\nIII. Lastikler sökülünce de koruma sürer.\nyargılarından hangileri doğrudur?',
    options: ['Yalnız I', 'Yalnız II', 'I ve II', 'II ve III', 'I, II ve III'],
    correct: 3,
    conceptIds: ['metal_korur', 'lastik_onemsiz'],
    convinced: 'Tamam, ikna oldum! Lastik gitti, koruma kaldı. Demek ki işi yapan metal kafes.',
    doubt: 'Hmm, lastiksiz kafesteki sensör ne gösterdi? Deneyi bir daha izleyelim, sonra yeniden çöz.'
  },
  {
    id: 'faraday-charge',
    experimentId: TOPICS.faraday,
    stem: 'Metal gövdeli bir uçağa havada yıldırım düşüyor ama içerideki yolcular bunu hissetmiyor. Yıldırımın taşıdığı elektrik yükü hangi yolu izler?',
    options: ['Kabinin içinden geçer.', 'Gövdenin dış yüzeyinden akar.', 'Koltuklarda birikir.', 'Camlardan içeri girer.', 'Gövdeye hiç dokunmaz.'],
    correct: 1,
    conceptIds: ['yuk_dis_yuzeyde'],
    convinced: 'İkna oldum! Yük metalin dışında kaldığı için içeridekilere bir şey olmuyor.',
    doubt: 'Hmm, yıldırım kafese çarpınca yük nerede dolaşmıştı? Deneyi bir daha izleyelim, sonra yeniden çöz.'
  },
  {
    id: 'orbit-station',
    experimentId: TOPICS.orbit,
    stem: 'Uluslararası Uzay İstasyonu yaklaşık 400 km yükseklikte, saniyede yaklaşık 7,7 km hızla dolanır. Bu yükseklikte yerçekimi ivmesi yaklaşık 8,7 m/s²\'dir. Buna göre,\nI. İstasyona yerçekimi etki etmez.\nII. İstasyon sürekli Dünya\'ya doğru düşer.\nIII. Yatay hızı olmasaydı istasyon yere inerdi.\nyargılarından hangileri doğrudur?',
    options: ['Yalnız I', 'Yalnız II', 'I ve III', 'II ve III', 'I, II ve III'],
    correct: 3,
    conceptIds: ['surekli_duser', 'yatay_hiz'],
    convinced: 'Tamam, ikna oldum! İstasyon hem düşüyor hem yana kaçıyor. O yüzden hep dönüyor.',
    doubt: 'Hmm, yavaş ve hızlı atışı karşılaştır. Atışı bir daha izleyelim, sonra yeniden çöz.'
  },
  {
    id: 'orbit-weightless',
    experimentId: TOPICS.orbit,
    stem: 'Yörüngedeki bir uzay istasyonunda astronotlar havada süzülür. Bunun nedeni hangisidir?',
    options: ['Orada yerçekiminin olmaması', 'İstasyonda hava bulunmaması', 'İstasyonla birlikte sürekli düşmeleri', 'Kütlelerinin sıfır olması', 'Ay\'ın onları yukarı çekmesi'],
    correct: 2,
    conceptIds: ['yercekimi_var', 'surekli_duser'],
    convinced: 'İkna oldum! Yerçekimi var ama hep birlikte düştükleri için onu hissetmiyorlar.',
    doubt: 'Hmm, yerçekimi olmasa istasyon Dünya\'nın çevresinde döner miydi? Atışı bir daha izleyelim, sonra yeniden çöz.'
  },
  {
    id: 'alkali-order',
    experimentId: TOPICS.alkali,
    stem: 'Eşit büyüklükte lityum (₃Li), sodyum (₁₁Na) ve potasyum (₁₉K) parçaları ayrı kaplardaki suya atılıyor. Bu metallerin suyla tepkime şiddeti hangisinde doğru sıralanmıştır?',
    options: ['Li > Na > K', 'Na > K > Li', 'K > Li > Na', 'K > Na > Li', 'Li = Na = K'],
    correct: 3,
    conceptIds: ['siralama'],
    convinced: 'Tamam, ikna oldum! Lityum sakin, potasyum en şiddetli. Sodyum da ortada.',
    doubt: 'Hmm, hangisi yavaşça köpürdü, hangisi alev aldı? Deneyi bir daha izleyelim, sonra yeniden çöz.'
  },
  {
    id: 'alkali-reason',
    experimentId: TOPICS.alkali,
    stem: 'Lityum, sodyum ve potasyum periyodik tablonun aynı grubunda yukarıdan aşağıya sıralanır. Bu sırada,\nI. atom yarıçapı artar,\nII. son katmandaki elektron daha kolay kopar,\nIII. suyla tepkime yavaşlar\nyargılarından hangileri doğrudur?',
    options: ['Yalnız I', 'Yalnız III', 'I ve II', 'II ve III', 'I, II ve III'],
    correct: 2,
    conceptIds: ['elektron_uzak'],
    convinced: 'İkna oldum! Atom büyüdükçe son elektron uzaklaşıyor, kopması da kolaylaşıyor.',
    doubt: 'Hmm, elektron çekirdekten uzaklaşınca daha mı sıkı tutulur? Deneyi bir daha izleyelim, sonra yeniden çöz.'
  },
  {
    id: 'division-time',
    experimentId: TOPICS.division,
    stem: 'Aynı kökten alınan 200 hücrenin 150’si interfazda, 10’u metafazda sayılıyor. Yalnız bu sayıma dayanarak hangisi söylenebilir?',
    options: ['İnterfaz en hızlı evredir.', 'Metafaz interfazdan uzun sürer.', 'İnterfaz döngünün büyük bölümünü kaplıyor olabilir.', 'Metafazdaki hücreler ölmüştür.', 'Bütün evreler eşit sürer.'],
    correct: 2,
    conceptIds: ['cok_uzun'],
    convinced: 'Tamam, ikna oldum! Uzun süren evrede daha çok hücre yakalanıyor. Kesin süre için de saat tutmak gerekiyor.',
    doubt: 'Hmm, kısa süren bir şeyi fotoğrafta yakalamak kolay mı? Döngüyü bir daha izleyelim, sonra yeniden çöz.'
  },
  {
    id: 'division-count',
    experimentId: TOPICS.division,
    stem: '2n = 8 kromozomlu bir hücre mitoz, aynı canlının başka bir hücresi mayoz geçiriyor. Oluşan her bir hücredeki kromozom sayısı sırasıyla kaçtır?',
    options: ['4 ve 8', '8 ve 4', '8 ve 8', '4 ve 4', '16 ve 8'],
    correct: 1,
    conceptIds: ['yariya_iner'],
    convinced: 'İkna oldum! Mitoz kopyalıyor, mayoz ise yarıya indiriyor.',
    doubt: 'Hmm, kök hücresi kromozomlarının yarısını kaybederse ne olurdu? Deneye bir daha bakalım, sonra yeniden çöz.'
  },
  {
    id: 'biodiversity-even',
    experimentId: TOPICS.biodiversity,
    stem: 'K ve L alanlarında üçer tür ve toplam 30’ar canlı sayılıyor. K’de sayılar 28, 1, 1; L’de 10, 10, 10. Hangisi doğrudur?',
    options: ['K daha çeşitlidir.', 'L daha çeşitlidir.', 'İkisinin çeşitliliği eşittir.', 'L’nin tür zenginliği daha fazladır.'],
    correct: 1,
    conceptIds: ['denge'],
    convinced: 'Tamam, ikna oldum! Tür sayısı aynı olsa da dağılım dengeliyse çeşitlilik yüksek.',
    doubt: 'Hmm, K’de rastgele iki canlı seçsen farklı türden çıkar mı? Sayımı bir daha izleyelim, sonra yeniden çöz.'
  },
  {
    id: 'biodiversity-zero',
    experimentId: TOPICS.biodiversity,
    stem: 'Bir vadiye bir gece için tek bir fotokapan kuruluyor ve fotoğraflarda hiç vaşak görülmüyor. Buna göre hangisi söylenebilir?',
    options: ['Vadide vaşak yaşamaz.', 'Vaşakların soyu tükenmiştir.', 'Fotokapan bozuktur.', 'Vaşak bu yöntemle o gece görülmemiştir.'],
    correct: 3,
    conceptIds: ['algilama_siniri'],
    convinced: 'İkna oldum! Tek kapan her şeyi göremez. Emin olmak için daha çok gece ve daha çok kapan gerekir.',
    doubt: 'Hmm, Orman’da ikinci gece ne görmüştük? Sayımı bir daha izleyelim, sonra yeniden çöz.'
  },
  {
    id: 'photosynthesis-limit',
    experimentId: TOPICS.photosynthesis,
    stem: 'Sıcaklığı sabit tutulan bir su bitkisine düşen ışık artırılıyor. Çıkan oksijen önce artıyor, sonra sabit kalıyor. Sabit kaldığı anda hızı yeniden artırmak için hangisi yapılmalıdır?',
    options: ['Işık daha da artırılmalıdır.', 'Suya karbondioksit kaynağı eklenmelidir.', 'Bitki karanlığa alınmalıdır.', 'Suya oksijen verilmelidir.'],
    correct: 1,
    conceptIds: ['sinir_karbondioksit'],
    convinced: 'Tamam, ikna oldum! Işık yetince sınırı karbondioksit koyar. Onu artırınca hız yeniden artar.',
    doubt: 'Hmm, 14 cm’den 10 cm’ye geçince ne olmuştu? Kabarcıkları bir daha izleyelim, sonra yeniden çöz.'
  },
  {
    id: 'photosynthesis-dark',
    experimentId: TOPICS.photosynthesis,
    stem: 'Işıkta duran yeşil bir bitki tam karanlığa alınıyor. Kısa süre sonra bitkide hangisi görülür?',
    options: ['Fotosentez de solunum da durur.', 'Solunum ilk kez başlar.', 'Fotosentez hızlanır.', 'Fotosentez durur, solunum sürer.'],
    correct: 3,
    conceptIds: ['karanlikta_solunum'],
    convinced: 'İkna oldum! Fotosentez ışık ister, solunum ise gece gündüz sürer.',
    doubt: 'Hmm, bitkinin hücreleri gece enerjiyi nereden bulur? Deneyi bir daha izleyelim, sonra yeniden çöz.'
  }
]

/** One card per experiment. The numbers on the card come from the student's own result. */
export const CARDS = {
  [EXPERIMENTS.gravity]: {
    id: 'card-gravity',
    title: 'Yerçekimi ve Düşme Süresi',
    formula: 'h = ½ · g · t²',
    myth: 'Cisimler her gezegende aynı sürede düşer.',
    truth: 'Yerçekimi ivmesi küçüldükçe aynı yükseklikten düşme süresi uzar.',
    life: 'Mars\'a inen araçlar ve astronot giysileri bu farka göre tasarlanır. Mars\'ta düşürdüğün bir bardağı yakalamak için daha çok zamanın olurdu.'
  },
  [EXPERIMENTS.featherBall]: {
    id: 'card-feather-ball',
    title: 'Serbest Düşüş ve Hava Direnci',
    formula: 'h = ½ · g · t²',
    myth: 'Ağır cisim her zaman daha hızlı düşer.',
    truth: 'Hava yoksa bütün cisimler aynı ivmeyle düşer. Farkı yaratan hava direncidir.',
    life: 'Paraşüt, hava direncini büyüterek düşüşü yavaşlatır. Apollo 15\'te Ay yüzeyinde bırakılan çekiç ile tüy yere aynı anda düştü.'
  },
  [EXPERIMENTS.circuit]: {
    id: 'card-circuit',
    title: 'Elektrik Devresi ve Akım',
    formula: 'I = V / R',
    myth: 'Akım ampulde harcanır.',
    truth: 'Tek kollu devrede akım her yerde aynıdır. Ampul, enerjiyi ışığa ve ısıya dönüştürür.',
    life: 'El fenerinin düğmesi devreyi açıp kapatır. Deneylerde yalnızca küçük piller kullanılır; prizle asla deney yapılmaz.'
  },
  [EXPERIMENTS.spring]: {
    id: 'card-spring', title: 'Yay ve kütle', formula: 'kx = mg · T = 2π√(m/k)',
    myth: 'Kütle dört katına çıkarsa periyot da dört katına çıkar.',
    truth: 'Aynı yerde ve aynı ideal yayda uzama dört katına çıkarken periyot iki katına çıkar.',
    life: 'Bir araç yüklenince süspansiyon yayları daha çok sıkışır ve araç daha yavaş salınır.'
  },
  [TOPICS.faraday]: {
    id: 'card-faraday',
    title: 'Yıldırım ve Faraday Kafesi',
    formula: 'Kafesin içinde E ≈ 0',
    myth: 'Yıldırımda arabayı lastikleri korur.',
    truth: 'Yük metalin dış yüzeyinde kalır ve oradan toprağa akar. Koruyan metal kafestir.',
    life: 'Fırtınada metal gövdeli, kapalı bir araba güvenli bir sığınaktır; ağaç altı değildir.'
  },
  [TOPICS.orbit]: {
    id: 'card-orbit',
    title: 'Yörünge: Durmadan Düşmek',
    formula: 'v = √(g · R) ≈ 7,9 km/s',
    myth: 'Uydular düşmez, çünkü orada yerçekimi yoktur.',
    truth: 'Uydu da düşer. Yatay hızı çok büyük olduğu için yere varamaz, Dünya\'yı dolanır.',
    life: 'Telefonun konumunu yörüngedeki uydularla bulur. Ay da böyle döner.'
  },
  [TOPICS.alkali]: {
    id: 'card-alkali',
    title: 'Alkali Metaller ve Su',
    formula: '2K + 2H₂O → 2KOH + H₂',
    myth: 'Bütün metaller suda aynı davranır.',
    truth: 'Lityum, sodyum, potasyum sırasıyla tepkime şiddetlenir; son elektron giderek kolay kopar.',
    life: 'Bu metaller suya değmesin diye yağda saklanır. Evde asla denenmez.'
  },
  [TOPICS.division]: {
    id: 'card-division',
    title: 'Hücre Bölünmesi',
    formula: 'Mitoz: 2n → 2n · Mayoz: 2n → n',
    myth: 'Mikroskopta en çok görülen evre en hızlı evredir.',
    truth: 'Uzun süren evrede daha çok hücre görülür. İplikler çalışmazsa hücre metafazda takılır.',
    life: 'Paklitaksel bazı kanserlerin tedavisinde kullanılır: hızla bölünen hücreleri durdurur.'
  },
  [TOPICS.biodiversity]: {
    id: 'card-biodiversity',
    title: 'Biyoçeşitlilik',
    formula: 'D = 1 − Σp²',
    myth: 'Çok canlı olan yer daha çeşitlidir.',
    truth: 'Çeşitlilik, tür sayısına ve canlıların türlere ne kadar dengeli dağıldığına bağlıdır.',
    life: 'Korunacak alanlar seçilirken çeşitlilik de ölçülür. Fotokapanlar, insandan kaçan canlıları rahatsız etmeden sayar.'
  },
  [TOPICS.photosynthesis]: {
    id: 'card-photosynthesis',
    title: 'Fotosentezin sınırı',
    formula: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂',
    myth: 'Işık arttıkça bitki hep hızlanır.',
    truth: 'Hızı en az olan etken belirler. Işık yetince karbondioksit sınır olur.',
    life: 'Bazı seralarda yalnız ışık değil, karbondioksit de artırılır; böylece bitkiler daha hızlı büyür.'
  }
}

export const questionsFor = experimentId => QUESTIONS.filter(question => question.experimentId === experimentId)
