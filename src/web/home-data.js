// Words and drawings of the first page.
import chatShot from '../assets/land-chat.webp'
import dangerShot from '../assets/land-danger.webp'
import orbitShot from '../assets/land-orbit.webp'
import venusShot from '../assets/land-venus.webp'
import whyShot from '../assets/land-why.webp'
import { MIXES, THINGS } from '../chem/mixes.js'
import { icon, motionOff } from './dom.js'
import { href } from './router.js'

/** The four steps. Each drawing has parts that move once when it appears and again under the pointer (pages.css, .how-art). */
export const STEPS = [
  { title: 'Tahmin et', short: 'Deneyden önce ne olacağını söyle.', text: 'Can sana bir iddia söyler, çoğu zaman da yanlış bir iddia. Sen tahminini ve nedenini seçersin. Yanlış olabilir; önemli olan düşünmeye başlamak.',
    art: '<path class="draw" d="M32 8a17 17 0 0 0-10 30.8c2 1.6 3 3.6 3 6.2h14c0-2.6 1-4.6 3-6.2A17 17 0 0 0 32 8Z"/><path d="M26 51h12M28.5 56h7"/><path class="pop" d="M28 24.5a4.2 4.2 0 1 1 5.6 4c-1.2.5-1.6 1.4-1.6 2.5v1"/><path class="pop" d="M32 35.5v.1"/>',
    demo: { ask: 'Potasyumu suya atarsan ne olur?', options: ['Dibe batar', 'Mor alevle yanar', 'Hiçbir şey olmaz'], reply: ['Tahminin kaydedildi. Şimdi deneyip görme zamanı!', 'Tahminin kaydedildi. Peki alev neden mor? Deneyde bul.', 'Tahminin kaydedildi. Deney seni şaşırtabilir!'], id: 'alkali' } },
  { title: 'Deney yap', short: 'Aletleri kendi ellerinle kullan.', text: 'Önlüğünü giyer, malzemeyi seçer, döker, ölçer, bırakırsın. Takıldığında Can’a yazarak ya da sesle sorarsın. Tehlikeli bir karışımda deney durur.',
    art: '<path class="draw" d="M25 8h14M27.5 8v15L14.6 47.5A6 6 0 0 0 20 56.5h24a6 6 0 0 0 5.4-9L36.5 23V8"/><path class="fill" d="M20.5 40h23l5.5 10a4 4 0 0 1-3.6 6H18.6a4 4 0 0 1-3.6-6Z"/><circle class="bubble b1" cx="28" cy="46" r="2"/><circle class="bubble b2" cx="35" cy="49" r="1.6"/><circle class="bubble b3" cx="32" cy="43" r="1.3"/>',
    demo: { image: dangerShot, caption: 'Serbest laboratuvar: Can tehlikeli karışımı durdurur ve nedenini anlatır.', id: 'free' } },
  { title: 'Gözlemle', short: 'Ölç, yaz, karşılaştır.', text: 'Ölçümlerin tabletteki tabloya yazılır. Her gözlemden sonra “Neden?” sorusu gelir. Yanlış cevapta Can konuyu özetler ve yeniden denersin.',
    art: '<path class="draw" d="M10 54V10M10 54h46"/><path class="draw late" d="M15 46c8-1 10-8 16-14s9-13 21-16"/><circle class="pop p1" cx="20" cy="43.5" r="2.6"/><circle class="pop p2" cx="31" cy="32" r="2.6"/><circle class="pop p3" cx="44" cy="19" r="2.6"/>',
    demo: { table: [['Gezegen', 'Uzaklık', 'Sıcaklık'], ['Venüs', '0,72 AB', '459 °C'], ['Dünya', '1 AB', '15 °C'], ['Mars', '1,52 AB', '−58 °C']], caption: '“Gezegenini şekillendir” deneyindeki veri tablosundan.', id: 'world' } },
  { title: 'Kanıtla', short: 'Nedenini anlat, Can’ı ikna et.', text: 'Deneyi bitirmek yetmez. Nedenini kendi cümlenle anlatırsın; Can eksik kalan yeri bulur ve yeniden sorar. İkna olunca kanıt kartın deftere girer.',
    art: '<circle class="draw" cx="32" cy="25" r="17"/><path class="draw late" d="m22 39-4 17 14-7 14 7-4-17"/><path class="draw check" d="m24.5 25.5 5.5 5.5 10-11"/>',
    demo: { image: whyShot, caption: 'Keşif ancak nedeni kanıtlanınca sayılır.', id: 'free' } }
]
export const art = paths => `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths.replaceAll('class="draw', 'pathLength="1" class="draw')}</svg>`

