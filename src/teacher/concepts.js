import { EXPERIMENTS } from '../core/contracts.js'

/** New experiments. Their scenes are not built yet, so these ids are not in the shared contract. */
export const TOPICS = { faraday: 'faraday', orbit: 'orbit', alkali: 'alkali', division: 'division', biodiversity: 'biodiversity', photosynthesis: 'photosynthesis' }

/** Lower case, no Turkish accents, no punctuation, one space around every word. */
export function fold(text) {
  const letters = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' }
  return ' ' + text.toLocaleLowerCase('tr')
    .replace(/[çğıöşüâîû]/g, letter => letters[letter])
    .replace(/['’]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/([iu]yo)(?= |$)/g, '$1r') // "düşüyo"
    .replace(/(^| )daha(az|cok|kucuk|buyuk|yavas|hizli|gec|uzun|kisa)/g, '$1daha $2') // "dahaaz"
    .trim() + ' '
}

export const numbersIn = text => (text.match(/\d+(?:[.,]\d+)?/g) ?? []).map(value => Number(value.replace(',', '.')))

/** True when the text contains a time or g value that the student really measured. */
export function citesMeasurement(text, result) {
  const known = Object.entries(result.measurements ?? {})
    .filter(([key, value]) => typeof value === 'number' && value > 0 && !/height|mass/i.test(key))
    .map(([, value]) => value)
  if (result.g > 0 && !Object.values(TOPICS).includes(result.experimentId)) known.push(result.g)
  return numbersIn(text).some(said => known.some(value => Math.abs(said - value) <= Math.max(.05, value * .03)))
}

// The "says" rules run on folded text. They only judge answers when the model is unreachable.
// "asked" is what Can said last, so a short answer does not have to repeat its subject.
const GRAVITY = / (yer ?cekim|cekim|ivme|g )/
const SMALL = / (kucu|az |azal|azdir|dusuk|zayif)/
const BIG = / (buyu|fazla|guclu|yuksek)/

/** The text cut before every name; "Mars'a göre" and "Mars'tan" belong to what stands before them. */
const perName = (text, names) => text.split(new RegExp(`(?= (?:${names})(?!(?:a|ya|dan|tan) )\\S* )`)).map(part => part + ' ')

/** "Mars'ta az", "Dünya'da büyük", "Mars düşük Dünya yüksek", "Mars 3,7 Dünya 9,8". */
function marsPullsLess(whole) {
  const text = whole.replace(/ ayni degil/g, ' farkli')
  if (/ (ayni|esit|degil) /.test(text)) return false
  const parts = perName(text, 'mars|dunya'), about = name => parts.filter(part => part.startsWith(' ' + name)).join(' ')
  const mars = about('mars'), earth = about('dunya')
  if (/ 3 [67]\d* /.test(mars) && / (9 [78]\d*|10) /.test(earth)) return true
  const verdict = (part, right, wrong) => right.test(part) === wrong.test(part) ? 0 : right.test(part) ? 1 : -1
  const verdicts = [verdict(mars, SMALL, BIG), verdict(earth, BIG, SMALL)]
  if (verdicts.includes(-1)) return false
  if (verdicts.includes(1)) return true
  // "Küçük olan Mars": the word stands before the only name.
  return !earth ? Boolean(mars) && SMALL.test(text) && !BIG.test(text) : !mars && BIG.test(text) && !SMALL.test(text)
}

const STRONG = / (siddet|hizli|guclu|patla|alev|tutus)/
const WEAK = / (yavas|sakin|zayif|hafif|az )/
/** Lithium is the calmest, potassium the fiercest. */
function alkaliOrder(whole) {
  const text = whole.replace(/ (siddetli|hizli|guclu) degil/g, ' yavas')
  const down = / potasyumdan lityuma/.test(text) || (/ potasyum.* lityum/.test(text) && !/ lityum.* potasyum/.test(text))
  if (/ (sirasiyla|sirayla|gittikce|giderek|dogru|indikce|inildikce|lityumdan potasyuma)/.test(text)) {
    const rises = / (art(ar|iyor|ti)|siddetlen|hizlan)/.test(text), falls = / (azal|yavasla)/.test(text)
    if (rises !== falls) return rises !== down
  }
  const parts = perName(text, 'lityum|sodyum|potasyum'), about = name => parts.filter(part => part.startsWith(' ' + name)).join(' ')
  const lithium = about('lityum'), potassium = about('potasyum')
  if ((STRONG.test(lithium) && !WEAK.test(lithium)) || (WEAK.test(potassium) && !STRONG.test(potassium))) return false
  return (STRONG.test(potassium) && !WEAK.test(potassium)) || (WEAK.test(lithium) && !STRONG.test(lithium))
}

/**
 * Required concepts per experiment. "topic" is shown to the student, so it must not give the answer away.
 * @type {Record<string, { claim: string, convinced: string, concepts: Array<{ id: string, topic: string,
 *   meaning: string, hints: string[], measured?: boolean, says?: (text: string, asked: string) => boolean,
 *   recap?: string, example?: { ask: string, says: (text: string) => boolean } }> }>}
 * "about" matches a message on the subject. "recap" is the idea without the answer; "example" asks for the
 * same concept in another case, and its "says" only judges the answer to that question.
 */
export const GUIDES = {
  [EXPERIMENTS.gravity]: {
    claim: 'Bence bir cisim her gezegende aynı sürede düşer! Yerçekimi dediğin her yerde aynıdır. Aksini kanıtlayabilir misin?',
    convinced: 'Tamam, ikna oldum! Mars\'ta yerçekimi daha zayıf, o yüzden cisim daha geç düşüyor. Ölçümünle kanıtladın.',
    concepts: [
      {
        id: 'g_mars_kucuk',
        topic: 'Yerçekimi',
        meaning: 'Mars\'ın yerçekimi ivmesi Dünya\'nınkinden küçüktür.',
        hints: ['İki gezegenin g değerlerini yan yana koy. Ne görüyorsun?', 'Dünya\'da g yaklaşık 9,8. Senin ölçtüğün g bununla aynı mı?'],
        says: (text, asked) => marsPullsLess(text) && (GRAVITY.test(text) ||
          (GRAVITY.test(asked) && !/ sure/.test(asked) && !/ (sure|zaman|saniye|yavas|hizli|gec |erken|kutle|yukseklik)/.test(text)))
      },
      {
        id: 'sure_g_ile_ilgili',
        topic: 'Düşme süresi',
        meaning: 'Düşme süresi yerçekimi ivmesine bağlıdır: g küçülünce aynı yükseklikten düşme süresi uzar (veya g büyüyünce kısalır).',
        hints: ['Peki yerçekimi değişince düşme süresine ne oluyor? Nedenini de söyle.', 'Aynı yükseklikten bıraktın. Süreyi değiştiren şey ne olabilir?'],
        says: (text, asked) => {
          if (!GRAVITY.test(text + asked) || / (ayni sure|etkilemez|bagli degil)/.test(text)) return false
          const slow = / (yavas|gec |uzun|uza|uzu|artar|artiyor)/.test(text), fast = / (hizli|cabuk|erken|kisa|azalir|azaliyor)/.test(text)
          const big = BIG.test(text) || / art(inca|arsa|tikca) /.test(text)
          // "Yerçekimi artınca süre azalır": here "azalır" is about the time.
          const small = SMALL.test(big ? text.replace(/ (azalir|azaliyor) /, ' ') : text)
          return (slow && !fast && small && !big) || (fast && !slow && big && !small)
        }
      },
      {
        id: 'olcum_kaniti',
        topic: 'Ölçüm kanıtı',
        meaning: 'Öğrenci iddiasını kendi ölçtüğü bir sayıyla (düşme süresi veya g) destekler.',
        measured: true,
        hints: ['Güzel laf ama sayı nerede? Ölçtüğün süreyi söyle.', 'Soldaki ölçümlerine bak ve bana bir sayı ver.']
      }
    ]
  },
  [EXPERIMENTS.featherBall]: {
    claim: 'Ağır cisim kesin daha hızlı düşer! Demir gülle tüyü her zaman geçer. Aksini kanıtlayabilir misin?',
    convinced: 'Haklısın, ikna oldum! Fark kütleden değil, hava direncindenmiş. Hava olmayınca tüy ile gülle aynı anda düşüyor.',
    concepts: [
      {
        id: 'ayni_anda_duser',
        topic: 'Gözlem',
        meaning: 'Vakumda (havasız ortamda) tüy ve gülle aynı anda yere düşer.',
        hints: ['Havasız ortamda ikisini bıraktın. Yere hangisi önce ulaştı?', 'Gülle ve tüyün düşme sürelerini karşılaştır. Ne görüyorsun?'],
        says: text => / (ayni anda|ayni sure|ayni zaman|esit sure|birlikte|beraber)/.test(text) &&
          / (dus|yere|in[de]|ulas|carp)/.test(text) && !/ (dusmez|dusmedi|dusmuyor|degil) /.test(text)
      },
      {
        id: 'hava_direnci',
        topic: 'Farkın nedeni',
        meaning: 'Günlük hayatta tüyün yavaş düşmesinin nedeni hava direncidir (havanın olmaması farkı ortadan kaldırır).',
        hints: ['Ama ben sokakta tüyün yavaş düştüğünü görüyorum! Oradaki fark nereden geliyor?', 'Bu deneyde, dışarıda olan bir şey yoktu. Neydi o?'],
        says: text => / hava/.test(text) && / (direnc|surtun|olmadig|olmayinca|yavaslat|engel)/.test(text) &&
          !/ (etkilemez|etkilemiyor|onemsiz|ilgisi yok) .* hava| hava\S* (direnci |surtunmesi )?(etkilem|onem|ilgisi)/.test(text)
      },
      {
        id: 'kutle_etkilemez',
        topic: 'Kütlenin rolü',
        meaning: 'Serbest düşüşte kütle (ağırlık) düşme süresini etkilemez.',
        hints: ['Gülle çok daha ağır! Kütlenin bu işte hiç mi rolü yok?', 'Kütleleri farklıydı, süreleri nasıldı? Bundan ne çıkar?'],
        says: text => / (kutle|agir)/.test(text) &&
          / (etkilemez|etkilemiyor|etkilemedi|etkisi yok|bagli degil|onemli degil|onemi yok|onemsiz|fark ?etmez|fark ?etmiyor|fark yaratmaz|degistirmez|degistirmiyor|ilgisi yok|rolu yok)/.test(text)
      }
    ]
  },
  [EXPERIMENTS.circuit]: {
    claim: 'Akım ampulde harcanır! Ampule giren akım çoktur, pile dönen akım azdır. Aksini kanıtlayabilir misin?',
    convinced: 'Tamam, ikna oldum! Akım harcanmıyormuş, devrenin her yerinde aynıymış. Ampul enerjiyi ışığa ve ısıya dönüştürüyormuş.',
    concepts: [
      {
        id: 'kapali_devre',
        topic: 'Devrenin yolu',
        meaning: 'Akımın geçmesi ve ampulün yanması için devre kapalı (yol kesintisiz) olmalıdır; devre açılınca akım kesilir.',
        hints: ['Anahtarı açınca ampule ne oldu? Neden?', 'Kabloyu tek ucundan bağlasam ampul yanar mı? Akım nasıl bir yol ister?'],
        says: text => {
          const flows = / (yanar|yaniyor|yandi|yanmasi|akar|gecer|geciyor|dolasir)/.test(text)
          const stops = / (yanmaz|yanmiyor|yanmadi|gecmez|gecmiyor|gecemez|akmaz|akamaz|soner|sonuyor|sondu|kesilir|kesiliyor)/.test(text)
          const closed = / (kapali|kapat|kapan|kesintisiz|tamamlan)/.test(text) && !/ kapali (degil|olma[mz])/.test(text)
          const opened = / (acik|acinca|acarsa|acilinca|acilirsa|kopuk|kopar|kopunca|kapali (degil|olma[mz]))/.test(text)
          return (closed && !opened && ((flows && !stops) || / (gerek|lazim|sart|olmali)/.test(text))) || (opened && !closed && stops && !flows)
        }
      },
      {
        id: 'akim_ayni',
        topic: 'Akımın değeri',
        meaning: 'Tek kollu devrede akım her noktada aynıdır; ampulden önce ve sonra eşittir, harcanmaz.',
        hints: ['Ampulün iki yanında akımı ölçtün. Sayılar ne diyor?', 'Pile dönen akım gerçekten azalmış mıydı? Ölçümüne bak.'],
        says: whole => {
          // "Direnç artınca akım azalır ama her yerde aynıdır" is right: judge what follows "ama".
          const text = whole.replace(/^.* akim.* (azalir|azaliyor) (ama|fakat) /, ' akim ')
          return / akim/.test(text) && !/ (ayni|esit) degil| farkli| (azalir|azaliyor|harcanir|harcaniyor|tukenir|tukeniyor) /.test(text) &&
            / (ayni|esit|degism[ei]|azalma[zmd]|azalmiyor|harcanma[zmd]|harcanmiyor|tukenm[ei]|kaybolma[zd])/.test(text)
        }
      },
      {
        id: 'enerji_donusumu',
        topic: 'Ampulün işi',
        meaning: 'Ampul akımı harcamaz; elektrik enerjisini ışık ve ısı enerjisine dönüştürür.',
        hints: ['Akım azalmıyorsa pil neden bitiyor? Ampul neyi neye çeviriyor?', 'Ampul ışık veriyor ve ısınıyor. Bu nereden geliyor?'],
        says: text => / enerji/.test(text) && / (isi|isig|isik)/.test(text) && / (donus|cevir|cevr|olur|oluyor|verir|veriyor|harca)/.test(text) &&
          !/ (donusmez|donusmuyor|donusturmez|cevirmez)/.test(text)
      }
    ]
  },
  [EXPERIMENTS.spring]: {
    claim: 'Aynı yaya dört kat kütle asınca hem uzama hem de bir salınımın süresi dört katına çıkar. Sence haklı mıyım?',
    convinced: 'İkna oldum! Aynı yayda kütle dört katına çıkınca denge uzaması dört katına, periyot ise iki katına çıkıyor.',
    concepts: [
      {
        id: 'stretch_mass', topic: 'Denge uzaması',
        meaning: 'Aynı yay ve yerçekiminde denge uzaması kütleyle doğru orantılıdır.',
        hints: ['100 g ve 400 g için cetveldeki uzamaları karşılaştır. Oran kaç?', 'Dengede yay kuvveti ağırlığa eşit. Ağırlık dört katına çıkarsa uzama nasıl değişir?'],
        says: text => / (uzama|uzar|uzadi)/.test(text) && !/ (degil|cikmaz|artmaz|ters)/.test(text) &&
          (/ (kutle|agirlik)\S* (dogru )?orantili/.test(text) || / (uzama\S*|yay) (da )?(4|dort) kat/.test(text))
      },
      {
        id: 'period_mass', topic: 'Salınım süresi',
        meaning: 'Periyot kütlenin kareköküyle orantılıdır. Aynı yayda kütle dört kat olunca periyot iki kat olur.',
        hints: ['100 g ile 400 g için on salınım sürelerini birbirine böl. Kaç kat fark var?', 'T = 2π√(m/k) bağıntısında kütle kökün içinde. Dördün karekökü kaç?'],
        says: text => / (periyot|periyod|salinim suresi)/.test(text) && !/ (degil|cikmaz|artmaz|azal|ters)/.test(text) &&
          (/ kutle\S* karekok\S* (dogru )?orantili/.test(text) || / (periyo[td]\S*|salinim suresi) (ise |de )?(2|iki) kat/.test(text))
      }
    ]
  },
  [TOPICS.faraday]: {
    claim: 'Yıldırımda araba seni lastikleri sayesinde korur! Lastik elektriği geçirmez, bitti gitti. Aksini kanıtlayabilir misin?',
    convinced: 'Tamam, ikna oldum! Koruyan lastik değil, metal kafesmiş. Yük metalin dış yüzeyinde kalıp toprağa akıyor, içeri girmiyor.',
    concepts: [
      {
        id: 'metal_korur',
        topic: 'Koruyan şey',
        meaning: 'İçeridekini koruyan metal kafestir; plastik kabin korumaz.',
        hints: ['Plastik kabinde ve metal kafeste sensör ne gösterdi?', 'İki kabin arasında değişen tek şey neydi? Sonuç nasıl değişti?'],
        says: text => {
          if (/ (metal|kafes)\S* (degil|koruma[zd]|korumuyor)/.test(text)) return false
          const bad = / (koruma[zd]|korumuyor|kirmizi|gecti|girdi|guvenli degil)/.test(text)
          const good = / (koru(?!ma[zd]|muyor)|guvenli(?! degil)|yesil|gecme[zd]|gecirme[zd]|gireme[zd]|girme[zd]|girmiyor|ulasma[zd])/.test(text)
          return (/ (metal|kafes)/.test(text) && good) || (/ plastik/.test(text) && bad)
        }
      },
      {
        id: 'lastik_onemsiz',
        topic: 'Lastiklerin rolü',
        meaning: 'Lastikler çıkarılınca da metal kafes korur; koruyan lastik değildir.',
        hints: ['Lastikleri söktüğünde sensör kırmızı yandı mı?', 'Lastikli ve lastiksiz kafesi karşılaştır. Fark var mı?'],
        says: text => {
          if (!/ lastik/.test(text)) return false
          if (/ lastik(siz|ler olmadan|ler olmasa|ler olmayinca|leri? (sok|cikar)\S*)/.test(text)) {
            return / (yine|hala|koru|guvenli|yesil|ayni|fark yok|degisme[zd])/.test(text) && !/ (koruma[zd]|korumuyor|kirmizi|guvenli degil)/.test(text)
          }
          return / lastik\S* (\S+ )?(degil|onemsiz|etkilemez|etkisi yok|ilgisi yok|rolu yok|gerek yok|koruma[zd]|korumuyor|(hic )?(fark ?etme|onemli degil|bir sey degistirme))/.test(text)
        }
      },
      {
        id: 'yuk_dis_yuzeyde',
        topic: 'Yükün yolu',
        meaning: 'Elektrik yükü metalin dış yüzeyinde kalır ve oradan toprağa akar; içeri girmez.',
        hints: ['Yıldırım kafese çarptı ama içeri girmedi. Peki nereye gitti?', 'Elektrik yükü metalin neresinde dolaşıyor olabilir?'],
        says: (text, asked) => / (yuk(u|un|ler|leri)? |elektri|akim|yildirim|elektron)/.test(text + asked) &&
          / (dis (yuzey|taraf|kis)|dista|disin|disar|yuzey|etraf|cevre|topra)/.test(text) &&
          !/ (icinden gec|icine gir|iceri gir|ic yuzey)(?!me|miyor)/.test(text) && !/ (kalma[zd]|akma[zd]|gitme[zd]|degil) /.test(text)
      }
    ]
  },
  [TOPICS.orbit]: {
    claim: 'Uydular düşmez, çünkü orada yerçekimi yok! Uzayda her şey havada asılı kalır. Aksini kanıtlayabilir misin?',
    convinced: 'Tamam, ikna oldum! Orada da yerçekimi varmış. Uydu durmadan düşüyor ama yana doğru çok hızlı gittiği için yere varamıyor.',
    concepts: [
      {
        id: 'yercekimi_var',
        topic: 'Uzayda yerçekimi',
        meaning: 'Uydunun bulunduğu yükseklikte de yerçekimi vardır; yörüngede tutan odur.',
        hints: ['Yerçekimi olmasaydı fırlattığın uydu nereye giderdi?', 'Uydunun yolu neden düz değil de eğri? Onu ne büküyor?'],
        says: (text, asked) => {
          const free = / (duz|ucup|uzaklas|kacar|uzaya|savrul)/.test(text)
          if (/ (olmasaydi|olmasa|olmazsa|yok olsa\S*)/.test(text)) return GRAVITY.test(text) && free
          if (/ olmasaydi/.test(asked) && GRAVITY.test(asked) && free) return true
          if (/ (yok|yoktur|sifir|olmadig\S*)(?! degil) /.test(text)) return false
          return (GRAVITY.test(text) && / (var|vardir|varmis|cek|buk|tut|etki|yok degil|sifir degil)/.test(text.replace(/ (yer ?)?cekim\S*/g, ' '))) ||
            / (dunya|yer)\S* .*(cekiyor|ceker|cektigi|cekmesi)/.test(text)
        }
      },
      {
        id: 'surekli_duser',
        topic: 'Uydunun hareketi',
        meaning: 'Yörüngedeki uydu da sürekli Dünya\'ya doğru düşer.',
        hints: ['Yavaş attığın uydu yere indi. Hızlı olan hiç mi düşmüyor?', 'Uydunun yolu sürekli Dünya\'ya doğru kıvrılıyor. Buna ne denir?'],
        says: text => / (dus(er|uyor|mekte|me halinde|tug)|serbest dusus)/.test(text) &&
          !/ (dusmez|dusmuyor|dusmedi) (cunku|zaten)/.test(text) && !/ (yavas|dur(ursa|unca|sa)|hizi (azal|yetme|az ))/.test(text) && !/ (duser|dusuyor) (degil|diyemey)/.test(text)
      },
      {
        id: 'yatay_hiz',
        topic: 'Hızın rolü',
        meaning: 'Uydu yatay hızı çok büyük olduğu için düşerken yere varamaz, Dünya\'nın çevresinde dolanır.',
        hints: ['Aynı yerden attın, biri yere çarptı, biri döndü. Neyi değiştirdin?', 'Madem düşüyor, neden yere varamıyor?'],
        says: text => / (hiz|km)/.test(text) && !/ (hiz\S* (yok|onemsiz|etkileme|ilgisi)|yavas)/.test(text) &&
          / (yatay|yana|yan |ileri|yere (\S+ )?(var|carp|dusme|ulas|deg)|iskala|kavis|yuvarlak|don(er|uyor|dug)|dolan|etraf|cevre|yorunge)/.test(text)
      }
    ]
  },
  [TOPICS.alkali]: {
    about: / (metal|lityum|sodyum|potasyum|su(da|ya|yla)? |tepki|tepkime|alev|kabarcik|elektron|atom|cekirdek|siddet|hizli|yavas|farkli|ayni )/,
    claim: 'Bütün metaller suda aynı davranır! Metal metaldir, suya atarsın, dibe batar. Aksini kanıtlayabilir misin?',
    convinced: 'Tamam, ikna oldum! Lityum, sodyum, potasyum sırasıyla tepkime şiddetleniyor. Son elektron uzaklaştıkça daha kolay kopuyormuş.',
    concepts: [
      {
        id: 'ayni_degil',
        topic: 'Metallerin tepkisi',
        meaning: 'Metaller suda aynı davranmaz; tepkimelerin şiddeti farklıdır.',
        hints: ['Üç metali suya attın. Üçünde de aynı şeyi mi gördün?', 'Lityumla potasyumu karşılaştır. Suda ne yaptılar?'],
        recap: 'Kardeşlerin soyadı birdir, huyları değil. Bir maddenin huyu da ancak denenerek anlaşılır.',
        example: {
          ask: 'Demir çivi de metal. Onu suya atsan alev alır mıydı, ne olurdu?',
          says: text => / (almaz|almiyor|yanmaz|yanmiyor|olmaz|vermez|paslan|batar|sakin)/.test(text) && !/ (evet|ayni sekilde|ayni sey)/.test(text)
        },
        says: text => !/ farkli (degil|davranma)/.test(text) &&
          (/ (farkli|degisik)/.test(text) || / ayni .*(degil|davranma[zd]|davranmiyor|verme[zd]|vermiyor|olma[zd])/.test(text) || alkaliOrder(text))
      },
      {
        id: 'siralama',
        topic: 'Tepkimenin sırası',
        meaning: 'Suyla tepkime lityum, sodyum, potasyum sırasıyla şiddetlenir.',
        hints: ['Üçünü sakinden şiddetliye doğru sıralayabilir misin?', 'Hangisi yavaşça köpürdü, hangisi alev aldı?'],
        recap: 'Bir tepkimenin gücü ısısından, alevinden ve ne kadar çabuk bittiğinden anlaşılır. Üçünü de sen gördün.',
        example: {
          ask: 'Rubidyum, aynı grupta potasyumun hemen altında durur. Suda potasyumdan daha mı sakin olurdu, daha mı şiddetli? Nedenini de söyle.',
          says: text => / (siddetli|hizli|guclu|patla|tehlikeli)/.test(text) && !/ (sakin|yavas|degil|siddetsiz)/.test(text) &&
            / (cunku|icin|sira|alt(ta|inda)|asagi|indikce|buyu|elektron|grup|art(ar|iyor|tigi|tikca))/.test(text)
        },
        says: (text, asked) => alkaliOrder(text) ||
          (/ siralayabilir/.test(asked) && / (lityum|li) .*(sodyum|na) .*(potasyum|k) /.test(text))
      },
      {
        id: 'elektron_uzak',
        topic: 'Şiddetin nedeni',
        meaning: 'Grupta aşağı indikçe atom büyür; son elektron çekirdekten uzaklaşır ve daha kolay kopar.',
        hints: ['Üçünün de son katmanında bir elektron var. Öyleyse farkı ne yaratıyor?', 'Hangi atom daha büyük? Bu, son elektronu nasıl etkiler?'],
        recap: 'Çekirdek artı, elektron eksi yüklüdür; birbirlerini çekerler. Bu çekimin gücü mesafeye bağlıdır.',
        example: {
          ask: 'Bir mıknatıs düşün: çivi yakınken mi rahat ayrılır, uzakken mi? Peki bu, potasyumun son elektronu için ne demek?',
          says: text => / uza[kg]/.test(text) && / (kolay|rahat|zayif|az |kop)/.test(text) && / (potasyum|elektron|atom)/.test(text) &&
            !/ uza[kg]\S*( \S+)? (zor|guclu)/.test(text) && !/ yakin\S*( \S+)? (kolay|rahat|zayif)/.test(text)
        },
        says: text => {
          if (!/ (elektron|atom|yaricap|cekirde|katman)/.test(text)) return false
          const far = / (uzak|uzag|kolay|buyu|artar|artiyor|fazla)/.test(text), near = / (zor|yakin|kucuk|kucul)/.test(text)
          const lithium = / lityum(un|da|unki)? /.test(text), potassium = / potasyum(un|da|unki)? /.test(text)
          if (far && near) return lithium && potassium && / (lityum((?! potasyum).)* (zor|yakin|kucuk)|potasyum((?! lityum).)* (uzak|kolay|buyuk))/.test(text)
          return near ? lithium && !potassium : far && (!lithium || potassium)
        }
      }
    ]
  },
  [TOPICS.division]: {
    about: / (hucre\S*|evre\S*|metafaz\S*|anafaz\S*|interfaz\S*|profaz\S*|telofaz\S*|kromozom\S*|kromatit\S*|mitoz\S*|mayoz\S*|ilac\S*|kok\S*|uzun|kisa|hizli|yavas|sure\S*|iplik\S*|yari\S*|cekirdek\S*) /,
    claim: 'Mikroskopta en çok interfaz gördüm, demek ki en hızlı evre o! İlaç da bütün hücreleri öldürmüş olmalı. Aksini kanıtlayabilir misin?',
    convinced: 'Tamam, ikna oldum! Çok görülen evre uzun sürüyormuş. İlaç hücreleri metafazda tutmuş, mayoz da kromozomu yarıya indiriyormuş.',
    concepts: [
      {
        id: 'cok_uzun',
        topic: 'Evrelerin süresi',
        meaning: 'Bir evrede çok hücre görülmesi o evrenin hızlı değil, uzun sürdüğünü düşündürür.',
        hints: ['Sayımına bak: hangi evrede en çok hücre vardı? 24 saatlik halkada o evre ne kadar yer tuttu?', 'Metafazda az hücre bulduk. Döngüyü izlerken metafaz nasıl geçti?'],
        recap: 'Bir fotoğraf tek bir anı gösterir. O anda kimi yakalayacağın, kimin orada ne kadar kaldığına bağlıdır.',
        example: {
          ask: 'Trafik ışığına rastgele 20 kez baktın, 14’ünde kırmızıydı. Kırmızı için ne söylersin, neden?',
          says: text => / (uzun|daha cok yan|fazla yan|cok kal)/.test(text) && !/ (hizli|kisa)/.test(text)
        },
        says: (text, asked) => !/ (uzun|yavas) (degil|surme[zd])/.test(text) && (
          // "Uzun sürüyor" is whole when Can asked about the phase with the most cells, "çok hızlı" when he asked how the metaphase went.
          (/ (hangi evrede en cok|en cok interfaz|kirmizi icin) /.test(asked) && / (uzun|yavas|(cok|fazla) (zaman|kal)\S*|hizli degil)/.test(text) && !/ (kisa|hizli (?!degil)|metafaz|anafaz)/.test(text)) ||
          (/ metafaz nasil gecti /.test(asked) && / (kisa|hizli|cabuk)/.test(text) && !/ (interfaz|uzun|degil|surme[zd])/.test(text)) ||
          (/ (uzun|yavas|cok kal|fazla kal)/.test(text) && / (interfaz|cok|fazla|evre)/.test(text) && !/ (metafaz|anafaz)\S*( \S+){0,2} (uzun|yavas)/.test(text)) ||
          / (az|nadir)\S* .*(kisa|hizli|cabuk)/.test(text) || / (metafaz|anafaz)\S*( \S+){0,3} (kisa|hizli|cabuk)/.test(text))
      },
      {
        id: 'metafazda_kalir',
        topic: 'İlacın etkisi',
        meaning: 'Paklitaksel kardeş kromatitlerin ayrılmasını engeller; hücreler metafazda birikir.',
        hints: ['İlaçlı kökte hangi evrenin sayısı arttı, hangileri sıfıra indi?', 'Hücreler anafaza geçemedi. Anafazda ne olması gerekirdi?'],
        recap: 'İğ iplikleri çalışan halatlar gibidir: kısalmaları gerekir. İlaç bu halatları dondurur.',
        example: {
          ask: 'Bir asansör hep 3. katta bekliyor ve 4. katta hiç kimse yok. Sorun nerede olabilir? Bunu ilaçlı hücrelere uygula.',
          says: text => / (metafaz\S*|anafaz\S*|kromatit\S*|ayril\S*|ortada)/.test(text) && / (takil|kal|bekl|birik|gecem|gecme|ayrilam|ayrilma|cikam|dur)/.test(text)
        },
        says: (text, asked) => (/ (ilac\S*|anafaz\S*|asansor) /.test(asked) && / (ayrilam|ayrilma[zd]|ayrilmiyor|bolunem|takil(di|mis|iyor|ip))/.test(text) && !/ degil /.test(text)) ||
          (/ ne olmasi gerekirdi /.test(asked) && / (ayril|cekil)/.test(text) && !/ hucre/.test(text)) ||
          / oldurme\S* .*(durdur|takil(di|mis))/.test(text) || / iplik\S*( \S+)? (dondu|donmus|donuyor|dondurdu|dondurmus|kisalm|kisalam|cekem|calism)/.test(text) || / (bolunme\S*|ayrilma\S*) .*(durdu|durmus|duruyor|durur|engel|onle)/.test(text) ||
          (/ metafaz\S*/.test(text) && / (kal|takil|birik|bekl|dur|art|cogal|ilerleyem|gecem)/.test(text) && !/ (kalma[zd]|takilma[zd]|birikme[zd]|azal)/.test(text)) ||
          / (kromatit|kromozom|kopya)\S* .*(ayrilam|ayrilma[zd]|ayrilmiyor|ayrilmasi\S* (engel|onle|dur)|cekilem)/.test(text) || / anafaz\S* .*(gecem|gecilem|gecme[zd])/.test(text)
      },
      {
        id: 'yariya_iner',
        topic: 'Mitoz ve mayoz',
        meaning: 'Mitozda kromozom sayısı korunur, mayozda yarıya iner.',
        hints: ['8 kromozomlu hücre mitoz geçirirse yeni hücrede kaç kromozom olur? Mayoz geçirirse?', 'Yan yana çizimi düşün: iki hücre mi dört hücre mi, içlerinde kaçar kromozom vardı?'],
        recap: 'Kök uzarken yeni hücre eskisinin işini yapar. Yumurta ve sperm ise birleşince tam takım olur.',
        example: {
          ask: 'İnsanda vücut hücresi 46 kromozomludur. Derin yenilenirken ve yumurta hücresi oluşurken yeni hücrede kaçar kromozom olur?',
          says: text => / 46 /.test(text) && / 23 /.test(text) && !/ (deri\S*|mitoz\S*)( (?!yumurta|mayoz|46)\S+){0,2} 23 /.test(text) && !/ (yumurta\S*|mayoz\S*)( (?!deri|mitoz|23)\S+){0,2} 46 /.test(text)
        },
        says: (text, asked) => !/ mitoz\S*( (?!mayoz)\S+){0,3} (yari\S*|4|23) /.test(text) && !/ mayoz\S*( (?!mitoz)\S+){0,3} (ayni|8|46|degisme\S*|korun\S*) /.test(text) &&
          ((/ mayoz\S* .*(yari|4e? |23 )/.test(text) && / mitoz\S* .*(ayni|8 |46 |degisme|korun|sabit)/.test(text)) ||
          // Can just asked about both divisions: the half is the part that tells them apart.
          (/ (mitoz\S* .*mayoz\S*|kacar kromozom) /.test(asked) && !/ degil /.test(text) && (/ mayoz\S* .*(yari|4e? )/.test(text) || / mitoz\S* .*(ayni|degisme|korun|sabit).* mayoz\S* .*azal/.test(text) || / 8 (ve )?4 $/.test(text))))
      }
    ]
  },
  [TOPICS.biodiversity]: {
    about: / (tur\S*|canli\S*|hayvan\S*|cesit\S*|denge\S*|esit\S*|dagil\S*|ova\S*|yamac\S*|orman\S*|tombik\S*|pulkanat\S*|uzunbaca\S*|kapan\S*|sayi\S*|gece\S*|zengin\S*) /,
    claim: 'Üç bölgede de 20 canlı saydık, demek ki üçü de eşit çeşitli! Orman’da ilk gece Uzunbacak görmedik, orada hiç yok. Aksini kanıtlayabilir misin?',
    convinced: 'Tamam, ikna oldum! Toplam sayı yetmiyormuş: kaç tür olduğu ve canlıların nasıl dağıldığı önemli. Görmemek de yok demek değil.',
    concepts: [
      {
        id: 'tur_sayisi',
        topic: 'Toplam sayı yeter mi?',
        meaning: 'Çeşitlilik canlıların toplam sayısıyla değil, önce kaç farklı tür olduğuyla ilgilidir.',
        hints: ['Üç bölgede de 20 canlı var. Peki Orman’da Yamaç’taki her şeyi gördün mü?', 'Tabloda satırları karşılaştır. Toplam aynı, ne farklı?'],
        recap: 'Bir kutuda 20 kalem olabilir. Kutunun kaç renk taşıdığını kalem sayısı söylemez.',
        example: {
          ask: 'Bir bahçede 100 papatya var. Ötekinde 10 papatya, 10 lale, 10 gül. Hangisi daha çeşitli, neden?',
          says: text => / (ikinci|oteki|obur|diger|lale|gul)\S* /.test(text) && / (tur|cesit|farkli|3|uc)\S* /.test(text) && !/ (ilk|birinci|100)\S* .*daha cesitli/.test(text)
        },
        says: (text, asked) => !/ (tur|cesit)\S*( sayi\S*)? (ayni|esit|onemsiz)/.test(text) &&
          ((/ ne farkli /.test(asked) && / (tur|cesit)\S* /.test(text)) || (/ her seyi gordun mu /.test(asked) && / uzunbaca\S* .*(yok|gorme|eksik)/.test(text)) ||
          / turler\S* farkli /.test(text) || / kac (farkli |ayri |cesit )?tur oldu/.test(text) || / (tur|cesit)\S* (daha )?(az|eksik) /.test(text) || / (tur cesidi|tur cesitliligi|cesit sayisi) /.test(text) ||
          / (farkli|iki|2|uc|3) tur/.test(text) || / tur sayi\S* .*(farkli|onemli|bak\S*|az|fazla|cok) /.test(text) || / (toplam|sayi|20)\S* .*(yetme[zd]|yetmiyor|onemli degil|gostermez)/.test(text))
      },
      {
        id: 'denge',
        topic: 'Ova ile Yamaç',
        meaning: 'Tür sayısı aynıyken canlılar türlere daha dengeli dağılmışsa çeşitlilik daha yüksektir.',
        hints: ['Ova’da da Yamaç’ta da üç tür var. İndeksleri neden %19 ve %67 çıktı?', 'Ova’daki 20 canlının kaçı aynı türdendi? Yamaç’ta durum nasıldı?'],
        recap: 'İndeks şunu sorar: rastgele iki canlı seçsen ne kadar sık farklı çıkarlar?',
        example: {
          ask: 'A sınıfında 18 kişi futbol, 1 kişi satranç, 1 kişi resim seçti. B sınıfında 7, 7 ve 6 kişi. Hangi sınıfın ilgisi daha çeşitli, neden?',
          says: text => / (b|ikinci|7)\S* /.test(text) && / (denge|esit|yakin|dagil|18|cogu|tek)\S* /.test(text) && !/ a (sinifi )?daha cesitli/.test(text)
        },
        says: (whole, asked) => {
          const text = whole.replace(/ (dengeli|esit) (dagilm\S* )?degil/g, ' dengesiz')
          return !/ yamac\S* (daha )?dengesiz| ova\S* (daha )?(dengeli|esit)/.test(text) && (
          (/ kaci ayni turdendi /.test(asked) && / (18\S*|cogu|hepsi|tombik\S*) /.test(text)) || / yamac\S* (daha )?(esit|7 7 6)/.test(text) || / dagilim\S* .*(farkli|ayni degil)/.test(text) || / ova\S* (hep|cogu\S*|hepsi) (tombik|ayni)/.test(text) ||
          / (dengeli|dengesiz|esit dagil\S*) /.test(text) || / (18|cogu|neredeyse hepsi)\S* .*(ayni|tek|tombik)/.test(text) || / ova\S* .*(tek|ayni) tur/.test(text))
        }
      },
      {
        id: 'algilama_siniri',
        topic: 'Orman’daki sıfır',
        meaning: 'Bir canlının görülmemesi onun orada olmadığını kanıtlamaz; yöntemin algılama sınırı vardır.',
        hints: ['Orman’da ilk gece Uzunbacak sıfırdı. İkinci gece ne oldu?', 'Tek kapan ve tek gece bütün ormanı görebilir mi?'],
        recap: 'Bir kapan yalnız önünden geçeni çeker, o da çalıştığı süre boyunca.',
        example: {
          ask: 'Bir gölde bir saat balık tuttun, hiç sazan gelmedi. Gölde sazan var mı, yok mu? Nasıl emin olursun?',
          says: text => / (bilinmez|bilemeyiz|bilemem|emin olama\S*|olabilir|kesin degil|soylenemez|soyleyeme\S*|daha (cok|uzun|fazla)|tekrar|yeniden|bir daha)/.test(text) && !/ (kesinlikle|kesin) yok/.test(text)
        },
        says: (text, asked) => (/ ikinci gece ne oldu /.test(asked) && / (ciktil?\S*|gorundu\S*|gorduk|goruldu\S*|geldi\S*|vardi|bulduk) /.test(text) && !/ (yok\S*|degil) /.test(text)) ||
          (/ butun ormani gorebilir mi /.test(asked) && / (goreme[zd]\S*|yetme[zd]\S*|yetmiyor|kacir\S*) /.test(text)) ||
          / (saklan|gizlen)(mis|ir|iyor|di)/.test(text) || / (orada|ormanda)( \S+)? olabilir/.test(text) || / gorme\S* (ama|fakat) (\S+ )?(var\S*|olabilir|yasiyor) /.test(text) ||
          / (gorme|goreme|gorulme|gorunme|cekme|sifir)\S* .*(yok .*(degil|gelmez)|olabilir|kanitlama|kanit degil)/.test(text) || / ((ikinci|2|ertesi|sonraki|baska|diger|oteki) (gece|gun)\S*|sonra(dan)?) .*(gor[du]|cik(ti|mis|iyor|ar)|geldi)/.test(text) ||
          / (kapan|yontem|kamera)\S* .*(goreme|kacir|sinir)/.test(text) || / (daha (cok|uzun|fazla)|tek|bir|1) gece\S* .*(bekle|gerek|yetme|az )/.test(text)
      }
    ]
  },
  [TOPICS.photosynthesis]: {
    about: / (isi[gk]\S*|lamba\S*|kabarci\S*|oksijen\S*|karbon\S*|co2|bitki\S*|fotosentez\S*|solunum\S*|karanli\S*|gece\S*|yapra\S*|gaz\S*|su\S*|sinir\S*|34|84) /,
    claim: 'Işığı yaklaştırdıkça bitki hep hızlanır, sınırı yok! Karanlıkta da bitki hiçbir şey yapmadan bekler. Aksini kanıtlayabilir misin?',
    convinced: 'Tamam, ikna oldum! Işık yetince sınırı karbondioksit koyuyormuş. Karanlıkta da fotosentez duruyor ama solunum sürüyormuş.',
    concepts: [
      {
        id: 'gaz_oksijen',
        topic: 'Kabarcıktaki gaz',
        meaning: 'Su bitkisinden ışıkta çıkan kabarcıklar fotosentezin ürettiği oksijendir.',
        hints: ['Kabarcıklar lamba yanınca başladı. Bitki ışıkla besin yaparken hangi gaz açığa çıkar?', 'Balıkların soluduğu gaz hangisi? Bitki onu ışıkta üretiyor mu?'],
        recap: 'Fotosentez iki şey üretir: bitkinin kullandığı besin ve dışarıya çıkan bir gaz.',
        example: {
          ask: 'Balıklı bir akvaryuma neden canlı su bitkisi koyarlar? Işık açıkken bitki balığa ne sağlar?',
          says: text => / (oksijen\S*|o2) /.test(text) && !/ (oksijen\S*|o2)( \S+){0,2} (kullan|tuket|harca|azal)/.test(text)
        },
        says: (text, asked) => / (oksijen\S*|o2) /.test(text) && !/ (oksijen\S*|o2) (azal|yok)/.test(text) && (/ (hangi gaz|gaz hangisi) /.test(asked) || / (kabarci\S*|cik\S*|uret\S*|ver\S*|gaz\S*|fotosentez\S*|olus\S*|yap\S*) /.test(text)) && !/ (oksijen\S*|o2) degil/.test(text) && !/ (oksijen\S*|o2)( \S+){0,1} (alir|aliyor|kullan|tuket|harca)/.test(text)
      },
      {
        id: 'sinir_karbondioksit',
        topic: 'Artış neden durdu?',
        meaning: 'Işık yeterince artınca hızı karbondioksit sınırlar; karbondioksit eklenince hız yeniden artar.',
        hints: ['14 cm’de ve 10 cm’de aynı sayıyı buldun. Işık artmıştı, peki ne yetmedi?', 'Karbonat eklenince kabarcık 34’ten 84’e çıktı. Karbonat suya ne sağladı?'],
        recap: 'Bir işi en eksik malzeme durdurur. Bol olanı daha da artırmak bir şey değiştirmez.',
        example: {
          ask: 'Bir serada güneş çok güçlü ama kapılar kapalı, hava hiç değişmiyor. Bitkiler yavaş büyüyor. Daha güçlü lamba mı alırsın, ne yaparsın? Neden?',
          says: text => / (karbondioksi\S*|karbon dioksi\S*|co2|havalandir\S*|kapi\S*|hava\S*) /.test(text) && !/ (lamba|isik) (alirim|alirdim|takarim|ekler)/.test(text)
        },
        says: (text, asked) => !/ (karbondioksi\S*|karbon dioksi\S*|co2) (onemsiz|fark etmez|degil)/.test(text) &&
          ((/ (ne yetmedi|ne sagladi|ne yaparsin) /.test(asked) && / (karbondioksi\S*|karbon dioksi\S*|co2) /.test(text) && !/ (fazla|cok|azalt\S*|isik\S*|gerek (yok|degil)|gerekmez|gereksiz) /.test(text)) ||
          / (karbondioksi\S*|karbon dioksi\S*|co2) (lazim|gerek(?!( yok|siz|mez|mi))|yok |ihtiyac)/.test(text) || / (karbondioksi\S*|karbon dioksi\S*|co2) .*(yetme|yetmi|yetersiz|bit\S*|az |azdi|azal\S*|eksi\S*|sinir\S*|kalma\S*)/.test(text) || / (karbonat\S*|karbondioksi\S*|karbon dioksi\S*|co2) .*(art\S*|cogal\S*|hizlan\S*|84)/.test(text) && !/ (artma[zd]|artmiyor|hizlanma)/.test(text))
      },
      {
        id: 'karanlikta_solunum',
        topic: 'Karanlıkta ne olur?',
        meaning: 'Karanlıkta fotosentez durur, ama bitki solunuma devam eder; solunum gece de gündüz de sürer.',
        hints: ['Lamba sönünce kabarcık 0 oldu. Duran olay hangisi, süren olay hangisi?', 'Bitkinin hücreleri gece enerjiyi nereden bulur?'],
        recap: 'Her canlı hücre durmadan enerji ister. Bitkinin hücreleri de gece canlı kalır.',
        example: {
          ask: 'Havası sızdırmayan karanlık bir kutuda bitki var. Bir gün sonra kutudaki oksijen azalmış. Bunu hangi olay yaptı?',
          says: text => / solunum\S* /.test(text) && !/ solunum\S* (degil|dur\S*|yapma\S*)/.test(text)
        },
        says: (text, asked) => (/ (suren olay hangisi|enerjiyi nereden) /.test(asked) && / (solunum\S*|nefes al(ir|iyor|arak|maya)|oksijen\S* (al(ir|iyor)|kullan(ir|iyor)|harc(ar|iyor))) /.test(text) && !/ (solunum|nefes)\S*( \S+)? (dur(du|ur|uyor|mus)|yapm|yok|alm|biter|degil)/.test(text)) ||
          / (solunum\S*|nefes\S*) /.test(text) && / (al(ir|iyor)|sur\S*|devam|yap\S*|hep|her zaman|durma\S*|gece\S*|karanli\S*) /.test(text) && !/ (solunum\S*|nefes\S*)( da| de)? (dur(du|ur|uyor)|yapma\S*|yapm[iu]yor\S*|yok|alma[zd]\S*|almiyor|biter)/.test(text)
      }
    ]
  }
}
