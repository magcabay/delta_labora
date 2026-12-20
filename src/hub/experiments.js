import { EXPERIMENTS } from '../core/contracts.js'
import orbit from '../assets/choose-orbit.webp'
import alkali from '../assets/choose-alkali.webp'
import division from '../assets/choose-division.webp'
import biodiversity from '../assets/choose-biodiversity.webp'
import photosynthesis from '../assets/choose-photosynthesis.webp'
import free from '../assets/choose-free.webp'
import world from '../assets/choose-world.webp'
import refraction from '../assets/choose-refraction.webp'
import circuit from '../assets/choose-circuit.webp'
import spring from '../assets/choose-spring.webp'
import faraday from '../assets/choose-faraday.webp'
import piano from '../assets/choose-piano.webp'
import guitar from '../assets/choose-guitar.webp'
import stepLearn from '../assets/step-learn.webp'
import stepPrepare from '../assets/step-prepare.webp'
import stepDo from '../assets/step-do.webp'
import stepProve from '../assets/step-prove.webp'

/** Subjects the student can choose. One without an experiment says that it is coming. */
/** soon: true keeps an experiment in the catalog with "Yakında", but it does not open. Delete the flag to open it again. */
export const SUBJECTS = ['Tümü', 'Kimya', 'Fizik', 'Uzay', 'Biyoloji', 'Serbest']

/** How every experiment runs. */
export const STEPS = [
  { title: 'Tanı', text: 'Can deneyi ekranda anlatır. Sen sonucu tahmin edersin.', image: stepLearn },
  { title: 'Hazırlan', text: 'Önlüğünü giy, ellerini yıka, gözlüğünü ve eldivenini tak.', image: stepPrepare },
  { title: 'Dene', text: 'Deneyi kendi ellerinle yap. Takılınca Can’a yazarak ya da sesle sor.', image: stepDo },
  { title: 'Kanıtla', text: 'Nedenini kendi cümlenle anlat. Can anladığına inanana kadar sorar.', image: stepProve }
]

