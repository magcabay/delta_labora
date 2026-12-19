# 3B modelleri nasıl üretiyoruz?

Yol: **Gemini ile resim → Meshy veya Tripo ile 3B model → gerekirse Mixamo ile yürüme → GLB dosyası → projeye ekleme.**

| Adım | Nerede | Ne yapılır |
|---|---|---|
| 1. Resim | gemini.google.com | Aşağıdaki prompt ile tek nesnenin resmi üretilir |
| 2. Model | meshy.ai veya tripo3d.ai → "Image to 3D" | Resim yüklenir, dokulu model üretilir |
| 3. Hareket (yalnız insan karakter) | Meshy "Animate" veya mixamo.com | İskelet eklenir; Idle, Walk ve Run seçilir |
| 4. İndirme | Aynı site | **GLB** seçilir. Mixamo yalnız FBX verir; GLB için Blender'da açıp dışa aktarın |
| 5. Ekleme | `src/assets/models/` | Dosya buraya konur ve aşağıdaki komut verilir |

**Sınırlar:** model başına en fazla 5 MB ve yaklaşık 20.000 yüzey. İndirmeden önce sitenin ücretsiz plan lisansını okuyun; isim belirtmek gerekiyorsa CREDITS.md'ye ekleyin.

## Resim prompt'ları

Her prompt'un sonuna şunu ekleyin:

> Single object, full view, centered, plain light gray background, soft even studio lighting, no text, no logo, no shadow on background, clean shapes, high quality 3D render, suitable for image-to-3D conversion.

Öğrenci ve Can **aynı stilde** olmalı: ikisini aynı Gemini sohbetinde, önce öğrenciyi üretin. Can için "aynı stil ve ışık" deyin.

**Öğrenci (Miraç)** → `student.glb`

> Stylized 3D animated film character, fictional 15-year-old Turkish high school student, warm friendly smile, large expressive brown eyes, slightly large head, about 5.5 heads tall, thick sculpted dark brown wavy hair in solid chunky shapes, smooth soft skin, navy blue sweater over a white collared shirt, dark gray trousers, white sneakers. Full body from head to shoes, A-pose, arms 45 degrees away from the body, hands open with separated fingers, legs slightly apart, looking at the camera, premium animated feature film quality, clean readable silhouette.

Önlük, gözlük ve eldiven **olmasın**; onları öğrenci laboratuvarda takıyor.

**Hoca Can (Miraç)** → `can.glb`

> Stylized 3D animated film character, cute floating robot teacher, glossy pearl white rounded body with soft navy blue accents, large rounded head with an empty glossy black glass face screen, small antenna with a cyan ball, round ear pads with cyan rings, small navy bow tie, two jointed arms with three fingers slightly away from the body, no legs, egg-shaped lower body. Front view, symmetrical, premium animated feature film quality.

Yüz ekranı **boş** olsun; gözleri kod çiziyor, duygular böyle değişiyor.

**Öğrencinin elleri (Miraç)** → `hands.glb`

> Stylized 3D pair of forearms and hands of a teenager wearing blue nitrile laboratory gloves and white lab coat sleeves, palms facing down, fingers slightly spread and relaxed, seen from above, both hands fully visible and not touching each other, premium animated film quality.

**Elektrik deney seti (Ahmet)** → her parça ayrı resim: `battery.glb`, `bulb.glb`, `switch.glb`, `multimeter.glb`

> Stylized realistic classroom electricity kit part: [large battery pack with two metal terminals / glass light bulb in a round base with two terminals / knife switch on a white base / yellow digital multimeter with an empty screen]. Premium product render.

Kablolar modele dahil **olmasın**; hareket ettikleri için kodla çizilir.

**Deney tüpü (Ahmet)** → `chamber.glb`

> Tall scientific vacuum chamber base and cap, brushed metal and dark steel, cyan light strips, two matching round metal rings for holding a glass cylinder, small pressure gauge and cable ports on the base. No glass, no objects inside.

