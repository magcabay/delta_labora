// Words of the first page.
import chatShot from '../assets/land-chat.webp'
import dangerShot from '../assets/land-danger.webp'
import orbitShot from '../assets/land-orbit.webp'
import venusShot from '../assets/land-venus.webp'
import whyShot from '../assets/land-why.webp'
import { icon } from './dom.js'

const shot = (image, alt, caption, extra = '') => `<figure class="why-shot"${extra}><img src="${image}" alt="${alt}" loading="lazy"><figcaption>${caption}</figcaption></figure>`
const OFFLINE = [['Bütün deneyler', true], ['Can’ın hazır cevapları', true], ['Defterim ve rozetler', true], ['Canlı yapay zekâ sohbeti', false], ['Hesap ve eşitleme', false]]

/** What the platform really does today. */
export const WHY = [
  { title: 'Gerçek zamanlı 3B deneyler', text: 'Şişeyi tutar, sıvıyı döker, uyduyu fırlatırsın. Sonuç gerçek formüllerle o anda hesaplanır.',
    view: () => shot(orbitShot, 'Uydu deneyinden ekran görüntüsü', 'Uydu deneyi, uygulamadan ekran görüntüsü', ' data-tilt') },
  { title: 'Yapay zekâ destekli sorgulama', text: 'Can cevabı söylemez, “Neden?” diye sorar. Nedenini kendi cümlenle anlatınca ikna olur.',
    view: () => shot(chatShot, 'Can ile sohbet ekranı', '“Can’a sor” paneli, uygulamadan ekran görüntüsü', ' data-tilt') },
  { title: 'Herkes için erişilebilir bilim', text: 'Laboratuvarı olmayan okulda da, internetsiz de çalışır. Türkçe, altyazılı ve klavyeyle oynanır.',
    view: () => `<div class="why-offline"><p class="why-net" role="status"></p><table><thead><tr><th>Ne</th><th>İnternetsiz</th></tr></thead><tbody>${OFFLINE.map(([text, ok]) => `<tr><td>${text}</td><td>${ok ? `<span class="ok">${icon('check', 18)}Çalışır</span>` : '<span>Sunucu gerekir</span>'}</td></tr>`).join('')}</tbody></table></div>` }
]

/** The introduction: real pictures of the experiments with captions. No sound is needed to follow it. */
export const FILM = [
  { image: orbitShot, text: 'Labora, laboratuvarı olmayan okullar için bir sanal laboratuvar. Burada bir uyduyu yörüngeye sen oturtursun.' },
  { image: whyShot, text: 'Malzemeyi sen seçer, karışımı sen yaparsın. Her gözlemden sonra aynı soru gelir: “Neden?”' },
  { image: chatShot, text: 'Takıldığında Can’a yazarak ya da sesle sorarsın. Cevabı hemen vermez, düşündürür.' },
  { image: dangerShot, text: 'Tehlikeli bir karışım mı? Can deneyi durdurur ve nedenini anlatır. Evde asla denenmeyecek şeyi burada güvenle görürsün.' },
  { image: venusShot, text: 'Kendi gezegenini şekillendirirsin. Sıcaklık gerçek formülle hesaplanır.' },
  { image: orbitShot, text: 'Sonunda nedenini kendi cümlenle anlatır, Can’ı ikna edersin. Hazırsan başlayalım.' }
]
