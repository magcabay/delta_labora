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

**Öğrenci (Miraç)** → `student.glb`

> Realistic 3D game character of a fictional 16-year-old Turkish high school student, friendly and curious expression, natural proportions, short dark brown wavy hair, realistic skin and fabric detail, navy blue school sweater over a white collared shirt, dark gray trousers, white sneakers. Full body from head to shoes, A-pose, arms 45 degrees away from the body, hands open with separated fingers, legs slightly apart, facing the camera, high-end game character style.

Kız öğrenci için: `short dark brown wavy hair` yerine `dark brown hair tied in a ponytail` yazın. Gerçek bir kişinin fotoğrafını kullanmayın.

Önlük, gözlük ve eldiven **olmasın**; onları öğrenci laboratuvarda takıyor.

**Robot Can (Miraç)** → `can.glb`

> Cute floating robot assistant, glossy white rounded body, large rounded head with an empty black glass face screen, small antenna with a cyan glowing ball, round ear pads with cyan rings, two jointed arms with three fingers, no legs, egg-shaped lower body. Front view, arms slightly away from the body.

Yüz ekranı **boş** olsun; gözleri kod çiziyor, duygular böyle değişiyor.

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
