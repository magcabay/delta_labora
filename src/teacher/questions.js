import { EXPERIMENTS } from '../core/contracts.js'

/**
 * Our own questions. "hints" replace the concept hints where those do not fit the question.
 * Can never says whether an option is right; "doubt" sends the student back to the evidence.
 * @type {Array<import('../core/contracts.js').Question & { convinced: string, doubt: string, hints?: Record<string, string[]> }>}
 */
export const QUESTIONS = [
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
  }
]

/** One card per experiment. The numbers on the card come from the student's own result. */
export const CARDS = {
  [EXPERIMENTS.gravity]: {
    id: 'card-gravity',
    title: 'Yerçekimi ve Düşme Süresi',
    myth: 'Cisimler her gezegende aynı sürede düşer.',
    truth: 'Yerçekimi ivmesi küçüldükçe aynı yükseklikten düşme süresi uzar.',
    life: 'Mars\'a inen araçlar ve astronot giysileri bu farka göre tasarlanır. Mars\'ta düşürdüğün bir bardağı yakalamak için daha çok zamanın olurdu.'
  },
  [EXPERIMENTS.featherBall]: {
    id: 'card-feather-ball',
    title: 'Serbest Düşüş ve Hava Direnci',
    myth: 'Ağır cisim her zaman daha hızlı düşer.',
    truth: 'Hava yoksa bütün cisimler aynı ivmeyle düşer. Farkı yaratan hava direncidir.',
    life: 'Paraşüt, hava direncini büyüterek düşüşü yavaşlatır. Apollo 15\'te Ay yüzeyinde bırakılan çekiç ile tüy yere aynı anda düştü.'
  }
}

export const questionsFor = experimentId => QUESTIONS.filter(question => question.experimentId === experimentId)
