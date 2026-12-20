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
| Müzik salonundaki piyano sesleri (`src/physics/sounds/piano-*.mp3`) | [Versilian Studios Chamber Orchestra 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) · CC0 1.0; [tonejs-instruments](https://github.com/Itamal/tonejs-instruments) dosyalarından kırpıldı · düzenlenmiş kayıtlar © 2018 Nicholaus P. Brosowsky · CC BY 3.0 |
| Müzik salonundaki gitar sesleri (`src/physics/sounds/guitar-*.mp3`) | [University of Iowa Electronic Music Studios, Musical Instrument Samples](https://theremin.music.uiowa.edu/MIS.html) · “may be downloaded and used for any projects, without restrictions”; [tonejs-instruments](https://github.com/Itamal/tonejs-instruments) dosyalarından kırpıldı · düzenlenmiş kayıtlar © 2018 Nicholaus P. Brosowsky · CC BY 3.0 |
| Frekans ölçer: otokorelasyon (ACF2+) (`src/physics/music.js`, `pitchOf`) | [PitchDetect](https://github.com/cwilso/PitchDetect) · © 2014 Chris Wilson · MIT |
| Dünya haritası (`src/assets/earth-day.webp`) | NASA Blue Marble, “Land Shallow Topo” (NASA Goddard / Visible Earth), Wikimedia Commons üzerinden · kamu malı (public domain) |
| Ana sayfa haritasındaki uydu videosu (`src/assets/study-orbit.webm`) | Yukarıdaki NASA Blue Marble haritasından ekip tarafından kodla çizildi (Python, 4 sn döngü) |
| Tüy ve gülle ekran resmi, tasarım görselleri, öğrenci karakteri (model Blender ile kuruldu) | Ekip tarafından Gemini ile üretildi |
| Laboratuvar penceresindeki manzaralar ve görev ekranındaki uydu (`src/assets/window-space.webp`, `window-campus.webp`, `brief-satellite.webp`) | Ekip tarafından yapay zekâ ile üretildi |
| Can'ın kayıtlı sesi (`src/assets/voice/*.mp3`) | Yapay zekâ ile üretilmiş ses: [Chatterbox Multilingual](https://github.com/resemble-ai/chatterbox) (Resemble AI) · MIT. Örnek ses, ekibin yapay zekâ ile oluşturulmuş sunucu videosundan alındı |
| Veritabanı bağlantısı (yalnız sunucu) | [node-postgres](https://github.com/brianc/node-postgres) · MIT |
| "Bana sor" maskotu (`src/assets/can-wave.webp`) | Can'ın kendi 3B modelinden (`src/core/can.js`) çizildi |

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

## Müzik salonunun lisansları

`src/physics/music.js` içindeki `pitchOf` işlevi PitchDetect'ten uyarlanmıştır. Değişikliklerimiz: modern JavaScript, sessizlik eşiği
ve kenar kırpma eşiği sinyalin en büyük değerine göre. Piyano ve gitar kayıtları tonejs-instruments deposundaki düzenlenmiş dosyalardan
alınıp tek kanala ve birkaç saniyeye kısaltılmış, sonu yumuşatılmıştır (o depoda kayıtlar CC BY 3.0, kod MIT). O depodaki dosya adları
gerçek perdelerinden bir oktav aşağıdadır; bizim dosya adlarımız ölçülen gerçek perdedir. Gitar seslerinde vuruşa göre değişen
ses düzeyi ve perde kaydırması kodla yapılır.

PitchDetect lisansı:

```text
The MIT License (MIT)

Copyright (c) 2014 Chris Wilson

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

tonejs-instruments lisansı:

```text
MIT License

Copyright (c) 2018 Nicholaus P. Brosowsky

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


SAMPLES RELEASED UNDER [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/)
```

## Magenta soruları

Deney sonu sınavlarındaki "Magenta TYT" etiketli üç soru (MC-TYT-FIZ-U01-K03-0009, MC-TYT-BIY-U06-K04-0002, MC-TYT-KIM-U08-K01-0011) Magenta Campus Yayınları TYT soru bankasından, yayınevinin sahibi Miraç Özcan Ağcabay'ın izniyle alındı; hakları yayınevinindir. Seçenek açıklamaları Labora için yazıldı. "YKS tarzı" sorular ekip tarafından yazıldı.

"Formüller ve test" ile seviye testindeki 48 soru, görselleri ve çözümleri de aynı bankadan aynı izinle alındı (`src/assets/magenta.json`; kimlikler dosyanın içinde).

## Web arayüzü

- [Manrope](https://github.com/googlefonts/manrope) © 2019 The Manrope Project Authors, SIL Open Font License 1.1.
- [Lucide](https://lucide.dev/) © 2026 Lucide Icons and Contributors, ISC.
- [GSAP 3 ve ScrollTrigger](https://gsap.com/) © GreenSock, [Standard “no charge” License](https://gsap.com/standard-license).
- Piyano, gitar ve yay kapakları Google Gemini ile üretildi.

Lisans metinleri çevrimdışı HTML dosyalarına gömülür.

## ÖSYM çıkmış soruları

Her deneyin sınavındaki "Çıkmış soru" (2020–2025 TYT ve AYT), Millî Eğitim Bakanlığı Ortaöğretim Genel Müdürlüğü'nün ücretsiz "YKS Çıkmış Sorular 2018–2026" kitabından, metni değiştirilmeden alındı; yılı soruda yazar. Seçenek açıklamaları Labora için yazıldı. Gitar sorusunun şekli de aynı kitaptan (`src/assets/osym/`). Kitabın yayın hakları MEB'e aittir ve ticari amaçla kullanılamaz: Labora ücretli olursa bu sorular çıkarılmalıdır.