/** The catalog. story: the mission in one sentence, as in Labster. claim: the mistake Can defends. Only finished experiments belong here. */
const ALL = [
  { id: EXPERIMENTS.alkali, to: 'chem-lab', subject: 'Kimya', minutes: 8, tease: 'Potasyum mor alevle yanar', story: 'Bir okul deposunda üç kavanozun etiketi düşmüş. İçlerinde lityum, sodyum ve potasyum var. Hangisinin hangisi olduğunu suya atarak bulacaksın.', title: 'Suya atılan metaller', text: 'Üç metali suya bırak, mor alevi izle ve atomun içinde nedenini bul.', claim: 'Bütün metaller suda aynı davranır!', image: alkali,
    about: 'Potasyum suda mor alevle yanar ve sıçrar. Bu yüzden okulda denemek güvenli değildir. Burada üç metali sırayla suya bırakır, farkı görür ve nedenini atomun içinde ararsın.',
    goals: ['Suyun neden pembe olduğunu açıklarsın', 'Çıkan gazın ne olduğunu bulursun', 'Aynı ailenin neden farklı davrandığını kanıtlarsın', 'Evde güvenli bir belirteç denersin'], level: 'Lise 9–12' },
  { id: EXPERIMENTS.orbit, to: 'orbit-lab', subject: 'Uzay', minutes: 5, tease: 'Uydu saniyede 7,7 km', story: 'Bir uzay ajansı 400 km yükseğe yeni bir haberleşme uydusu yerleştirecek. Uydunun düşmeden dönmesi için gereken hızı sen bulacaksın.', title: 'Uyduyu yörüngeye oturt', text: 'Hızı ayarla, uyduyu Dünya’nın çevresinde tut ve yerçekimini kapat.', claim: 'Uzayda yerçekimi yok!', image: orbit,
    about: 'Uyduyu çok yavaş fırlatırsan düşer, çok hızlı fırlatırsan kaçar. Doğru hızı kendin bulur, sonra yerçekimini kapatıp ne olduğuna bakarsın.',
    goals: ['Uydunun neden düşmediğini açıklarsın', 'Yörünge için gereken hızı bulursun', 'Yerçekimi olmasa ne olacağını görürsün'], level: 'Ortaokul ve lise' },
  { id: EXPERIMENTS.world, to: 'world-lab', subject: 'Uzay', minutes: 8, tease: 'Venüs 459 °C', story: 'Bir uzay ajansı insanların yaşayabileceği bir gezegen tasarlamanı istiyor. Okyanusları ne donmalı ne kaynamalı.', title: 'Gezegenini şekillendir', text: 'Yıldıza uzaklığı, sera etkisini ve suyu ayarla. Gezegen buz, okyanus ya da çöl olsun.', claim: 'Yıldıza en yakın gezegen en sıcaktır!', image: world,
    about: 'Merkür yıldıza en yakın gezegendir, ama en sıcağı Venüs’tür. Burada kendi gezegenini şekillendirir, suyu sıvı tutmaya çalışır ve gerçek gezegenleri karşılaştırarak nedenini bulursun.',
    goals: ['Uzaklığın sıcaklığı nasıl değiştirdiğini açıklarsın', 'Suyun sıvı kaldığı aralığı bulursun', 'Venüs’ün neden Merkür’den sıcak olduğunu kanıtlarsın', 'Evde bardakla sera etkisini denersin'], level: 'Ortaokul ve lise' },
  { id: EXPERIMENTS.refraction, to: 'optics-lab', subject: 'Fizik', minutes: 7, tease: 'Işık suda 1,33 kat yavaş', story: 'Bir havuz kurtarma ekibi, dipteki anahtarı lazerle işaretlemek istiyor ama lazer hep ıskalıyor. Işığın suya girince ne yaptığını bulup nişanı sen ayarlayacaksın.', title: 'Işığın kırılması', text: 'Lazeri suya tut, açıları ölç, ışığı suyun içine hapset ve dipteki parayı vur.', claim: 'Işık her zaman dümdüz gider!', image: refraction,
    about: 'Suya giren kalem neden kırık görünür? Burada bir lazeri su tankına tutar, açıölçerle kırılma açısını ölçer, Snell yasasını kendin bulursun. Sonra ışığı suyun içine hapseder, son olarak dipteki parayı vurursun.',
    goals: ['Işığın neden kırıldığını açıklarsın', 'Kırılma indisini kendi ölçümünden bulursun', 'Tam yansımanın ne zaman olduğunu görürsün', 'Evde kaybolan parayı geri getirirsin'], level: 'Ortaokul ve lise' },
  { id: EXPERIMENTS.circuit, to: 'physics-lab', subject: 'Fizik', minutes: 7, tease: 'Akım harcanmaz', story: 'Okul tiyatrosunun sahne ışığı sönük yanıyor. Herkes akımın ampulde bittiğini söylüyor. Devreyi kurup akımı iki yerden ölçecek, doğrusunu sen bulacaksın.', title: 'Elektrik devresi', text: 'Devreyi kendi ellerinle kur, akımı ampulden önce ve sonra ölç, pili değiştir.', claim: 'Akım ampulde harcanır!', image: circuit,
    about: 'Ampul yanınca akım azalır mı? Pili, anahtarı, ampulü ve iki ampermetreyi yerine takar, akımı iki noktada ölçersin. Sonra pili değiştirir ve kısa devrenin neden tehlikeli olduğunu görürsün.',
    goals: ['Akımın devrede harcanmadığını kanıtlarsın', 'Gerilim artınca akımın neden arttığını açıklarsın', 'Kısa devrenin tehlikesini görürsün', 'Evde kalem pille folyo devresi kurarsın'], level: 'Ortaokul ve lise' },
  { id: 'spring', to: 'physics-lab', subject: 'Fizik', minutes: 8, tease: '4 kat kütle, 2 kat süre', story: 'Bir oyun parkı yaylı salıncak yapıyor. Ağır çocukla hafif çocuk aynı hızda mı sallanır? Kütleleri yaya asıp süreyi sen ölçeceksin.', title: 'Yay ve kütle', text: 'Kütleleri yaya as, 10 salınımı kronometreyle ölç, sonra aynı deneyi Ay’da yap.', claim: 'Ağır kütle daha hızlı sallanır!', image: spring,
    about: 'Yaya 100, 200 ve 400 gramlık kütleler asar, uzamayı ve salınım süresini ölçersin. Sonra daha çok çeker ve yerçekimi az olan Ay’da denersin: süreyi ne değiştirir, ne değiştirmez?',
    goals: ['Yayın uzamasını ağırlıkla ilişkilendirirsin', 'Salınım süresini kendi ölçümünden bulursun', 'Ay’da sürenin neden değişmediğini açıklarsın', 'Evde lastik salıncak yaparsın'], level: 'Lise 9–12' },
  { id: 'faraday', to: 'physics-lab', subject: 'Fizik', minutes: 7, tease: '1 milyon volt, içeride sıfır', story: 'Fırtınada yolda kalan bir aile soruyor: arabada kalsak güvende miyiz? Kafesin içine sensör koyup cevabı sen vereceksin.', title: 'Yıldırım kafesi', text: 'Plastik kabine ve metal kafese yıldırım düşür, içerideki sensöre bak.', claim: 'Arabada seni lastikler korur!', image: faraday,
    about: 'Bir milyon voltluk yıldırımı önce plastik kabine, sonra lastikli ve lastiksiz metal kafese düşürürsün. İçerideki sensör, gerçekte neyin koruduğunu gösterir.',
    goals: ['Metal kafesin neden koruduğunu açıklarsın', 'Lastiklerin etkisini tek değişkenle sınarsın', 'Fırtınada ne yapacağını bilirsin', 'Evde folyodan bir kafes yaparsın'], level: 'Ortaokul ve lise' },
  { id: EXPERIMENTS.division, to: 'bio-lab', subject: 'Biyoloji', minutes: 8, tease: 'Metafaz yalnız 80 dakika', story: 'Bir ilaç laboratuvarı soğan kökünü paklitaksele batırdı ve kök uzamayı bıraktı. Nedenini mikroskopla sen bulacaksın.', title: 'Hücre bölünmesini yakala', text: 'Soğan kökünü mikroskoba koy, evreleri bul ve ilacın neyi durdurduğunu gör.', claim: 'En çok gördüğüm evre, en hızlı evredir!', image: division,
    about: 'Mikroskoptaki görüntü tek bir anı gösterir. Evreleri kromozomlardan tanır, 72 hücreyi sayar, sonra bir hücrenin 24 saatini izlersin. İlaçlı kökle karşılaştırınca hücrelerin nerede takıldığını bulursun.',
    goals: ['Bölünme evrelerini kromozomlardan tanırsın', 'Bir evrede neden çok hücre göründüğünü açıklarsın', 'İlacın bölünmeyi nasıl durdurduğunu kanıtlarsın', 'Mitoz ile mayozu karşılaştırırsın'], level: 'Lise 9–12' },
  { id: EXPERIMENTS.biodiversity, to: 'field-lab', subject: 'Biyoloji', minutes: 8, tease: '20 canlı, ama eşit değil', story: 'Uzak gezegen Astakos IV’te bir üs kurulacak. Canlı çeşitliliği en yüksek bölgeye dokunulmayacak. O bölgeyi sen bulacaksın.', title: 'Gizli canlıları say', text: 'Üç bölgeye fotokapan kur, gece çıkan canlıları tanı ve çeşitliliği karşılaştır.', claim: 'Hayvanı çok olan yer daha çeşitlidir!', image: biodiversity,
    about: 'Üç bölgede de 20 canlı var, ama çeşitlilikleri aynı değil. Canlıları tanı anahtarıyla bulur, türleri sayar ve çeşitlilik indeksini karşılaştırırsın. Sonra hiç görünmeyen bir canlının gerçekten yok olup olmadığını sorgularsın.',
    goals: ['Tanı anahtarıyla bir canlının adını bulursun', 'Tür zenginliği ile dengeyi ayırırsın', 'Görmemenin yokluk kanıtı olmadığını açıklarsın', 'Evinin çevresinde kendi sayımını yaparsın'], level: 'Ortaokul ve lise' },
  { id: EXPERIMENTS.photosynthesis, to: 'plant-lab', subject: 'Biyoloji', minutes: 8, tease: '16 kat ışık, 4 kat kabarcık', story: 'Bir akvaryumcu, bitkiler daha çok oksijen üretsin diye en güçlü lambayı alacak. Parasını harcamadan önce ışığın sınırını sen bulacaksın.', title: 'Işığın sınırını bul', text: 'Lambayı su bitkisine yaklaştır, oksijen kabarcıklarını say ve artışın neden durduğunu bul.', claim: 'Işığı yaklaştırdıkça bitki hep hızlanır, sınırı yok!', image: photosynthesis,
    about: 'Lambayı adım adım yaklaştırır, dakikadaki kabarcığı sayar ve grafiğini çizersin. Artış durunca suya karbonat ekler, sınırı neyin koyduğunu bulursun. Sonra lambayı söndürüp bitkinin karanlıkta ne yaptığını sorgularsın.',
    goals: ['Kabarcıktaki gazın oksijen olduğunu açıklarsın', 'Ölçümünü grafikle yorumlarsın', 'Fotosentezi sınırlayan etkeni bulursun', 'Fotosentez ile solunumu ayırırsın'], level: 'Ortaokul ve lise' },
  { id: EXPERIMENTS.piano, to: 'piano-lab', soon: true, subject: 'Müzik', minutes: 7, tease: 'La5 tam 880 Hz', story: 'Okul korosu yarın La notasıyla başlayıp bir oktav yukarı çıkacak. Piyanodaki notaların frekansını ölçüp koroyu sen hazırlayacaksın.', title: 'Piyano: oktavın sırrı', text: 'Gerçek piyano sesiyle çal, notaların frekansını ölç, oktavı ve yarım sesi bul.', claim: 'Her tuşta aynı sayıda hertz eklenir!', image: piano,
    about: 'Müzik salonundaki piyanoyu gerçek piyano sesiyle çalarsın. Sonra frekans ölçerle Do4, Do5, La4 ve La5’i ölçer, bir oktavın neden iki kat olduğunu ve yarım seslerin aynı oranla ilerlediğini kendin bulursun.',
    goals: ['Bir oktavın frekansı iki katına çıkardığını kanıtlarsın', 'Oktav arayla notaların neden aynı duyulduğunu açıklarsın', 'Yarım sesin oranını ölçersin', 'Evde bardak ksilofonu yaparsın'], level: 'Ortaokul ve lise' },
  { id: EXPERIMENTS.guitar, to: 'guitar-lab', soon: true, subject: 'Müzik', minutes: 8, tease: 'Mi teli 330 Hz', story: 'Okul konseri yarın, ama müzik salonundaki gitarın teli akortsuz. Telin sesini neyin belirlediğini bulup teli sen akort edeceksin.', title: 'Gitar: telin sesi', text: 'Gerçek gitar sesiyle çal, tele hafif ve sert vur, perdeye bas ve teli 330 Hz’e akort et.', claim: 'Tele sert vurursan ses incelir!', image: guitar,
    about: 'Müzik salonundaki gitarı gerçek gitar sesiyle çalarsın. Sonra teline hafif ve sert vurur, perdeye basar, burguyu çevirir ve frekans ölçerle sesin inceliğini neyin belirlediğini kendin bulursun.',
    goals: ['Ses şiddeti ile frekansın farkını açıklarsın', 'Tel kısalınca neden oktav yükseldiğini bulursun', 'Bir teli kendi ölçümünle akort edersin', 'Evde lastik bant gitarı yaparsın'], level: 'Ortaokul ve lise' },
  { id: 'free', to: 'free-lab', subject: 'Serbest', minutes: 10, tease: 'On keşif seni bekliyor', story: 'Evde temizlik günü. Hangi maddeleri karıştırmak güvenli, hangileri asla? Mutfağın kimyagerisin.', title: 'Serbest laboratuvar', text: 'Sekiz maddeyi istediğin gibi karıştır. Tehlikeliyse Can durdurur.', claim: 'Her şeyi karıştırabilirsin, bir şey olmaz!', image: free,
    about: 'Mutfaktaki sekiz maddeden ikisini seç, ne olacağını tahmin et ve karıştır. Bir sonuç, ancak nedenini açıklarsan keşif defterine girer.',
    goals: ['On keşfi nedeniyle birlikte kanıtlarsın', 'Fiziksel ve kimyasal değişimi ayırırsın', 'Hangi maddelerin asla karıştırılmadığını öğrenirsin'], level: 'Ortaokul ve lise' }
]
/** The music experiments (piano, guitar) wait outside the catalog until they are ready; their scenes stay in the code. */
export const CHOICES = ALL.filter(choice => choice.subject !== 'Müzik')