/** Example conversation. can: what Can says · options: [answer, next]. An empty list ends the talk. */
export const TALK = {
  start: { mood: 'stubborn', can: 'Sence uzayda yer çekimi var mı?', options: [['Bence yok.', 'no'], ['Bence var.', 'yes'], ['Emin değilim.', 'unsure']] },
  no: { mood: 'thinking', can: 'Peki Ay’ı Dünya’nın çevresinde tutan şey ne olabilir?', options: [['Onu çeken bir kuvvet olmalı.', 'force'], ['Ay kendiliğinden döner.', 'itself']] },
  itself: { mood: 'thinking', can: 'Bir taşı ipe bağlayıp çevirdiğini düşün. İpi bırakırsan taş dönmeye devam eder mi?', options: [['Hayır, uçup gider.', 'force'], ['Evet, döner.', 'string']] },
  string: { mood: 'surprised', can: 'Denersen taşın dümdüz fırladığını görürsün. Onu daire üzerinde tutan ipin çekmesiydi. Ay’ın ipi ne öyleyse?', options: [['Dünya’nın yer çekimi.', 'proved'], ['Görünmez bir kuvvet.', 'force']] },
  force: { mood: 'thinking', can: 'Güzel, bir çekme var. Elmayı da yere çeken aynı şey olabilir mi?', options: [['Evet, yer çekimi.', 'proved'], ['Hayır, ikisi farklı.', 'different']] },
  different: { mood: 'stubborn', can: 'Newton da bunu sormuştu. Elmayı ağaçtan değil de Ay’ın yüksekliğinden bıraksan yere düşmez miydi?', options: [['Düşerdi. Demek çekim oraya da ulaşıyor.', 'proved']] },
  yes: { mood: 'stubborn', can: 'O zaman astronotlar neden havada süzülüyor? Yer çekimi olsa düşerlerdi!', options: [['Zaten düşüyorlar, istasyonla birlikte.', 'falling'], ['Çok uzakta oldukları için.', 'far']] },
  far: { mood: 'thinking', can: 'İstasyon yaklaşık 400 km yukarıda, Dünya’nın yarıçapı ise 6371 km. Bu gerçekten uzak mı?', options: [['Değil, çok yakın sayılır.', 'near'], ['Bence yine de uzak.', 'near']] },
  near: { mood: 'surprised', can: 'Orada yer çekimi hâlâ yerdekinin yaklaşık %89’u! Öyleyse neden süzülüyorlar?', options: [['İstasyonla birlikte düştükleri için.', 'falling']] },
  falling: { mood: 'thinking', can: 'Düşüyorlarsa neden yere çarpmıyorlar?', options: [['Yana doğru çok hızlı gidiyorlar.', 'proved'], ['Motorlar onları tutuyor.', 'engine']] },
  engine: { mood: 'stubborn', can: 'İstasyonun motorları çoğu zaman kapalı. Saniyede 7,7 km hızla yana giderken düşersen ne olur?', options: [['Dünya’nın çevresini dolanırım.', 'proved']] },
  unsure: { mood: 'happy', can: 'Güzel, bilim “emin değilim” ile başlar. Yukarı attığın top neden geri döner?', options: [['Dünya onu çektiği için.', 'reach'], ['Yorulduğu için.', 'tired']] },
  tired: { mood: 'surprised', can: 'Toplar yorulmaz! Havadayken ona dokunan kimse yok. Onu aşağı çeken ne olabilir?', options: [['Dünya’nın yer çekimi.', 'reach']] },
  reach: { mood: 'thinking', can: 'Peki bu çekim ne kadar yukarı uzanır? Ay’a kadar mı?', options: [['Evet, Ay’ı yörüngede tutan o.', 'proved'], ['Hayır, havada biter.', 'no']] },
  proved: { mood: 'convinced', can: 'İkna oldum! Uzayda yer çekimi var; uydular onun sayesinde yörüngede kalıyor. Şimdi bunu deneyle kanıtlayabilir misin?', options: [] }
}

const shot = (image, alt, caption, extra = '') => `<figure class="why-shot"${extra}><img src="${image}" alt="${alt}" loading="lazy"><figcaption>${caption}</figcaption></figure>`
const picker = (name, value) => `<select aria-label="${name}">${Object.entries(THINGS).map(([id, thing]) => `<option value="${id}"${id === value ? ' selected' : ''}>${thing.name}</option>`).join('')}</select>`
const WORDS = [['refraction', 'kırılma'], ['orbit', 'yörünge'], ['indicator', 'belirteç'], ['mitosis', 'mitoz bölünme'], ['frequency', 'frekans (sıklık)'], ['greenhouse effect', 'sera etkisi']]
const OFFLINE = [['Bütün deneyler', true], ['Can’ın hazır cevapları', true], ['Defterim ve rozetler', true], ['Canlı yapay zekâ sohbeti', false], ['Hesap ve eşitleme', false]]

