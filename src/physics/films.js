// The "görev çağrısı" films that open the physics and music labs (src/chem/film.js plays them).
// Same story as `story` in src/hub/experiments.js. Three shots, one or two short sentences each, about 15–20 seconds.
// The caller is never shown, only named. Pictures are on this computer: the catalog covers and shots of our own labs.
import circuitCover from '../assets/choose-circuit.webp'
import springCover from '../assets/choose-spring.webp'
import faradayCover from '../assets/choose-faraday.webp'
import pianoCover from '../assets/choose-piano.webp'
import guitarCover from '../assets/choose-guitar.webp'
import lamp from './film/circuit-lamp.webp'
import swing from './film/spring-swing.webp'
import strike from './film/faraday-strike.webp'
import keys from './film/piano-keys.webp'
import strings from './film/guitar-strings.webp'

export const CALLS = {
  circuit: { from: 'Okul tiyatrosu · Işık ekibi', shots: [
    { image: lamp, focus: '50% 30%', text: 'Labora, bizi duyuyor musunuz? Okul tiyatrosunun sahne ışığı çok sönük yanıyor.' },
    { image: circuitCover, focus: '45% 55%', text: 'Herkes akımın ampulde bittiğini söylüyor. Biz emin değiliz.' },
    { image: lamp, focus: '75% 70%', text: 'Devreyi kur, akımı ampulden önce ve sonra ölç. Doğrusunu bize sen söyle.' }
  ] },
  spring: { from: 'Oyun parkı · Tasarım ekibi', shots: [
    { image: springCover, focus: '30% 50%', text: 'Merhaba Labora! Parkımıza yaylı bir salıncak yapıyoruz.' },
    { image: swing, focus: '38% 42%', text: 'Ağır bir çocukla hafif bir çocuk aynı hızda mı sallanır? Kimse emin değil.' },
    { image: springCover, focus: '45% 85%', text: 'Kütleleri yaya as, salınımları ölç. Cevabı sen bulacaksın.' }
  ] },
  faraday: { from: 'Yolda kalan bir aile', shots: [
    { image: faradayCover, focus: '40% 40%', text: 'Merhaba Labora! Fırtına yüzünden yolda kaldık, arabanın içinde bekliyoruz.' },
    { image: strike, focus: '35% 45%', text: 'Biri, lastiklerin bizi koruduğunu söylüyor. Arabada kalmak güvenli mi?' },
    { image: faradayCover, focus: '70% 80%', text: 'Kafese yapay yıldırım düşür, içerideki sensöre bak ve bize sen söyle.' }
  ] },
  piano: { from: 'Okul korosu · Müzik öğretmeni', shots: [
    { image: pianoCover, focus: '50% 55%', text: 'Merhaba Labora! Okul korosu yarın konser verecek.' },
    { image: keys, focus: '50% 50%', text: 'Şarkıya La notasıyla başlayıp bir oktav yukarı çıkacağız.' },
    { image: pianoCover, focus: '40% 70%', text: 'Piyanodaki notaların frekansını ölç, koroyu sen hazırla.' }
  ] },
  guitar: { from: 'Okul konseri · Müzik öğretmeni', shots: [
    { image: guitarCover, focus: '55% 65%', text: 'Merhaba Labora! Okul konseri yarın, ama salondaki gitarın teli akortsuz.' },
    { image: strings, focus: '60% 40%', text: 'Telin sesini neyin belirlediğini kimse bilmiyor.' },
    { image: guitarCover, focus: '35% 50%', text: 'Teli çal, sesini ölç ve Mi notasına sen akort et.' }
  ] }
}
