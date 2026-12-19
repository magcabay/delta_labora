# Kâşif: 3B öğrenci modeli

Oyundaki dosyalar: `src/assets/models/student.glb` ve önlük, gözlük, eldivenli `student-lab.glb`. İkisinde de Idle, Walk ve Run var.

| Dosya | Ne |
|---|---|
| `drawings/` | Gemini çizimleri: ön, yan (`-side`), arka (`-back`) |
| `recipes.json`, `draw.mjs` | Çizim tarifleri ve aracı (Antigravity CLI): `node draw.mjs kasif`, sonra `kasif-back kasif-side` |
| `build.py` | Modeli kurar: `blender -b -P build.py -- kasif student.glb` veya `-- kasif-lab student-lab.glb` |
| `portrait.py` | İsim düğmesindeki portre |
| `turntable.py`, `sheet.py` | Kontrol görüntüleri |
| `kasif-eski-yeni.png` | Üstte eski çizim, altta yeni model |
| `kasif-sheet.png`, `kasif-lab-sheet.png` | Duruş, baş, yürüme, koşma |

Blender 5.2 ile denendi. Genişlik ön çizimden, derinlik yan çizimden, renkler üçünden gelir.
