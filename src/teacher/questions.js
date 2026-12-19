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
    id: 'molecule-polar',
    experimentId: TOPICS.molecule,
    stem: 'H₂O molekülü kırık doğru, CO₂ molekülü doğrusaldır. İki moleküldeki bağlar da polardır. Buna göre,\nI. H₂O molekülü polardır.\nII. CO₂ molekülü polardır.\nIII. Molekülün polarlığını şekli de belirler.\nyargılarından hangileri doğrudur?',
    options: ['Yalnız I', 'Yalnız III', 'I ve II', 'I ve III', 'I, II ve III'],
    correct: 3,
    conceptIds: ['polarlik'],
    convinced: 'Tamam, ikna oldum! Karbondioksitte bağlar birbirini götürüyor, suda götüremiyor. Farkı şekil yaratıyor.',
    doubt: 'Hmm, iki bağın çekişini gözünde canlandır. Modelleri bir daha izleyelim, sonra yeniden çöz.'
  },
  {
    id: 'molecule-shape',
    experimentId: TOPICS.molecule,
    stem: 'Üçer atomlu iki molekülün modelinde bağ açısı ölçülüyor: su 104,5°, karbondioksit 180°. Bu ölçümlere göre hangisi doğrudur?',
    options: ['İkisi de doğrusaldır.', 'Su kırık doğru, karbondioksit doğrusaldır.', 'Su doğrusal, karbondioksit kırık doğrudur.', 'Atom sayıları eşit olduğu için şekilleri aynıdır.'],
    correct: 1,
    conceptIds: ['sekil_farkli'],
    convinced: 'İkna oldum! 180 derece dümdüz demek, 104,5 derece ise kırık.',
    doubt: 'Hmm, 180 derecelik bir açı nasıl görünür? Modelleri bir daha izleyelim, sonra yeniden çöz.'
  },
  {
    id: 'photosynthesis-dark',
    experimentId: TOPICS.photosynthesis,
    stem: 'Özdeş iki saksı bitkisi aynı sıcaklıkta tutuluyor ve eşit miktarda sulanıyor. Biri ışıkta, diğeri tamamen karanlıkta bekliyor. Bir süre sonra yalnızca ışıktaki bitkinin kuru kütlesi artıyor. Bunun nedeni hangisidir?',
    options: ['Karanlıktaki toprakta mineral kalmaması', 'Karanlıkta karbondioksit bulunmaması', 'Işıktaki bitkinin fotosentezle besin üretmesi', 'Işığın toprağı besine dönüştürmesi', 'Karanlıktaki bitkinin hiç su alamaması'],
    correct: 2,
    conceptIds: ['isik_gerekli', 'besin_uretir'],
    convinced: 'Tamam, gerçekten anlamışsın! Işık olmayınca bitki besin üretemiyor, kütlesi de artmıyor.',
    doubt: 'Hmm, iki saksı arasında değişen tek şey neydi? Deneyi bir daha izleyelim, sonra yeniden çöz.'
  },
  {
    id: 'photosynthesis-willow',
    experimentId: TOPICS.photosynthesis,
    stem: 'Van Helmont bir söğüt fidanını beş yıl boyunca yalnızca suladı. Fidan yaklaşık 2 kg\'dan 77 kg\'a çıktı, kuru toprak ise yalnızca 57 g azaldı. Bu sonuç hangi düşünceyi çürütür?',
    options: ['Bitki kütlesini esas olarak topraktan alır.', 'Bitki büyümek için suya ihtiyaç duyar.', 'Toprak bitkiye mineral verir.', 'Bitki havadan karbondioksit alır.'],
    correct: 0,
    conceptIds: ['besin_uretir'],
    convinced: 'İkna oldum! 75 kilo topraktan gelmiş olamaz. Bitki besinini kendisi üretiyormuş.',
    doubt: 'Hmm, toprak ne kadar azalmış, ağaç ne kadar artmış? Deneyi bir daha izleyelim, sonra yeniden çöz.'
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
  [TOPICS.molecule]: {
    id: 'card-molecule',
    title: 'Molekülün Şekli ve Polarlık',
    formula: 'H₂O 104,5° · CO₂ 180°',
    myth: 'Üç atomlu bütün moleküller dümdüzdür.',
    truth: 'Su kırık doğru ve polardır. Karbondioksit doğrusal ve apolardır.',
    life: 'Su polar olduğu için tuzu ve şekeri çözer, yağı çözmez. Yağlı tabağı bu yüzden yalnızca suyla temizleyemezsin.'
  },
  [TOPICS.photosynthesis]: {
    id: 'card-photosynthesis',
    title: 'Fotosentez ve Işık',
    formula: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂',
    myth: 'Bitki yemeğini topraktan yer.',
    truth: 'Bitki, ışık enerjisiyle su ve karbondioksitten kendi besinini üretir.',
    life: 'Seralarda bitkiler daha iyi büyüsün diye ek ışık ve karbondioksit verilir. Soluduğun oksijen de fotosentezden gelir.'
  }
}

export const questionsFor = experimentId => QUESTIONS.filter(question => question.experimentId === experimentId)
