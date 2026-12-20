// "Önce güvenlik": like a real lab, each experiment opens with three rules of its own. The card stands over the
// tablet until the student agrees; it comes once per experiment on this computer. Tests in a driven browser skip
// it unless localStorage 'labora-safety-test' asks for it.
const SEEN = 'labora-safety'
const GENERAL = 'Laboratuvarda yiyecek ve içecek yok, önlüğün giyili, çıkış kapısının yerini biliyorsun.'

/** Three rules for each notebook page. */
export const SAFETY = {
  'orbit-lab': ['Hologram masasındaki aletleri yerinden oynatma; fırlatma konsolunda geri sayımı bekle.', 'Evde dene kısmında topu açık alanda çevir; kimseye ve cama doğru bırakma.', GENERAL],
  'world-lab': ['Gezegen modelini masanın ortasında tut; kenara itme.', 'Ekrana uzun süre bakınca 20 dakikada bir uzağa bak.', GENERAL],
  'chem-lab': ['Gözlüğünü ve eldivenini tak. Alkali metale asla elle dokunma, maşayla tut.', 'Suya yalnız küçük bir parça at; tepki hızlı olur, yüzünü kaba yaklaştırma.', 'Artan metali yağın içinde sakla, su ile temas ettirme.'],
  circuit: ['Yalnız küçük pillerle çalış; kabloyu asla prize sokma.', 'Devreyi kurarken anahtar açık olsun; bitince pili çıkar.', 'Yanan ampul ısınır, dokunma.'],
  spring: ['Kütleyi yaya yavaşça as, birden bırakma.', 'Yayı cetvelin gösterdiğinden fazla çekme; geri sıçrar.', 'Ayaklarını masanın altından çek: düşen kütle ağırdır.'],
  faraday: ['Yüksek gerilim üretecine yalnız öğretmen dokunur.', 'Deney çalışırken kabine ve kola eğilme, sensörü uzaktan oku.', 'Gerçek fırtınada açık alanda durma; arabanın içi kafes gibi korur.'],
  'optics-lab': ['Lazeri asla kendi gözüne ya da bir arkadaşının gözüne tutma.', 'Su tankını masanın ortasında tut; dökülen suyu hemen sil.', 'Yansıyan ışığa dikkat: parlak yüzeyleri ışığın yolundan çek.'],
  'bio-lab': ['Lamı ve lameli kenarlarından tut; cam kırılabilir.', 'Boyayı eldivenle kullan, gözüne ve ağzına değdirme.', 'Mikroskobu iki elinle taşı, ışığı fazla açma.'],
  'field-lab': ['Canlılara dokunma, onları yerinde gözlemle.', 'Fotokapanı ağaca zarar vermeden bağla; doğadan bir şey koparma.', 'Arazide grubundan ayrılma, suyunu yanında taşı.'],
  'plant-lab': ['Lambayı suya değdirme: su ve elektrik birlikte tehlikelidir.', 'Parlak lambaya yakından bakma, gözünü yorar.', 'Deney suyunu içme, bitkiye dokunduktan sonra ellerini yıka.'],
  'piano-lab': ['Kulaklığın sesini kısık tut; kulağın uzun süre yüksek seste yorulur.', 'Tuşlara sert vurma, çalgıyı masada sabit tut.', 'Uzun çalışmada ara ver; bileklerini ve parmaklarını dinlendir.'],
  'guitar-lab': ['Teli akort ederken yüzünü burgulara yaklaştırma; tel kopabilir.', 'Teli fazla germe, perdeyi bastırırken parmağını kaydırma.', 'Kulaklığın sesini kısık tut.'],
  'free-lab': ['Evdeki temizlik ürünlerini asla birbirine karıştırma.', 'Her şişenin etiketini oku; kokusunu doğrudan çekme.', 'Odayı havalandır, ellerini yıka.']
}

const seen = () => { try { return JSON.parse(localStorage.getItem(SEEN)) ?? [] } catch { return [] } }
const tested = () => { try { return localStorage.getItem('labora-safety-test') === 'on' } catch { return false } }

/** Shows the card over the tablet when this experiment has rules and they were not agreed to on this computer. */
export function safetyCard(pad, id) {
  const rules = SAFETY[id]
  if (!rules || seen().includes(id) || (navigator.webdriver && !tested())) return
  pad.sheet(`<div class="pd-safety"><h2>Önce güvenlik</h2><p>Gerçek bir laboratuvarda olsaydın bu üç kurala uyardın:</p><ol>${rules.map(rule => `<li>${rule}</li>`).join('')}</ol></div>`, [['Anladım, başlayalım', () => {
    try { localStorage.setItem(SEEN, JSON.stringify([...seen(), id])) } catch { /* Private mode: the card comes again next time. */ }
    pad.closeSheet()
  }]])
}
