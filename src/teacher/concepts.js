import { EXPERIMENTS } from '../core/contracts.js'

/** Lower case, no Turkish accents, no punctuation, one space around every word. */
export function fold(text) {
  const letters = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' }
  return ' ' + text.toLocaleLowerCase('tr')
    .replace(/[çğıöşüâîû]/g, letter => letters[letter])
    .replace(/['’]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim() + ' '
}

export const numbersIn = text => (text.match(/\d+(?:[.,]\d+)?/g) ?? []).map(value => Number(value.replace(',', '.')))

/** True when the text contains a time or g value that the student really measured. */
export function citesMeasurement(text, result) {
  const known = Object.entries(result.measurements ?? {})
    .filter(([key, value]) => typeof value === 'number' && value > 0 && !/height|mass/i.test(key))
    .map(([, value]) => value)
  if (result.g > 0) known.push(result.g)
  return numbersIn(text).some(said => known.some(value => Math.abs(said - value) <= Math.max(.05, value * .03)))
}

// The "says" rules run on folded text. They only judge answers when the model is unreachable.
const GRAVITY = / (yer ?cekim|cekim|ivme|g )/
const SMALL = / (kucu|az |azal|azdir|dusuk|zayif)/
const BIG = / (buyu|fazla|guclu|yuksek)/
const ON_MARS = / mars(ta|taki|in)? /
const ON_EARTH = / dunya(da|daki|nin)? /

/**
 * Required concepts per experiment. "topic" is shown to the student, so it must not give the answer away.
 * @type {Record<string, { claim: string, convinced: string, concepts: Array<{ id: string, topic: string,
 *   meaning: string, hints: string[], measured?: boolean, says?: (text: string) => boolean }> }>}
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
        says: text => GRAVITY.test(text) && !/ (ayni|degil) /.test(text) &&
          ((ON_MARS.test(text) && SMALL.test(text) && !BIG.test(text) && !/ (dunya(da|daki|nin)) .* (kucu|az |dusuk|zayif)/.test(text)) ||
          (ON_EARTH.test(text) && BIG.test(text) && !SMALL.test(text) && !/ mars(ta|taki|in) .* (buyu|fazla|guclu|yuksek)/.test(text)))
      },
      {
        id: 'sure_g_ile_ilgili',
        topic: 'Düşme süresi',
        meaning: 'Düşme süresi yerçekimi ivmesine bağlıdır: g küçülünce aynı yükseklikten düşme süresi uzar (veya g büyüyünce kısalır).',
        hints: ['Peki yerçekimi değişince düşme süresine ne oluyor? Nedenini de söyle.', 'Aynı yükseklikten bıraktın. Süreyi değiştiren şey ne olabilir?'],
        says: text => {
          if (!GRAVITY.test(text) || / (ayni sure|etkilemez|bagli degil)/.test(text)) return false
          const slow = / (yavas|gec |uzun|uza|artar|artiyor)/.test(text), fast = / (hizli|cabuk|erken|kisa|azalir)/.test(text)
          return (slow && !fast && SMALL.test(text) && !BIG.test(text)) || (fast && !slow && BIG.test(text) && !SMALL.test(text))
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
  }
}