/** What the platform really does today, each with something to try. */
export const WHY = [
  { icon: 'box', title: 'Gerçekçi 3B deneyler', text: 'Laboratuvarda yürür, şişeyi tutar, sıvıyı dökersin. Yörünge, kırılma ve sıcaklık gerçek formüllerle hesaplanır.',
    view: () => shot(orbitShot, 'Uydu deneyinden ekran görüntüsü', 'Uydu deneyi, uygulamadan ekran görüntüsü', ' data-tilt') },
  { icon: 'chat', title: 'Yapay zekâ destekli öğrenme', text: 'Can cevabı hemen söylemez, soru sorar. Yapay zekâ bağlı değilse ya da internet yoksa hazır Türkçe cevaplarla devam eder.',
    view: () => shot(chatShot, 'Can ile sohbet ekranı', '“Can’a sor” paneli, uygulamadan ekran görüntüsü', ' data-tilt') },
  { icon: 'language', title: 'Türkçe içerik', text: 'Deneyler, Can’ın konuşması ve bilim terimleri Türkçe. Dil, fen öğrenmenin önünde engel olmaz.',
    view: () => `<div class="why-words"><p>Terime dokun, Türkçesini gör</p>${WORDS.map(([en, tr]) => `<button type="button" aria-pressed="false" data-en="${en}" data-tr="${tr}" lang="en">${en}</button>`).join('')}</div>` },
  { icon: 'shield', title: 'Güvenli deney ortamı', text: 'Evde denenmemesi gerekeni burada denersin. Tehlikeli karışımda Can seni durdurur ve nedenini anlatır.',
    view: () => `<div class="why-mix"><p>İki madde seç, serbest laboratuvarın cevabını gör</p><div>${picker('Birinci madde', 'bleach')}<b>+</b>${picker('İkinci madde', 'lemon')}</div><div class="why-mix-out" role="status"></div></div>` },
  { icon: 'target', title: 'Kişiselleştirilmiş geri bildirim', text: 'Yanlış cevap bir son değildir. Can, seçtiğin yanlışın nedenini söyler, konuyu özetler ve yeniden sorar.',
    view: () => `<div class="why-ask"><p>Suyun üstüne yağ döktün. ${MIXES.layers.stem}</p>${[1, 0, 2].map(i => `<button type="button" data-i="${i}">${MIXES.layers.options[i]}</button>`).join('')}<div role="status"></div></div>` },
  { icon: 'notebook', title: 'Deney defteri', text: 'Ölçümlerin, kanıtladıkların, puanın ve evde gözlemin kendiliğinden deftere yazılır.',
    view: () => `<div class="why-book"><p><b>Uyduyu yörüngeye oturt</b><span>Örnek sayfa</span></p><table><thead><tr><th>Hız</th><th>Sonuç</th></tr></thead><tbody><tr><td>7,5 km/s</td><td>Düştü</td></tr><tr><td>7,7 km/s</td><td>Yörüngede</td></tr><tr><td>11 km/s</td><td>Kaçtı</td></tr></tbody></table><p class="why-note">Evde: ipe bağlı topu bıraktığımda dümdüz gitti.</p><a class="lb-link" href="${href('/defterim')}">Defterimi aç ${icon('right', 18)}</a></div>` },
  { icon: 'access', title: 'Erişilebilir eğitim', text: 'Deneyler klavyeyle oynanır, Can’ın her sözü altyazıyla görünür, hareketler tek düğmeyle durur.',
    view: () => `<div class="why-access"><button type="button" class="lb-switch" role="switch" data-motion aria-checked="${motionOff()}"><i></i>Animasyonları durdur</button><p>Bu düğme gerçek: bütün siteyi ve deneylerdeki sarsıntıyı etkiler.</p><ul><li><kbd>Enter</kbd> seç</li><li><kbd>←</kbd> <kbd>→</kbd> nesneler arasında geç</li><li><kbd>1</kbd>–<kbd>5</kbd> cevap ver</li><li><kbd>Esc</kbd> duraklat</li><li><kbd>H</kbd> deneylere dön</li></ul></div>` },
  { icon: 'offline', title: 'Çevrimdışı kullanım', text: 'Bütün laboratuvar tek bir dosyadır. İnterneti olmayan okulda USB bellekten açılır.',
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
