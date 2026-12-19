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

> Stylized friendly 14-year-old student, gender-neutral look, modern animated-film style, short dark wavy hair, blue hoodie, dark navy trousers, white sneakers with cyan soles. Standing in A-pose, arms away from the body, hands open, legs slightly apart, front view, neutral happy face.

Önlük, gözlük ve eldiven **olmasın**; onları öğrenci laboratuvarda takıyor.

**Robot Can (Miraç)** → `can.glb`

> Cute floating robot assistant, glossy white rounded body, large rounded head with an empty black glass face screen, small antenna with a cyan glowing ball, round ear pads with cyan rings, two jointed arms with three fingers, no legs, egg-shaped lower body. Front view, arms slightly away from the body.

Yüz ekranı **boş** olsun; gözleri kod çiziyor, duygular böyle değişiyor.

**Deney tüpü (Ahmet)** → `chamber.glb`

> Tall scientific vacuum chamber base and cap, brushed metal and dark steel, cyan light strips, two matching round metal rings for holding a glass cylinder, small pressure gauge and cable ports on the base. No glass, no objects inside.

Cam, gülle, ibre ve lazer modele dahil **olmasın**; hareket edeceği için kodla eklenir.

**Vakum pompası (Ahmet)** → `pump.glb`

> Compact laboratory vacuum pump, white and dark gray housing, round metal hose connector, one large round button, small ventilation slots, futuristic clean design, three-quarter view.

## Projeye ekleme komutu

> src/assets/models/[DOSYA].glb dosyasını projeye bağla. GLTFLoader kullan, dosyayı import ederek offline build'e göm. Boyunu ve yönünü mevcut modele uydur. Öğrenci için src/core/character.js, Can için src/core/can.js dışarıya aynı fonksiyonları vermeye devam etsin (anchors, update, setMood, wave, talking). Model yüklenemezse eski çizim görünsün. Testleri çalıştır ve ekran görüntüsüyle kontrol et.
