// About, privacy, terms and the page for a wrong address.
import { EXPERIMENTS } from './catalog-data.js'
import { icon, logo } from './dom.js'
import { href } from './router.js'

const out = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`
const REPO = 'https://github.com/magcabay/sanal-laboratuvar'
const CREDITS = [
  [out('https://github.com/mrdoob/three.js', 'Three.js'), '3B motor', 'MIT'],
  [out('https://polyhaven.com/', 'Poly Haven'), 'Kimya cam malzemeleri, bek ve mikroskop modelleri', 'CC0'],
  [out('https://github.com/immersive-web/webxr-input-profiles', 'WebXR Input Profiles'), 'El modeli, © 2019 Amazon', 'MIT'],
  [out('https://github.com/dgreenheck/threejs-procedural-planets', 'threejs-procedural-planets'), 'Gezegen yüzeyi ve bulutlar, © 2023 Daniel Greenheck', 'MIT'],
  [out('https://github.com/ricktu288/ray-optics', 'Ray Optics Simulation'), 'Kırılma ve yansıma hesabı', 'Apache 2.0'],
  ['NASA Blue Marble', 'Dünya haritası', 'Kamu malı'],
  [out('https://lucide.dev/', 'Lucide'), 'Simgeler', 'ISC'],
  [`${out('https://rsms.me/inter/', 'Inter')} ve ${out('https://github.com/sharanda/manrope', 'Manrope')}`, 'Yazı tipleri', 'SIL OFL']
]

export const about = () => ({
  html: `<div class="lb-wrap page prose wide">
    <div class="page-head"><h1>Okulunda laboratuvar yoksa, laboratuvar sana gelir.</h1><p>Labora, ortaokul ve lise öğrencileri için Türkçe, 3B bir sanal fen laboratuvarıdır.</p></div>
    <section class="about-two"><div><h2>Neden yaptık?</h2><p>Birçok okulda fen deneyi ya hiç yapılamıyor ya da yalnız izleniyor. Labora’da öğrenci deneyi kendisi kurar, ölçer ve en önemlisi nedenini kendi cümlesiyle anlatır.</p><p>Can, cevabı bilen bir öğretmen değil, inatçı bir arkadaştır. Çoğu zaman yanlış bir iddiayla gelir; onu ancak kanıtla ikna edersin.</p></div>
      <div><h2>Neleri gerçek?</h2><ul class="ticks"><li>${icon('check', 18)}Yörünge, ışık kırılması, sarkaç, devre ve gezegen sıcaklığı bilinen formüllerle hesaplanır.</li><li>${icon('check', 18)}${EXPERIMENTS.length} deney, klavye ya da fareyle baştan sona oynanır.</li><li>${icon('check', 18)}Tek dosyadan, internetsiz açılır.</li><li>${icon('check', 18)}Canlı yapay zekâ sohbeti yalnız sunucuya anahtar eklenince çalışır; yoksa Can hazır cevaplarla konuşur.</li></ul></div></section>
    <section><h2>Proje</h2><p>Labora, BİLTAG Hackathon 2026 için öğrenci bir ekip tarafından geliştirildi.</p>
      <p class="aegis">${logo}<span><strong>AEGIS by Mnilax</strong> Bu proje ${out('https://github.com/Mnilax/aegis', 'AEGIS')} projesinden uyarlanmıştır; yazarı (${out('https://x.com/mnilax', 'Mnilax')}) tarafından onaylandığı anlamına gelmez.</span></p></section>
    <section><h2>Emeği geçenler</h2><div class="scroll"><table><thead><tr><th>Kaynak</th><th>Ne için</th><th>Lisans</th></tr></thead><tbody>${CREDITS.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p>Sahne manzaraları ve bazı görseller ekip tarafından yapay zekâ ile üretildi. Tam metinler depodaki CREDITS.md ve LICENSE dosyalarındadır.</p></section>
    <section id="iletisim"><h2>İletişim</h2><p>Soru, hata ve öneriler için GitHub deposunda bir kayıt açabilirsin. Depo şu an ekip üyelerine açıktır.</p><a class="lb-btn ghost" href="${REPO}/issues" target="_blank" rel="noopener">${icon('chat')}GitHub’da yaz</a></section>
  </div>`
})

export const privacy = () => ({
  html: `<div class="lb-wrap page prose">
    <div class="page-head"><h1>Gizlilik politikası</h1><p>Kısa ve açık: neyi, nerede, neden saklıyoruz.</p></div>
    <h2>Misafir olarak</h2><p>Adın, ölçümlerin, cevapların, notların ve ayarların yalnız bu tarayıcıda saklanır. Hiçbir yere gönderilmez. “Profil ve ayarlar” sayfasından ya da tarayıcı verilerini temizleyerek silersin.</p>
    <h2>Hesap açarsan</h2><p>Adın, e-postan, rolün, yazdıysan sınıfın ve deney ilerlemen, Labora’yı çalıştıran sunucuda saklanır. Okulunda kuruluysa bu, okulun bilgisayarıdır. Şifrenin kendisi saklanmaz; yalnız geri çevrilemeyen bir özeti (scrypt) tutulur.</p>
    <h2>Öğretmenin ve velin</h2><p>Yalnız kodlarını kendi profiline yazarsan çalışmanı görürler: tamamladığın ve yarım kalan deneyler, takıldığın soru, puan, süre, seviye ve test sonuçların, evde gözlemin ve deney önerilerin. Bağlantıyı istediğin an kaldırırsın.</p>
    <h2>Can ile sohbet</h2><p>Sunucuda yapay zekâ açıksa Can’a yazdıkların ve o andaki deney bilgisi, cevap üretmek için Anthropic’in Claude hizmetine gönderilir. Can’a kişisel bilgi yazma. Yapay zekâ kapalıysa cevaplar bu sayfanın içinden gelir.</p>
    <h2>Mikrofon</h2><p>Sesle sorduğunda konuşmayı tarayıcının kendi ses tanıma özelliği yazıya çevirir. Chrome ve Edge bunun için sesi kendi sunucularına gönderebilir. Labora ses kaydı tutmaz.</p>
    <h2>Çerez ve izleme</h2><p>Tek çerez, giriş yaptığında oturumunu açık tutan çerezdir. Reklam, analiz ve izleme aracı yoktur.</p>
    <h2>Silme</h2><p>“Profil ve ayarlar” sayfasındaki “Hesabımı sil” düğmesi hesabını ve sunucudaki bütün çalışmanı hemen siler.</p>
  </div>`
})

export const terms = () => ({
  html: `<div class="lb-wrap page prose">
    <div class="page-head"><h1>Kullanım koşulları</h1><p>Labora, yarışma için geliştirilmiş ücretsiz bir eğitim projesidir.</p></div>
    <h2>Güvenlik</h2><p>Buradaki deneyler sanaldır. Potasyum, çamaşır suyu ve tuz ruhu gibi maddelerle yapılan deneyleri evde asla deneme. Evde yalnız deneyin sonunda “evde güvenle yap” diye verilen görevi, bir yetişkinin bilgisiyle yap.</p>
    <h2>Can ve yapay zekâ</h2><p>Can bilerek yanlış iddialar söyler; amaç senin kanıtlamandır. Yapay zekâ cevapları hatalı olabilir. Önemli bir bilgi için öğretmenine ve ders kitabına başvur.</p>
    <h2>Hesabın</h2><p>Şifreni kimseyle paylaşma. 13 yaşından küçüksen hesabı velinle birlikte aç. Başkasının adıyla hesap açma.</p>
    <h2>Doğruluk</h2><p>Simülasyonlar öğretmek için sadeleştirilmiştir; mühendislik ya da sağlık kararı için kullanılamaz. Hizmet olduğu gibi sunulur, kesintisiz çalışacağı sözü verilmez.</p>
    <h2>Lisans</h2><p>Kod ve görsellerin lisansları ${'<a href="' + href('/hakkinda') + '">Hakkında</a>'} sayfasında ve projenin LICENSE dosyasındadır.</p>
  </div>`
})

export const missing = () => ({
  html: `<div class="lb-wrap page lost"><b aria-hidden="true">404</b><h1>Bu sayfa laboratuvarda yok</h1><p>Adres değişmiş ya da yanlış yazılmış olabilir.</p><div class="lb-row"><a class="lb-btn" href="${href('/')}">Ana sayfa</a><a class="lb-btn ghost" href="${href('/deneyler')}">Deneyler</a></div></div>`
})