Cam, gülle, ibre ve lazer modele dahil **olmasın**; hareket edeceği için kodla eklenir.

**Vakum pompası (Ahmet)** → `pump.glb`

> Compact laboratory vacuum pump, white and dark gray housing, round metal hose connector, one large round button, small ventilation slots, futuristic clean design, three-quarter view.

## Her laboratuvarın ortamı

Laboratuvarlar şimdiden farklı: fizik gri-mavi ve Mars manzaralı, kimya mor, biyoloji yeşil ve gündüz. Pencere manzaralarını resimle daha gerçekçi yapabiliriz. Bu resimler modele çevrilmez; `src/assets/env/` klasörüne konur. Buradaki prompt'lara yukarıdaki "Single object" eki **eklenmez**.

**Fizik penceresi** → `physics.jpg`

> Photorealistic ultra-wide view of the Mars surface at golden hour, rust-colored rocky plains, distant mountains, thin dusty sky fading to dark space with faint stars, one small white research dome far away, eye level horizon in the lower third, no people, no text, 21:9, highly detailed.

**Kimya penceresi** → `chemistry.jpg`

> Photorealistic ultra-wide view of a giant crystal cave, large translucent violet and blue mineral crystals, soft glowing mist, reflective mineral pools, cinematic lighting, horizon in the lower third, no people, no text, 21:9, highly detailed.

**Biyoloji penceresi** → `biology.jpg`

> Photorealistic ultra-wide view of a lush rainforest valley in the morning, layered green trees, a river, soft sun rays through light mist, horizon in the lower third, no people, no text, 21:9, highly detailed.

**İç mekân örneği** (hedef görüntü olarak; `[...]` yerine birini seçin)

> Photorealistic interior of a modern high school [physics / chemistry / biology] laboratory, wide view from the entrance at eye level, long workbenches with stools, glass cabinets full of real equipment, sink with steel faucet, large panoramic window on the back wall, clean epoxy floor, bright soft lighting, [Newton's cradle, oscilloscope, spring stands / flasks, test tube racks, fume hood / microscopes, plants, aquarium, DNA model], no people, no text, 16:9.

Manzaraları bağlama komutu:

> src/assets/env/ içindeki physics.jpg, chemistry.jpg ve biology.jpg resimlerini src/core/room.js içindeki ilgili temanın pencere manzarası yap. Resim yoksa şimdiki çizim kalsın. Testleri çalıştır ve ekran görüntüsüyle kontrol et.

## Projeye ekleme komutu

> src/assets/models/[DOSYA].glb dosyasını projeye bağla. GLTFLoader kullan, dosyayı import ederek offline build'e göm. Boyunu ve yönünü mevcut modele uydur. Öğrenci için src/core/character.js, Can için src/core/can.js dışarıya aynı fonksiyonları vermeye devam etsin (anchors, update, setMood, wave, talking). Model yüklenemezse eski çizim görünsün. Testleri çalıştır ve ekran görüntüsüyle kontrol et.

## Resimler tek komutla

Google Antigravity CLI (`agy`) kendi Google aboneliğinizle çalışır, API anahtarı istemez.

1. Kurulum: `brew install --cask antigravity-cli`, sonra `agy login`
2. `npm run images` eksik resimleri üretir. Tekini yeniden üretmek: `npm run images -- bulb`

Tarifler `scripts/images.json`, sonuçlar `docs/design/models/` içinde. "No capacity" yazarsa Google'ın sunucusu doludur; biraz sonra yeniden deneyin.

## Modeller kendiliğinden takılır

`src/assets/models/` klasörüne koyun ve `npm start` ile açın:

| Dosya | Ne olur |
|---|---|
| `student.glb` | Çizilen öğrencinin yerine geçer. Idle, Walk ve Run hareketleri içindeyse kendiliğinden oynar |
| `student-walk.glb`, `student-run.glb` | Site her hareketi ayrı dosya verirse kullanılır |
| `student-lab.glb` | Önlük, gözlük ve eldivenli hâli; giyinme sahnesinin sonunda ışıkla değişir |
