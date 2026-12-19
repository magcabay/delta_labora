# Emeği geçenler / Credits

**[AEGIS](https://github.com/Mnilax/aegis) by [Mnilax](https://x.com/mnilax)**

```text
AEGIS by Mnilax
https://github.com/Mnilax/aegis
https://x.com/mnilax
```

Bu proje AEGIS'ten uyarlanmıştır; yazarı tarafından onaylandığı anlamına gelmez.
AEGIS'ten alınanlar: tek dosya offline derleme, yerel sunucu, font gömme ve dokunmatik
kontrol yaklaşımı. Değişikliklerimiz: oyun içeriği, modeller ve uçuş
kontrolleri tamamen çıkarıldı; yürüyen karakter, laboratuvar sahneleri, sahne yöneticisi,
olay yolu ve yapay zeka hoca altyapısı eklendi. Lisans: [LICENSE](LICENSE).

| Bileşen | Kaynak ve lisans |
|---|---|
| 3B motor | [Three.js](https://github.com/mrdoob/three.js) · MIT |
| Yazı tipi | [Inter](https://rsms.me/inter/) · SIL Open Font License |
| Kimya cam malzemeleri, bek, mikroskop | [Poly Haven](https://polyhaven.com/): `chemistry_set`, `bunsen_burner`, `industrial_microscope` · CC0 |
| Kimyadaki el modeli | [WebXR Input Profiles](https://github.com/immersive-web/webxr-input-profiles), generic-hand · © 2019 Amazon · MIT |
| Gezegen yüzeyi, bulut atmosferi ve bulut dokusu (`src/planet/procedural.js`) | [threejs-procedural-planets](https://github.com/dgreenheck/threejs-procedural-planets) · © 2023 Daniel Greenheck · MIT; simplex gürültü Ian McEwan, Ashima Arts |
| Işığın kırılması: Snell yasasının vektör biçimi ve Fresnel yansıması (`src/physics/optics.js`) | [Ray Optics Simulation](https://github.com/ricktu288/ray-optics), `src/core/sceneObjs/BaseGlass.js` · © 2024 The Ray Optics Simulation authors and contributors · Apache License 2.0 |
| Tüy ve gülle ekran resmi, tasarım görselleri | Ekip tarafından Gemini ile üretildi |
| Dünya haritası (`src/assets/earth-day.webp`) | NASA Blue Marble, “Land Shallow Topo” (NASA Goddard / Visible Earth), Wikimedia Commons üzerinden · kamu malı (public domain) |
| Laboratuvar penceresindeki manzaralar ve görev ekranındaki uydu (`src/assets/window-space.webp`, `window-campus.webp`, `brief-satellite.webp`) | Ekip tarafından yapay zekâ ile üretildi |

## El modelinin lisansı (MIT)

```text
MIT License

Copyright (c) 2019 Amazon

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Gezegen gölgelendiricilerinin lisansı (MIT)

```text
MIT License

Copyright (c) 2023 Daniel Greenheck

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Kırılma hesabının lisansı (Apache 2.0)

`src/physics/optics.js` içindeki kırılma ve yansıma hesabı Ray Optics Simulation'dan uyarlanmıştır.
Değişikliklerimiz: yalnız iki boyut ve tek düz yüzey, yüzey birleştirme, ışın bölme ve renk çıkarıldı, açılar derece.

```text
Copyright 2024 The Ray Optics Simulation authors and contributors

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
```
