import { fold } from '../teacher/concepts.js'

/**
 * @typedef {{ text: string, when: RegExp, not?: RegExp, recap: string, ask: string }} Idea
 *   text: the idea in one sentence, when: words that show it (folded text), not: words that deny it,
 *   recap: the missing reason, ask: Can's next question about it
 */

/** Judges without a model. One idea needs at least three words of the student. */
export function judge(ideas, message, before = []) {
  const said = fold(message) + ' ', enough = said.trim().split(/\s+/).length >= 3
  const covered = ideas.map((_, i) => i).filter(i => before.includes(i) || (enough && ideas[i].when.test(said) && !ideas[i].not?.test(said)))
  const missing = ideas.findIndex((_, i) => !covered.includes(i))
  if (missing < 0) return { covered, reply: '' }
  const { recap, ask } = ideas[missing], start = covered.length > before.length ? 'Bunu kabul ediyorum! Ama bir neden eksik.' : enough ? 'Henüz ikna olmadım.' : 'Biraz daha anlat, tek kelime yetmez.'
  return { covered, reply: `${start} ${recap} Hadi tekrar dene: ${ask}` }
}

export const PROOFS = {
  orbit: {
    stem: 'Can soruyor: “Madem 400 km yukarıda yerçekimi var, uydu neden düşmüyor? Astronotlar neden süzülüyor?” Ona kendi cümlelerinle anlat.',
    convinced: 'İkna oldum! Uzayda yerçekimi varmış; uydular hep düşüyor da yere yetişemiyor.',
    ideas: [
      { text: 'Orada da yerçekimi var ve uyduyu çekiyor', when: / (yer ?cekim\S*|cekim\S*)( \S+){0,5} (var\S*|cek(er|iyor\S*|ip)|tut\S*|etki\S*|buk\S*)/, not: / (yer ?cekim\S*|cekim\S*) (yok\S*|olmadig\S*|bulunm\S*)/, recap: 'Yerçekimini kapatınca uydu dümdüz gitmişti.', ask: 'uyduyu Dünya’nın çevresinde tutan ne?' },
      { text: 'Uydu yana doğru çok hızlı gidiyor', when: / (hiz\S*|saniyede|km s|kilometre)/, recap: 'Yavaş attığında uydu yere çakılmıştı.', ask: 'düşmemesi için uydunun nesi büyük olmalı?' },
      { text: 'Sürekli düşüyor ama yere yetişemiyor', when: / (dusuyor\S*|duser\S*|dusus\S*|dusmeye|duserken|iskal\S*|yetis\S*|kivril\S*|yuvarlak\S*)/, not: / (dusmuyor|dusmez)\S* (cunku )?(yer ?cekimi yok)/, recap: 'Uydu ilerlerken yer de altından kıvrılıyor.', ask: 'uydu ve içindeki astronot aslında birlikte ne yapıyor?' }
    ]
  },
  world: {
    stem: 'Can soruyor: “Yıldıza en yakın gezegen en sıcak olur işte!” Venüs’ün neden Merkür’den sıcak olduğunu ona kendi cümlelerinle anlat.',
    convinced: 'İkna oldum! En yakın olan değil, ısıyı en iyi tutan en sıcaktır.',
    ideas: [
      { text: 'Venüs’ün kalın bir havası var, Merkür’ün neredeyse yok', when: / (atmosfer\S*|hava(si\S*|nin|da|yi)?|karbondioksit\S*|co2|gaz\S*|sera\S*) /, recap: 'Merkür’ün çevresi neredeyse boş, Venüs ise kalın bir örtüyle kaplı.', ask: 'Venüs’te olup Merkür’de olmayan ne?' },
      { text: 'Bu hava ısıyı tutar, kaçırmaz', when: / (isi\S*|sicak\S*)( \S+){0,5} (tut\S*|hapse\S*|birak\S*|kacir\S*|kacm\S*|kacam\S*|sakla\S*|kal(ir|iyor\S*))|sera etki\S*/, recap: 'Sera sürgüsünü artırınca sıcaklık yükselmişti.', ask: 'kalın hava ısıya ne yapıyor?' },
      { text: 'Yalnız uzaklığa bakmak yetmez', when: / (uzak\S*|yakin\S*|mesafe\S*)/, recap: 'Merkür yıldıza daha yakın ama Venüs ondan sıcak çıktı.', ask: 'yıldıza uzaklık tek başına yeter mi?' }
    ]
  }
}
