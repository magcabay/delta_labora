# Nerede kaldık?

Hesap, bilgisayar veya yapay zeka modeli değişince buradan devam edilir. Herkes yalnız kendi bölümünü günceller.

**Yeni bir yapay zekaya yapıştır:**

> Ben [Miraç / Ahmet / Akın]. Önce docs/DURUM.md, sonra AGENTS.md, CONTRACTS.md ve docs/EKRANLAR.md dosyalarını oku. `git log --oneline | head -20` ile son işlere bak. Benim bölümümdeki "Sıradaki" listesinin ilk maddesinden devam et. İş bitince bu dosyayı güncelle.

## Miraç: buradan devam (20 Ara gece)

Her adım kendi dalında yapılır ve PR açılır. İlk boş kutudan devam edilir.

- [x] **1–2. "Aa" sekmesi ve ana sayfa videoları:** PR `kolay-erisim-duzeltme`.
- [x] **3. Kalan sesler:** 59 cümle daha eklendi (PR 44), toplam 78; `spring-l4` puanı kötü (0,29), bilgisayar sesiyle okunur.
- [x] **3b. Gece işleri (20 Ara 00:30–03:00):** paneller (Akın PR 26, 31, 35), "Yarım kalan deneylerim" ve "Favorilerim" (PR 28), uydu, fizik ve biyolojide kaldığın yerden devam (PR 28, 32, 33, 35, 38), gezinme ipucu ve Google'dan ilk ad (PR 34), zor ikna (PR 36), her deneyin sonunda ÖSYM çıkmış sorusu (PR 37, kaynak CREDITS.md), zayıf cihazda kalite düşer (PR 39), kaydı olmayan cümleler Gemini sesiyle (PR 40, günde 150 yeni cümle).
- [x] **3e. Uydu baştan sona denendi (20 Ara 03:10):** hata yok, 2,5 dk (sınav dahil). **Dikkat:** ücretsiz Gemini sesi her Google projesine günde ~10 cümle veriyor; dolunca bilgisayar sesi (PR 46). Sunum için sese ayrı bir projenin anahtarı `SPEECH_API_KEY`'e yazılmalı ve onunla önceden denenmemeli. Kota Türkiye saatiyle ~11:00'de yenilenir.
- [x] **3f. Gece eklemeleri (20 Ara 03:30–04:00):** sınav 3 soru (PR 50), Akın fotosentez (PR 42), uyduda Türksat bonus görevi (PR 51, yerdurağan yörünge, ÖSYM sorusuna bağlı), her deneyin sonunda madalya ve başarı belgesi PDF'i (PR 53), ilk açılış ekranı ve yayın notları (PR 54). Görevler: Ahmet issue 48, Akın issue 49.
- [x] **3g. Ahmet'in turu (issue 48, PR 56):** altı fizik/müzik deneyi sona varıyor, 404 yok. Miraç'a kalan hatalar PR 58 ile düzeldi (kırılma sınavı, rapor etiketleri, tablet kaydırma, 375 px telefon). PR 56'da `camera` → `ctx.camera` düzeltmesi bekleniyor (yorum yazıldı). Arayüz testi `.atlas-reset` Akın'da (issue 49).
- [x] **3h. Önce güvenlik (PR 60):** her deney 3 kurallık güvenlik kartıyla açılır (`src/chem/safety.js`), deney başına bir kez. Ahmet ve Akın kurallarını kontrol edecek (issue 48, 49).
- [x] **3i. Canlıya alma: Cloud Run (PR 62).** Render yok. `Dockerfile` yerelde derlendi ve denendi; adımlar `docs/YAYIN.md` içinde. `main`'e birleşen her şey kendiliğinden yayına çıkar. Hesap, ödeme ve anahtarlar Miraç'ta.
- [x] **3j.** Akın'ın PR 64'ü (57 dahil) birleşti. PR 65: hesaplar Cloud Storage kovasında (Supabase yok). PR 68: Can, kendi sorusuna verilen doğru kısa cevabı sayar, aynı soruyu tekrar sormaz; ikna ekranında sınır 3 kelime.
- [x] **3k.** PR 56 (Ahmet) `ctx.camera` düzeltmesiyle birleşti. PR 71: tarayıcı testindeki Kolay erişim adımı artık takılmıyor (L'ye yeniden basar). Ahmet PR 67 (müzik "Yakında") ve 70'i (uydu videosu) kendisi birleştirdi. Açık: PR 66 (Akın, testten geçti, Miraç onayı bekliyor), PR 52 (Ahmet, taslak).
- [x] **3l. Sabah (20 Ara 06:00–07:40).** PR 75: Can ölçümleri Türkçe adıyla söyler (kod adı sızmaz), kabul ettiğini yeniden sormaz. PR 78: Can **Claude Haiku 5.5** ile düşünür (`TEACHER_MODEL=claude-haiku-5-5`, Miraç'ın Claude bakiyesi), ses `SPEECH_API_KEY` (Google) ile; Faraday ikna testi Claude ile geçti. PR 79: ikna ekranındaki "?" satırları yönlendirici soruyu gösterir; "Konuyu hatırla" kendiliğinden kapanır; "Deneyde bul" sarı uyarısı kapanır; rapor açıkken oda çizilmez (kasma yok). PR 80: ana sayfada "Başa dön" ve kaydırma çubuğu. Issue 76: Akın'a görevler ("Test çöz" sayfası `/test`, biyolojide takılınca yardım, ikna kuralları).
- [x] **3m. Sunum deneyleri: kırılma, Dünya, alkali** (PR 83). Tekrar eden sorular çıktı; öğrenci 15 sn hareketsiz kalınca Can ne yapacağını söyler; "Evde dene" kartı başlığından açılır. Kırılma ve Dünya betikle öğrenci gibi baştan sona oynandı (bot ~1,5 dk). Uydu ipucu dalı `uydu-ipucu` birleştirilmedi (uydu sunumda yok).
- [x] **3n. Jüri (20 Ara sabah, 5 rol): 75,8/100** (dün 68,4). Ardından: Can kısa cevap ve aynı soruyu tekrar yok (PR 85), üst çubuk düğmelerine açıklama (PR 86), tablette "Yeni ölçüm" notu ve Veri grafiği (PR 87), raporda "Test çöz", müzik siteden gizlendi (PR 88). Akın'ın PR 73, 77, 81, 82'si birleşti. İnternet kesilince Can yazılı cevaba geçiyor (denendi). "Deneyde bul" kırılmada uçtan uca çalışıyor; soru şekli küçük görünüyor (açık). Not: `test/browser.mjs` 4199 portunu kullanır, elle sunucuyu orada açma.
- [ ] **3c. 404:** Miraç bazı deneylerde gördü; tarama bulamadı. Bulunursa deney silinmez, dersinin sonuna "Yakında" ile gider.
- [x] **3d. Akın PR 42** (fotosentez) birleşti.
- [ ] **4. Yayın:** Miraç Supabase (ya da Neon) ve Render hesabını açar (kart isterse durulur) (`docs/YAYIN.md`), sonra canlıda kayıt, giriş, deney, Can denenir.
- [x] **5. Ahmet PR 23** birleşti. Bulduğu iki rapor grafiği hatası `rapor-grafikleri` dalında düzeltildi. PR 19 ve 21 taslak.
- [ ] **6. Prova:** 3 kez kronometreyle (`docs/DEMO.md`), yedek video, gerçek mikrofon.
- [ ] **7. 3–5 öğrenci ve 1 öğretmenle 10 dakikalık deneme** (08:00–10:00). 08:00'den sonra yeni özellik yok, teslim 12:00.
- [x] **8. Temizlik** yapıldı. Demo deneyi: **kırılma, Dünya ya da alkali** (Miraç seçecek; uydu değil).

## Hedef: 20 Aralık 2026, 12:00

| Saat | Miraç | Ahmet | Akın |
|---|---|---|---|
| 19 Ara 20:00 | Ses kayıtları, öğrenci modeli | Tüy-gülle baştan sona | Yazılı sohbet ve ikna puanı |
| 20 Ara 00:00 | Üç modülü birleştirme | Dünya ve Mars, grafik | Mikrofon, soru, kanıt kartı |
| 20 Ara 04:00 | Baştan sona tur | Hata düzeltme | Hata düzeltme |
| 20 Ara 09:00 | **Yeni özellik yok.** Demo bilgisayarında prova, yedek video | Prova | Prova |
| 20 Ara 12:00 | Teslim | Teslim | Teslim |

## Birleştirme notları (19 Aralık)

`main` artık üç modülü de içeriyor; tarayıcı testi Dünya ve Mars ölçümünü de yapıyor. Herkes: `git pull origin main`
- **Ahmet ve Akın:** sıradaki işleriniz GitHub'daki Issues sayfasında ve kendi görev dosyanızın "Şimdi öncelik" bölümünde. Sahne planı: [DEMO.md](DEMO.md)
- Fizikten Can'a geçiş bağlandı (`experiment:done`, "Hocaya Anlat").
- **Ahmet:** Aydınlık temada "Mars'a Işınlan" düğmesinin yazısı mavi üstünde koyu kalıyor; `color: #fff` ver.
- **Akın:** Öğrencinin mesaj balonu koyu üstünde koyu (`.teacher .log .student`).

## Kolay erişim, veritabanı, yayın (20 Ara gece, Miraç)

- **Akın'ın arayüzü (PR 24, PR 18 dahil) `main`'de.** Yeni işler güncel `main`'den açılır.
- **Kolay erişim** (`src/core/ease.js`): kolay okunan yazı, sesli okuma (`L`, "Dinle"), sakin ekran, yavaş konuşma. Sitede sağ kenarda, deneyde üstteki "Aa" düğmesinde. Bir okuma yardımıdır; "tedavi" demeyin.
- **Veritabanı:** `DATABASE_URL` varsa hesaplar Postgres'te (`src/web/server/store.mjs`), yoksa `data/accounts.json` içinde. Yayın adımları: [YAYIN.md](YAYIN.md)

## Ses ve maskot (19 Ara gece, Miraç)

- Can'ın 19 ana cümlesi kayıtlı sesle çalar (`src/assets/voice/<id>.mp3`, internetsiz). Metin `lines.json` ile aynı kalmalı: cümle değişirse eski kayıt çalmaz, tarayıcının sesi okur.
- "Can'a sor" düğmesinin yerinde artık Can'ın kendisi var (`src/chem/ask.js`, `can-wave.webp`); basınca konuşma açılır.

## Miraç'ın kuralları (19 Ara)

- Her yenilik **yeni tasarımı** (tablet, ortak laboratuvar odası, Labster düzeni) temel alır, eskisini değil.
- Ana mesaj **eğitimde fırsat eşitliği**: laboratuvarı olmayan okulların öğrencileri de gerçek deney yapabilsin. İlk tanıtım bölümünde öne çıkar.
- Laboratuvar referans site (Labster) kadar **gerçekçi** olmalı; şu an o seviyede değil, bu açık plana dahil.
- Her deneyin sonunda **sınav bölümü** olsun: tek YKS sorusu yerine o deneyden kısa bir test (birkaç soru, puan, yanlışta konu kartı).
- Öğrenci **temel bilimi sevmeli**: deney merak uyandırsın, "Neden?" sorusu ödül gibi hissettirsin, gerçek hayata bağlansın.
- Öğrenci **kendi deney önerisini** gönderebilsin (ad, merak ettiği soru, nasıl denerdi); öneriler Defterim'de ve veli özetinde görünsün.
- **Veli bağlantısı:** veli, çocuğunun neleri denediğini ve nerede takıldığını görsün (bkz. 3m).

## Labster'a göre açıklar: görev listesi (19 Ara gece, Miraç)

- [x] **Açılış filmi yok (Miraç'ın kararı):** kayan resimli film bütün deneylerden çıkarıldı. Deney, Labster'daki gibi doğrudan laboratuvarda açılır: kamera pencereden duvar ekranındaki görev anlatımına süzülür (`drawBriefing`). `film.js` yalnız Git geçmişinde.
- [x] **Formüller ve test:** her deneyde formül kartı, notlar ve 3–5 Magenta sorusu (`src/chem/study.js`, `study-data.js`). Deney sonunda ve Defterim'de. Soru değişince: `node scripts/magenta.mjs <magenta_tyt klasörü>`.
- [x] **Seviye testi ve çalışma planı:** Defterim → "Çalışma planım" (`study-plan.js`). Panel için `studentSummary()`; bağlamak Akın'da (`docs/AKIN.md`).
- [x] **Maarif Modeli:** beceri eşleştirmesi `docs/MAARIF.md`; eşleştirme bizim, onaylı gibi söylenmez.
- [x] **Eski yürüme bölümleri kaldırıldı:** fizik salonu (yerçekimi, tüy ve gülle, Can'a karşı), gezegende uçuş, yürüyen karakter, `/dev/lesson`. Aşağıdaki eski notlarda geçen bu dosyalar yalnız Git geçmişinde. `src/physics/panel.css` artık kullanılmıyor, ama Miraç'ın commit edilmemiş değişikliği olduğu için duruyor.
- [x] **Bakış:** fareyi bırakınca görüntü artık yapışmıyor (`gaze`, `src/core/motion.js`).

- [x] **Alkali de "Can'ı ikna et" adımıyla bitiyor** (`PROOFS.alkali`); sonundaki eski "Can'ı ikna et" düğmesi kalktı.
- [x] **Gemini:** `.env` içinde `TEACHER_MODEL` "gemini" ile başlarsa Can Google Gemini ile konuşur (`askGemini`, `handler.mjs`). Ücretsiz sürüm yalnız ekibin denemesi için; koşulları 18 yaş ve üstü. Hak bitince hazır cevaplara döner.
- [x] **Testler sessiz:** `scripts/quiet.mjs`; tarayıcı testi artık bilgisayarın sesiyle konuşmaz.
- [ ] **Can'ın sesi:** Miraç'ın sesiyle Chatterbox'ta üretiliyor (repo dışında). `speak` cümleyi metninden bulur; `lines.json`'daki cümle değişirse kayıt da yenilenmeli. ElevenLabs kullanılmayacak.

- [x] **Deney raporu:** Defterim'de ve deney sonunda "Deney raporu (PDF)" düğmesi: hipotez, ölçüm tablosu, milimetrik kâğıtta grafik, sonuç ve hata kaynakları; PDF iner, yazdırılır, grafik boş da alınabilir (`src/chem/report.js`). **Akın:** kendi Defterim sayfanda `openReport(id, entry(id), ad)` çağırman yeter. Devre, yay, Faraday ve kırılma da artık Defterim'e yazılıyor (senin dalındaki `journal:` satırlarının aynısı).
- [x] **Müzik (Ahmet, bilgin olsun):** `music-lab.js` içinde düzeltildi: ilerleme "%NaN", gitar ölçeri tele vuruş anını ölçüp yanlış Hz gösteriyordu, piyanoda arka arkaya basılan tuşlar ölçümü karıştırıyordu, "sekiz tuş sağda" yedi oldu. Piyano sınavın sonuna kadar oynandı; gitarda akort adımı ve sonrası denenmedi.

- [x] **Deneyden çıkış:** konu kartı açıkken "⌂ Deneyler" çalışmıyordu; kart artık kilitlemiyor (`src/chem/lesson.js`).
- [x] **Gerçekçilik (orta):** oda, sıvılar, NASA Dünyası; mat nitril eldiven ve dokuma önlük (`hand.js`), kenarı parlayan gerçek cam (`glassy`, `kit.js`), ayrıntılı uydu ve kafes kule (`orbit-game.js`), ince Samanyolu (`space.js`).
- [x] **Hikaye (az):** deney “görev çağrısı” filmiyle açılır (`src/chem/film.js`): hareketli görüntü, arayanın sesi, altyazı, “Geç”. Arayan görünmez (karakter yok kuralı).
- [x] **Deney içi sorular (az):** her hazır deneyin sonunda 4 soruluk sınav (`src/chem/exam.js` `TESTS`, `examSection`); sonuç Defterim'e yazılıyor. Magenta TYT'den (Miraç'ın yayınevi) deneye uyan birer soru eklendi.
- [x] **Can'a sor her deneyde doğru konudan cevap verir:** eskiden uydu ve gezegende de alkali bilgisi veriyordu; artık tabletin Teori sayfasını kullanır. Sesli sohbette deney bekler, cevap yarıda kesilmez (sahte mikrofonla denendi, gerçek mikrofonla denenmedi).
- [x] **Can'ın özeti:** sınavdan sonra öğrencinin cevaplarına göre özet (`summary`, `exam.js`), Defterim'e yazılır.
- [x] **Ahmet'in deneyleri:** müzik (PR 17) ve devre, yay, yıldırım kafesi (PR 13) main'de ve katalogda.
- [ ] **İçerik (büyük):** jüri için 3 hazır deney ve ekibin deneyleri yeni tasarıma uyarlansın (Ahmet: fizik, Akın: biyoloji).
- [ ] **Öğretmen ve veli paneli (büyük):** Akın'da (`docs/AKIN.md`).
- [x] **Ses: Chatterbox ile kaydedildi (ElevenLabs kullanılmıyor).** Eski not: Altyapı hazır: `npm run voice` cümleleri `src/assets/voice/` içine mp3 olarak kaydeder (internetsiz çalar), `/api/speech` canlı seslendirir. `.env` içine `ELEVENLABS_API_KEY` ve `ELEVENLABS_VOICE_ID` yazılınca çalışır; anahtar yalnız `.env`'de. Canlı sohbette her cümle bir kez ödenir (`.voice-cache/`), toplam `ELEVENLABS_LIVE_LIMIT` karakteri geçmez.

## ŞU AN YAPILAN İŞ (hesap ya da yapay zeka değişirse buradan devam et)

**Değişmez kurallar (Miraç'ın kararı)**
1. Görünüm ve oynanış labster.com gibi: aydınlık katalog, birinci şahıs, yalnız eller, üstte numaralı adım çubuğu, sol altta görev kartı, mavi düğmeler. Logosu ve modelleri kopyalanmaz.
2. Farkımız görsellik değil **sorgulama**: her gözlemden sonra "Neden?" ve "Nasıl?" sorulur, cevabın gerekçesi istenir, sonunda Can ikna edilir.
3. Her deney **gerçek hayatta test** ile biter: evde güvenle yapılabilen küçük bir deneme ve öğrencinin yazdığı gözlem.
4. **Anladığını yapay zekaya ispat:** asıl değer budur. Can nedeni anlatır, küçük bir soru sorar, yanlışta özetleyip "Hadi tekrar dene" der. Öğrenci Can'la yazarak ya da **sesle** konuşur, sesli komut verebilir.
5. Miraç'ın göndereceği **YKS çıkmış sorularından** konuya uyanlar kullanılır; soru ve cevap değiştirilmez, yılı yazılır.
6. Önce tanıtım sayfası, sonra hazırlık, sonra deney. Doğrudan oyunla başlanmaz.
7. Token tasarrufu; hazır açık kaynak (MIT/CC0) varsa kullan, gereksiz kod yazma. Her adım bitince bu listeyi işaretle ve commit at.

**Kimya deneyinin yeni akışı** (`src/chem/`): Tanıtım → Hazırlık → Su ve belirteç → Lityum → Sodyum → Potasyum → Atomun içi → Can'ı ikna → Evde dene
- [x] Katalog girişi, adım çubuğu, görev kartı, üç metal, atomdan elektron koparma
- [x] Gerçekçi kol ve kavrama (`hand.js`: omuz-dirsek-bilek, bardak kavrama)
- [x] Gerçekçi dökme ve iki elle köpüklü el yıkama
- [x] Can'ın ekranda deneyi anlattığı tanıtım
- [x] Hazırlık köşesi ve istasyonlar arasında yürüme (tıkla ya da WASD)
- [x] Her aşamada kontrol listesi
- [x] "Neden?" zinciri ve "Evde dene" bölümü

- [x] Yanlış cevapta Can konuyu özetler, nedenini anlatır, "Hadi tekrar dene" der (`recap`, `src/chem/index.js`)
- [x] Giriş: tanıtım, "Bir deney nasıl ilerler?" ve her deneyin kendi sayfası (`src/hub/`), sonra deney
- [x] Fareyle gezme: sürükle bak, zemine tıkla yürü, tekerlekle ilerle
- [x] Giyinme: önlük kolu ve eldiven iki ele çekilerek giyilir (`hand.pull`)
- [x] "Can'a sor": yazılı ve sesli soru, sesli komut, neden açıklaması ve anlama kontrolü (`src/chem/ask.js`, `ask-facts.js`, `POST /api/ask`)
- [x] Serbest laboratuvar (`src/chem/free.js`, sonuçlar `mixes.js`): 8 madde, 10 keşif, tehlikede Can durdurur, keşif ancak nedeni kanıtlanınca sayılır
- [ ] Miraç'ın göndereceği YKS çıkmış sorularından uygun olanları deneylere yerleştir
- [x] Can'ı ikna, kendi cümlesiyle (yazarak ya da sesle): `src/chem/convince.js`, hazır kurallar ve deney başına fikirler `convince-rules.js` (`PROOFS`); anahtar varsa `POST /api/ask` (`prove`) karar verir. Uydu ve gezegende; alkali Akın'ın ekranını açar.

**Miraç'ın sıradaki işleri (buradan devam et)**
1. [x] **Ders seçme:** girişteki deney kartlarının üstüne ders düğmeleri: Tümü, Kimya, Fizik, Uzay, Biyoloji, Serbest (`src/hub/index.js`, dersler `experiments.js` içindeki `subject`). Deneyi olmayan ders "yakında" görünür.
2. [x] **Gezegenini şekillendir** (`src/planet/shape.js`, sahne `world-lab`, deneme sayfası `/dev/world`, katalogda Uzay):
   - Tahmin → Şekillendir (üç sürgü: uzaklık, sera, su; görev "Su sıvı kalsın") → iki "Neden?" → Karşılaştır (Merkür, Venüs, Dünya, Mars gerçek değerlerle, "Veri" tablosu) → "Venüs neden Merkür'den sıcak?" → Can'ı ikna (Mars'ı ısıtma sorusu) → Evde dene (bardakta sera etkisi).
   - Sıcaklık: `T = 278,6 K · (1 − A)^¼ / √d + sera` (`kelvin`, `WORLDS`). Gezegen donmuş, okyanuslu, çöl ya da erimiş görünür; Venüs sarı ve puslu.
   - Gezegen yüzeyi ve bulutlar dgreenheck/threejs-procedural-planets (MIT) kodundan: `src/planet/procedural.js`, lisans CREDITS.md'de. Renk katmanları sıcaklığa göre değişir.
   - `/dev/world` için `npm start` bir kez yeniden başlatılmalı (sayfa listesi açılışta okunuyor).
2b. [x] **Giriş üç adım** (`src/hub/index.js`): tanıtım ve "Hadi deney yapalım" → "Seninle tanışalım" (ad) → "Merhaba …! Hangi dersi seçiyorsun?" ve kartlar. Deneyden dönünce doğrudan listeye gelir.
2c. [x] Yeni ad **Labora**, logo erlenmeyer (`src/core/hud.js`). Kanıt kartının arkası da Labora oldu (Akın). `src/core/style.css` yorumundaki eski ad Gemini'nin dosyası olduğu için bırakıldı.
2d. [x] Sınav soruları: deneylere uyan üç Magenta sorusu ve uydu için konusu çıkmış sorulara benzeyen, bizim yazdığımız bir soru eklendi (`TESTS`, `exam.js`). ÖSYM metni kopyalanmadı, çünkü repo GitHub'da. Devre, yay ve kafes için üçer soru hazır; deneye Ahmet bağlıyor.
3. [x] **Uydu yeni düzende** (`src/planet/orbit-lab.js`, sahne `orbit-lab`): hikaye → tahmin → masadaki Dünya hologramına dalış → eski büyük Dünya (`orbit-game.js`, `host` kipi) → her atıştan sonra "Neden?" → yerçekimini kapat → Can'ı ikna → Evde dene (ipe bağlı top). Tam dairede altın halka ve konfeti, Dünya'nın arkasında güneş. Eski uzay salonu (`planet-lab`) duruyor ama katalogda yok.
3b. [x] **Hikayeler:** her deneyin `story` alanı (`experiments.js`), deney sayfasında "Görevin" kutusu, Can başta söyler.
3c. [x] Girişte ses yok: `sfx` girişte yalnız tıklama çalar, Can susar.
3d. [x] **Giriş ürün sayfası** (`src/hub/index.js`): büyük başlık + gerçek ekran görüntüsü, rakamlar, dört özellik satırı (`src/assets/land-*.webp`, `node scripts/shots.mjs` yeniden çeker), nasıl ilerler, dersler, çağrı bandı, AEGIS'li alt bilgi. Hareketli arka plan, kayarak gelen bölümler, sayan rakamlar.
3e. [x] **Önce konu, sonra deney** (`src/chem/lesson.js`, `lessons.js`): Can konuyu video gibi anlatır (kendiliğinden ilerler, duraklat, baştan izle, geç); uydu ve gezegende kamera hologramın çevresinde döner. Yanlış cevapta aynı konunun ilgili resmi "Konuyu hatırla" ile yeniden açılır. Alkali deneyinde giriş duvar slaytlarıdır, yanlışta kart gelir.
3f. [x] **Ses hızı:** üst çubukta "Ses 1×" düğmesi (1 / 1,25 / 1,5 / 2), tarayıcıda saklanır. 4. [ ] Akın'ın kişisel ilerleme ekranını üst çubuğa bağla. 5. [ ] Yay, fotosentez, devre ve yıldırım kafesini kataloğa ekle.
3h. [x] **Defterim ve kaldığın yerden devam (19 Ara):** `src/core/journal.js`; üst çubukta “Defterim”. Hazır deneylerin tableti (`createLabPad({ journal })`) her adımı, veri satırını, kanıtlanan cevabı, puanı, süreyi ve evde gözlemi bu bilgisayara yazar; evde gözlem notu artık her deneyde ayrı. Gezegen deneyi açılınca “Kaldığın yerden devam et / Baştan başla” sorar. Gezegende sıradaki sürgü ve gezegen parlar, üstünde ne yapılacağı yazar. Uydu ve alkali için devam etme henüz yok (kayıt var).
3i. [x] **Sunucu kontrolü (19 Ara):** bozuk JSON, boş, yanlış tipli ve çok büyük istekler 400/413 ile dönüyor; model yoksa ya da 12 sn'de cevap vermezse sayfa yazılı cevaba geçiyor. Yerel modelin (Ollama) cevapları zayıf; gerçek anahtar kararı Miraç'ta.
3j. [x] **Gerçekçi laboratuvar ve sıvılar (19 Ara):** ortak odada karo zemin, panelli duvar, tavanda ızgara ve lamba panelleri, köşe gölgeleri, pencere ışığı ve camı. Damla damlalığın ucunda şişip düşüyor, suya değdiği yerde halka yayılıyor; dökmede düzensiz dalga ve köpük.
3k. [x] **PR 9 birleşti (Akın, biyoloji):** hücre bölünmesi (`bio-lab`) ve biyoçeşitlilik (`field-lab`) katalogda; kapaklar laboratuvarın içinden çekildi (`node scripts/shots.mjs covers`). Akın'ın bildirdiği ortak hatalar düzeldi: konu anlatımı açıkken H çalışıyor, yazı yazarken H deneyi kapatmıyor, adım çubuğu 1280 px'te üst çubuğun altına iniyor.
3l. [ ] **Sıradaki en önemli iş:** uzay istasyonu (uydu ve gezegen deneylerinin geçtiği uzay laboratuvarı) Labster kadar gerçekçi olsun.
3m. [ ] **Veli bağlantısı (Miraç istedi):** veli, öğrencinin hangi deneyleri yaptığını, hangi adımda takıldığını, kaç denemede doğruyu bulduğunu, puanını ve evde gözlemini görsün. Veri zaten Defterim'de (`src/core/journal.js`: adım, puan, süre, kanıtlananlar, not); eklenecek: yanlış cevap sayısı ve takılınan soru, veliye özet ekranı (yazdır ya da paylaş). Giriş yap / üye ol ile birlikte yapılır.
3g. [ ] **En sona:** isimle girişin yerine giriş yap / üye ol ekranı (Miraç istedi, ana işler bitince).

**Bilmen gerekenler:** Küçük yerel model (qwen) zayıf; deneyde hazır bilgi (`ask-facts.js`) önce gelir, "anladın" kararını küçük model vermez. API anahtarını Miraç sonra bağlayacak. Tam tarayıcı testi (`node test/browser.mjs`) yaklaşık 5 dakika sürer. `src/core/room.js`, `src/core/style.css`, `src/physics/panel.css`, `src/teacher/teacher.css` içinde Miraç'ın bilgisayarında Gemini'den kalan, gönderilmemiş değişiklikler var; onları silme.

**Görev dağılımı (19 Aralık gecesi)**

| Miraç | Ahmet (`docs/AHMET.md`) | Akın (`docs/AKIN.md`) |
|---|---|---|
| Serbest laboratuvar (bitti) | Yeni deney: Yay ve kütle | Can'ı ikna ekranı, yeni tasarımla |
| Yeni deney: Gezegenini şekillendir | Yıldırım kafesi, yeni tasarımla | Kişisel ilerleme ekranı |
| Uyduyu yeni düzene taşıma, birleştirme | Elektrik devresi, yeni tasarımla | Yeni deney: Fotosentez, YKS soruları |

**Gezegenini şekillendir (Miraç):** öğrenci yıldıza uzaklığı, atmosferi ve suyu ayarlar; gezegen buz, çöl ya da okyanus olur. Görüntü için `dgreenheck/threejs-procedural-planets` (MIT), sıcaklık için gerçek formül, karşılaştırma için Venüs, Dünya ve Mars'ın gerçek değerleri. Can'ın iddiası: "Yıldıza ne kadar yakınsa o kadar sıcaktır!" (Venüs, Merkür'den sıcaktır.)
**Onay bekleyen:** Akın'ın PR 9'u (Can'ı ikna, `GUIDES.alkali`) yalnız Miraç onaylayınca birleştirilir.

## Miraç (hub, ortak kod)

**19 Aralık akşamı**
- **Giriş artık Labster düzeninde bir deney kataloğu** (`src/hub/index.js`, `catalog.css`): arkada canlı kimya laboratuvarı, önde ad ve deney kartları. Yürünen ana salon, üçüncü şahıs karakterle giyinme ve el yıkama sahnesi kaldırıldı.
- **Karar:** deneylerde karakter görünmez, yalnız öğrencinin elleri görünür. Önlük, el yıkama, gözlük ve eldiven kimya deneyinin başında elle yapılır.
- **Fizik deneyleri katalogda yok**: kod duruyor (`/dev/physics`), ama eski görünümde. Yeni düzene (aynı laboratuvar, el, tablet) taşınınca `src/hub/experiments.js` içine bir satırla geri gelir.
- **Kimya deneyi** (`src/chem/`, deneme sayfası `/dev/chem`): Labster tarzı, birinci şahıs. Li, Na, K suya bırakılır; üstte adım çubuğu ve yıldızlar, görev kartı (`labpad.js`: Görev / Teori / Veri), eldivenli el (`hand.js`), su ve alev (`water.js`), atomdan elektron koparma (`atoms.js`). Fareyle ya da Enter, oklar, 1-4, Boşluk, Esc ile oynanır. `GUIDES.alkali` gelince (Akın, PR 9) sonda "Can'ı ikna et" çıkar.
- Yeni deney eklemek için: `src/hub/experiments.js` içine bir satır ve bir resim.
- Uydu oyunu (`src/planet/orbit-game.js`, `orbits.js`, `earth.js`): uzay salonunda sarı halka. Yörünge → tam daire → yerçekimini kapatma. `orbit` içeriği `GUIDES` içine gelince bitişte "Can'ı ikna et" düğmesi kendiliğinden çıkar.
- Üst çubuk küçük cam kapsüllere bölündü (`src/core/topbar.css`). `sfx('thunder')` eklendi.
- Can, anahtar yokken bilgisayardaki Ollama modeliyle konuşur: `.env` içinde `TEACHER_LOCAL_MODEL=qwen2.5vl:7b`. Ollama kapalıysa yazılı cevaplara döner. Cevap 4-6 s sürüyor.
- Sıradaki: yay ve kütle deneyi (aynı tabletle), soru yazınca deney kuran bölüm, prova.

Son güncelleme: 19 Aralık 2026

**Bitti**
- **Can'a karşı oyunu** (`src/physics/target.js`): fizik salonundaki sarı halkada E. Top, Can'ın hareketli aracındaki sepete düşürülür; Dünya → Mars → Ay. Mars'ta Dünya'nın çizgisi ıskalar. Zaman bir kez donar (1,43 s). Sonunda 3 yıldız ve "Can'ı ikna et".
- Tek karakter: herkes lacivert kazaklı öğrenciyle oynar, seçim ekranı kaldırıldı.
- Fare: Esc'ten sonra serbest kalır ve düğmelere basılabilir, sahneye tıklayınca geri döner. El yıkama ve giyinme 3'er saniye, Can konuşurken öğrenci yürüyebilir. El sallarken kol dirsekten bükülür.
- Karşılama ekranı, isim girişi, Can'ın sesli karşılaması (`src/hub/welcome.js`, `src/core/speech.js`)
- Portal salonu; portala yürüyünce ışınlanma
- Güvenlik alanı: önlük, gözlük, eldiven takma sahnesi (`src/hub/safety.js`, `gear.js`)
- Üçüncü şahıs kamera, V ile birinci şahıs
- Yerçekimsiz gezegen turu (`src/planet`)
- Can ile birlikte deney altyapısı (`src/core/lesson.js`, örnek `/dev/lesson`)
- Derse göre farklı, dolaplı laboratuvarlar (`src/core/room.js`, `decor.js`)
- Tıklamadan fare bakışı; kapı ve malzemeler E'siz çalışıyor
- El yıkama makinesi; yıkanıp giyinmeden laboratuvara girilmiyor (`src/hub/washer.js`, `safety.js`)
- Aydınlık tema; kart kazanınca Can'ın meydan okuması (`src/core/challenge.js`)
- H tuşu veya üstteki düğmeyle her yerden ana salona dönüş
- Kart, avatar ve pencere manzaraları Gemini çizimi. Portreler: `scripts/portraits.sh`
- Kodla üretilen ses efektleri (`src/core/sfx.js`), vinç kamera girişi, varış ışığı, yol okları, atom hologramı, konfeti
- Laboratuvar araştırması ve sinema araçları: `hud.cinema()`, `hud.headline()`, deney sesleri; sıradaki portal büyüyüp çağırır
- GLB yükleyici (`src/core/student-model.js`); gerçek modelle henüz denenmedi
- Kayıtlı ses ve ElevenLabs desteği ([SES.md](SES.md)); gerçek anahtarla henüz denenmedi

**Sıradaki**
1. Can'ın seslerini kaydetmek: `npm run voice` (ElevenLabs anahtarı gerekir)
2. Kimya salonu: Gemini manzarasının önünde, elle tutulup döndürülen dev molekül (su, karbondioksit)
3. Biyoloji salonu: büyüyen bitki; ışık ve su ayarı büyümeyi değiştirir
4. Öğrencinin masada görünen elleri (`src/core/hands.js`, elektrik devresi için)
5. Zayıf bir dizüstünde akıcılık testi

**Bilinen eksikler**
- Yürüyen karakter artık 3B model: `src/assets/models/student.glb` ve önlüklü `student-lab.glb` (Akın; yapımı `docs/design/characters-v2/README.md`). Model yüklenemezse eski çizim (`src/core/figure.js`) görünür. Karakter yalnız üçüncü şahıs sahnelerde görünür; iki model her sayfayı yaklaşık 3 MB büyütür.
- Can'ın sesi bilgisayardaki Türkçe sese bağlı. Türkçe ses yoksa yalnız altyazı çıkar.

## Ahmet (fizik)

Son güncelleme: 20 Aralık 2026, 04:00 · Dal: `modul-b-sinama` (Issue 48)

**Issue 48: altı deney öğrenci gibi oynandı (20 Ara gece)**
- Nasıl: `/deney/<id>` → "Deneye başla" → ad → deney; yanlış cevaplar da verildi, ortada H ile çıkıldı, Panelim'den "Devam et" ile dönülüp "Kaldığın yerden devam et" seçildi, sınav, Evde dene, sonuç ve "Deney raporu (PDF)". 1280×720 ve 375×812'de; devre, yay, yıldırım kafesi, ışığın kırılması, piyano, gitar.
- Sonuç: altısı da sona varıyor; konsol hatası, 404 ve "böyle bir deney yok" çıkmadı; kaldığın yerden devam her deneyde çalışıyor; rapor grafiklerinin altısı doğru; sınav cevap anahtarları doğru; Can'ın kayıtlı cümleleri ekrandaki yazıyla aynı.
- Düzeltildi (`src/physics`):
  - Yay, telefonda: ölçüm adımında yakın kamera kronometreyi "Bana sor" düğmesinin altına sokuyordu, sayaç görünmüyordu. Dar ekranda tezgâh görünümü kalıyor (`spring-lab.js`).
  - PR 19 buraya alındı: gitarda kamera burguları gösterir, deneyden hızlı çıkınca "STOP" hatası olmaz (`music-lab.js`). PR 19 ve PR 21 (şarkılar, yeni özellik, hub'a dokunuyor) kapatıldı.
- Miraç'a (ortak kod ya da soru yazımı, dokunmadım):
  1. **Sınav eksik:** ışığın kırılmasında yalnız ÖSYM sorusu var ("Sınav 1/1"); iki YKS tarzı soru yok (`TESTS.refraction`). Piyanoda ÖSYM sorusu yok, üç soru da YKS tarzı (`PIANO_TEST`, `music-lab.js`).
  2. **Rapor:** "Sonuç ve yorum"da `<sub>` etiketleri düz yazı çıkıyor: devrede "E<sub>I</sub> > …", yayda "T<sub>B</sub>: Artar …". `report.js` metni çizmeden önce etiketleri ayıklamalı. Kırılma grafiğinde sağdaki "Hava → zeytinyağı" etiketi kâğıttan taşıyor.
  3. **Tablet kaydırması:** uzun bir sorudan sonra (ÖSYM) yeni sayfa aşağı kaydırılmış açılıyor, "Sınav bitti" başlığı görünmüyor (yay, gitar). Sayfa değişince tablet en üste dönmeli (`labpad.js`).
  4. **375 px telefon:** üst çubukta "Ses", "Aa" ve "Deneyler (H)" ekran dışında kalıyor (sağ kenar 544 px); aşama çubuğu solda kesiliyor; Can'ın konuşma balonunun üstüne "Bana sor" ve Can düğmesi biniyor, "Evde dene" ve "Kanıtladın" kâğıtlarının da üstüne biniyor (`hud`, `labpad.css`, `ask.css`).
  5. Eski not geçersiz: "Mars'a Işınlan" düğmesi artık yok.

**Bitti**
- 0 · Tahmin (POE) kartı (`prediction.js`). Tüy ve Gülle masasına yaklaşınca açılır; üst çubukta `hud.steps(0)`.
- 1 · Yerçekimi deneyi (`gravity.js`, `tower.js`, `fall.js`): 10 m cam tüp, kıskaç, iki lazer kapısı, kronometre, 0,1 s'lik stroboskop izleri, g = 2h/t². Dünya 1,429 s → 9,79; Mars 2,325 s → 3,70. Mars aynı sahnede ortam değişimi (`mars.js`), oyuncuya `gravity: 3.7`.
- 2 · Tüy ve gülle (`featherball.js`): iki 10 m tüp yan yana (Oda A hava, Oda B vakum odası), basınç ibresi ve göstergesi, hava zerreleri, savrulan tüy. Can ile ders akışı (`createLesson`, `feather-…` replikleri): top ve tüyü getir → havada bırak → pompayı getir → Oda B'yi boşalt → tekrar bırak. Havada top 1,431 s / tüy 8,418 s; vakumda ikisi 1,429 s. Hava direnci kare hızla büyür, hareket kapalı formülle zamandan hesaplanır.
- 3 · Grafik (`chart.js`, panelde canvas): deney sürerken canlı ilerler, top inince donar. Yerçekiminde yükseklik-zaman: Dünya ve Mars aynı eksende, noktalar 0,1 s'lik stroboskop kareleri. Tüy-gullede hız-zaman (formülle hesaplanan): havada tüy 1,2 m/s'de yataylaşır, vakumda top ve tüy aynı düz çizgi. İmleçle değer ipucu, "Grafik verisi" tablosu, renk + kesikli çizgi + uç etiketleri.
- Panel ve kamera iki deneyde ortak (`panel.css`, `stage.js`).

- 4 · Sonuç (`result.js`): sonuç tamamlanınca bir kez `experiment:done`, panelde "Hocaya Anlat →" ile `teacher:open { experimentId, result }`. Yerçekimi: Dünya ve Mars ölçülünce; `planet: "mars"`, `g` Mars'ınki, `measurements: { height, fallTime, earthTime, earthG, marsTime, marsG }`, `graphData` stroboskop noktaları ("Dünya", "Mars"). Tüy-gulle: vakum bırakışı bitince; `planet: "vacuum"`, `measurements: { height, ballTime, featherTime, airBallTime, airFeatherTime, airPressure }`, `graphData` yükseklik-zaman ("Hava · top", "Hava · tüy", "Vakum · ikisi"). Ders sürerken hocaya geçilirse Can susar. `/dev/teacher`'da gerçek sonuçla denendi.
- 5 · Yerçekimsiz gösterim: vakum deneyinden sonra tüy-gulle panelinde "Yerçekimini Kapat · g = 0". Öğrenci `gravity: 0` ile süzülür (yerinde kalır, aynı yöne bakar; cam tüplerin içinden geçemez). Bırakılan top ve tüy tepede kalır, kronometre işler ama ölçüm kaydedilmez. "Yerçekimini Aç" deyince cisimler bulundukları yerden düşer. Mars'a gidince veya sahneden çıkınca yerçekimi geri gelir.
- 6 · Kısa tekrar (sahnede, 3B): `scene:goto { to: "physics-lab", params: { retry: experimentId } }` gelince deney kendiliğinden yapılır, sonunda "Hocaya Anlat" hazır olur. Tüy-gulle: malzemeler tüplerde, Oda B önceden vakum, iki tüp birlikte bırakılır (ışınlanma dahil ~12 s). Yerçekimi: Dünya'da bırak → Mars'a ışınlan → bırak (~10 s). Sahneden çıkılırsa yarıda durur.
- Yerçekimi de Can'la: sol yan masada "Yerçekimi deneyine Can'la başla" (E). Can kronometreyi ve demir topu getirtir, paneli açar; Dünya → Mars → sonuç boyunca `gravity-…` repliklerini söyler, sonunda "Hocaya Anlat". Can öğrenciyle Mars'a da gelir. Tüpe doğrudan yürüyen eskisi gibi hemen ölçer (tarayıcı testi bu yolu kullanıyor). İki ders aynı anda başlamaz.
- Jüri notları (JURI.md, Ahmet 1–2): panel `max-height: calc(100vh - 120px)`; alt düğmeler (Mars/Laboratuvara Dön, Hocaya Anlat, Deneyden Çık) panelin altına yapışık, içerik kayarken hep görünür. Formülün altında "Varsayım: ilk hızsız, hava direnci yok".
- İmza an (Issue #4, 1–4):
  - Dünya hayaleti yarışı: Mars'ta bırakınca yanında yarı saydam mavi Dünya topu da düşer (`heightAt(…, GRAVITY.earth, t)`). 1,429 s'de zaman 2,5 s donar: Dünya topu yerde, Mars topu 6,2 m'de. `sfx('freeze')` ve "Dünya bitti. Mars hâlâ havada." başlığı. Yarışta iki topun etrafında halka var (Dünya mavi, Mars turuncu), Mars'ta stroboskop izi de turuncu.
  - Düşüş kamerası (`stage.follow`, `stage.shake`): kamera topu (yarışta iki topu, donmada yerden Mars topuna kadar) izler, görüş açısı 62 → 45. Son 2 m'de zaman 0,2 hızla akar; kronometre fizik süresini gösterir, üst bantta canlı süre ve "5× yavaş". İnişte kısa sarsıntı. `calm()` doğruysa ağır çekim ve sarsıntı yok.
  - Sinema modu: bırakınca `hud.cinema(true)`, inişten 0,9 s sonra kapanır. Panel kapatılırsa hemen kapanır.
  - Sesler: bırakma, üst ve alt kapı, düşüş (ağır çekim dahil gerçek süre kadar), çarpma.
  - Süreler: Dünya'da bırakış ~2,0 s, Mars'ta ~4,7 s (2,5 s donma dahil).
- Mars ışığı (Issue #4, 5; `mars.js`): ufuktan tepeye koyulaşan gökyüzü kubbesi (sis rengi ufukla aynı, uzak tepeler göğe karışır), deney görünümünde tüpün solunda alçak güneş, çevresinde hafif mavi hale. Güneş alçaktan vurduğu için kayaların gölgeleri kameraya doğru uzanır (gölge haritası 2048). Zemin dokusu kare benekler yerine yumuşak lekeler; geniş ölçekte renk dalgalanması tekrarı kırar.
- Panel renkleri aydınlık temaya uyarlandı (sabit renk yok, `color-mix` ile tema değişkenleri); "Mars'a Işınlan" yazısı beyaz.

**Sıradaki**
1. Yerçekimi ve tüy-gülleyi de yeni tasarıma geçirmek (aynı yönlendirici, `play: 'gravity' | 'feather-ball'`); AHMET.md'de görev olarak yok, ekip karar versin
2. Demo bilgisayarında üç yeni deneyi baştan sona prova

**Elektrik devresi yeni tasarımda** (`circuit`, `src/physics/circuit-lab.js`, parçalar `circuit-parts.js`): Miraç'ın `labpad`, `ask`, `hand`, `kit`, `lab-room` parçalarıyla birinci şahıs laboratuvar. `physics-lab` artık yönlendirici: `params.play` veya `params.retry` `circuit` ise (dev'de `/dev/physics?play=circuit`) yeni sahne açılır, yoksa eski salon (yerçekimi, tüy-gülle, tarayıcı testi) aynen çalışır. Eski salondaki devre masası ve `electric.js` kaldırıldı. Akış: tanıtım (duvar ekranında devre şeması) → tahmin + neden → devre kur (pil, anahtar, kablo, ampul; eldivenli el taşır) → anahtarı kapat, "Neden yandı?" → ampermetre ampulden önce ve sonra (aynı) → akım/enerji soruları → anahtarı aç, "Neden söndü?" → diğer iki pil, V–I sorusu → kısa devre tahmini, sigorta atar, "Sigorta neden attı?" → ampul geri, sigorta değişir → Evde dene (folyo devresi) → bitiş: "Can'ı ikna et" (`teacher:open`), "Deneylere dön", "Tekrar yap". `experiment:done` sonucu eskisiyle aynı biçimde (`{voltage, resistance, current, currentAfter}`, I–V noktaları). Baştan sona tarayıcıda oynandı. Kataloğa eklenecek satır Miraç'ta (aşağıda). Tanıtımda hikâye var (el feneri firması), "Neden?" sorularının şıkları her seferinde karışık sırada.
Parçalar okul elektrik setine göre modellendi (`circuit-parts.js`): pil yuvasında kalem piller (1,5 / 3 / 4,5 V için bir, iki, üç pil, kırmızı + ve siyah − uç), cam ampul (sarmal tel, pirinç duy, iki vida), tahta tabanlı bıçaklı anahtar, ibreli ampermetre (0–0,5 A kadran, ibre yaylanarak gider, köşede değer penceresi), timsah uçlu kırmızı kablolar, tutucuda cam sigorta (atınca tel kopar, cam kararır). Parçalar tahtaya göre 1,3 kat çizilir; etiketler parçaların örtmediği halkanın içinde.

**Yay ve kütle yeni tasarımda** (`spring`, `src/physics/spring-lab.js`, `/dev/physics?play=spring`): k = 20 N/m yay, stant, cm cetveli, kırmızı uzama çizgisi, stanta takılı kronometre (süre ve salınım sayacı). Hikâye: oyuncak firmasının zıplayan bebeği. Akış: tahmin + neden → 100, 200, 400 g'ı eliyle as (uzama x = m·g/k: 4,9 / 9,8 / 19,6 cm), 3 cm çek-bırak, Başlat/Durdur ile 10 salınım (gerçeğin %10'u içinde değilse "erken/geç durdurdun" der) → "Neden yavaş?", "Kaç katı?" (√4 = 2), "Uzama" → 6 cm çek, periyot aynı, "Neden değişmedi?" → Ay yerçekimi (uzama 3,2 cm, periyot aynı), "Ay'da ne değişti?" → Evde dene (lastik ve poşetle salınım). Tarayıcıda ölçülen: 0,447 / 0,650 / 0,891 s (formül 0,444 / 0,628 / 0,889). Sonuç `springResult()`: `measurements { springConstant, masses, stretches, tenOscillations, periods, expectedPeriods, wideAmplitude, wideAmplitudePeriod, moonG, moonStretch, moonPeriod }`, `graphData` kütle (g)–periyot.

**Yıldırım kafesi yeni tasarımda** (`faraday`, `src/physics/faraday-lab.js`, `/dev/physics?play=faraday`): PR 10'daki kafes, kule, küre, şimşek (kırık çizgi, bloom, en çok 3 parlama/s, `calm()`'da 1) ve 480 kV/m fiziği tezgâha 0,15 ölçekte model olarak kondu; oda kararır, kamera sarsılır, kafes ve toprak kablosu parlar. Kontrol kutusunda kol ve sensör ekranı. Hikâye: "Lastiklerimiz sizi yıldırımdan korur" diyen otomobil reklamı. Turlar: plastik kabin (kırmızı, "Neden kırmızı?") → el kabini kaldırıp lastikli metal kafesi koyar (yeşil, köşeden plakaya kıvılcım, "Kıvılcım nereden geçti?") → el lastikleri söker (yeşil, "Koruyan ne?") → el metal oyuncak arabayı koyar (yeşil, "Arabada neden güvendesin?") → Evde dene (telefonu folyoya sar, ara). Sonuç `faradayResult()` PR 9'daki adlarla: `plasticField`, `tyreField`, `cageField`, ek `carField`. PR 10 artık gerekmiyor, kapatılabilir.

**Önce konu, sonra deney (fizik):** üç deney de Miraç'ın `teach` / `remind` parçasını (`src/chem/lesson.js`) kullanır. Konular `src/physics/lessons.js` içinde, resimler kodla çizilmiş SVG: `CIRCUIT_LESSON` (kapalı devre, akım, enerji, Ohm ve sigorta), `SPRING_LESSON` (yay kuvveti, salınım, eylemsizlik, ağırlık ve kütle), `FARADAY_LESSON` (yıldırım, iletken ve yalıtkan, Faraday kafesi, topraklama). Duvar slaytlarından (hikâye, düzenek, güvenlik) sonra açılır; yanlış cevapta ilgili resim "Konuyu hatırla" ile gelir.
**Yeni görevler bitti (19 Ara gece):**
- Üç deney de yeni odada (`createLabRoom`): açılışta kamera pencereden duvar ekranına kayar, ekranda görev brifingi (`drawBriefing`: devrede el feneri firması, yayda oyuncak firması, kafeste otomobil reklamı). Ekrana veya pencereye tıklayınca kamera oraya gider, "← Masaya dön" ile döner (`createStations`). Brifingten sonra ekranda deneyin kendi şeması çıkar.
- Defterim: tablette Miraç'ın eklediği `journal` (`circuit`, `spring`, `faraday`); bitişte `pad.finish()` ile Defterim'e "tamamlandı", puan, süre ve sınav sonucu yazılıyor.
- Sınav bağlandı: Evde dene'den sonra, `finish()`'ten önce `examSection(pad, ask, TESTS.circuit | spring | faraday, say)`. Sorular Miraç'ın (`src/chem/exam.js`); sahnelerdeki `ask` doğru şıkkı 0 sayıyor ve ilk seçilenin asıl sırasını döndürüyor.
- Tarayıcı testi: "Mars'a Işınlan" adımında top inince satır geliyor ama panel yakın çekim (`.cinema`) yüzünden ekranın dışında kalıyordu; yavaş bilgisayarda tıklama hiç tutmuyordu. Test artık `.cinema` kalkana kadar bekliyor (`test/browser.mjs`, görev 2 gereği).
- Üç deney baştan sona tarayıcıda oynandı: sınav, `experiment:done` ve Defterim kaydı üçünde de geldi, konsolda hata yok.
- **Hikâye (Labster düzeni):** film Miraç'ın kararıyla çıktı; hikâye duvar ekranı brifinginde (`MISSION.goal`), Can'ın ilk tanıtım cümlesinde ve müzikte görev kartında. Beşi de Labster'ın açılışlarına göre yazıldı (Basic Electricity, Electrical Resistance, Springs and Masses): 1) gerçek bir sorun, 2) bunu çözmek için bilinmesi gereken bilim, 3) görev ve "…yapabilecek misin?" sorusu. Konu katalogdaki `story` ile aynı. Üç brifing 1280×720'de ekrana sığıyor.
- Ana sayfadan oynandı (1280×720, yanlış cevaplarla, H ile çıkıp yeniden girerek): devre, yay ve yıldırım kafesi sorunsuz, H sonrası kâğıt açık kalmıyor, yeniden girişte ders baştan başlıyor. Gitar akorttan sona oynandı, "%NaN" yok.
- Deney raporu (görev 5): raporun grafik kodu (`graphOf`) beş deneyin gerçek tablosuyla çalıştırıldı. Yıldırım kafesi (kabin başına sütun), piyano (nota başına sütun) ve yay (kütle–periyot) doğru.
- Miraç için, `src/chem/report-data.js`:
  - `circuit`: `graph: { x: 0, y: 1 }` grafik çizmiyor. "Ampulden önce" yalnız ilk pilde ölçülüyor (diğerlerinde "–"), tek nokta kalıyor. Öneri: `graph: { x: 0, y: 2 }` ("Ampulden sonra" üç pilde de dolu: 1,5 V → 0,15 A, 3 V → 0,30 A, 4,5 V → 0,45 A, düz çizgi).
  - `'guitar-lab'`: `graph: { x: 0, y: 3 }` 65 cm'de akort satırlarını (60, 80, 66, 73 N) üst üste koyuyor; tel boyu–frekans grafiğinde 65 cm'de dikey bir nokta yığını çıkıyor. Öneri: `graph: { x: 0, y: 3, rows: row => row[1] === '60,0 N' }` (yalnız boyun değiştiği satırlar: 65 → 299, 48,7 → 398, 32,5 → 596 Hz).
- Miraç için: 1280×720'de 5 şıklı sınav sorusunda son şık kartın altında kalıyor; kart kayıyor (`.pd-page` `overflow: auto`) ama kaydırılacağı belli değil.
3. Demo bilgisayarında sesli prova: imza an sahnede, salonun arkasından okunuyor mu?

**Ekibe not**
- Miraç için: yeni sahneler `physics-lab` içinde, katalog `{ to: 'physics-lab' }` ile açar. Kimlikler `circuit`, `spring`, `faraday`; son ikisi `EXPERIMENTS` içinde yok (`src/core/contracts.js`), kataloğa eklerken oraya da yazılmalı. Kapak görselleri de gerekiyor.
- Akın için: `src/teacher/concepts.js` içinde `GUIDES.spring` ve `GUIDES.faraday` yok; olmadıkça bitiş ekranında "Can'ı ikna et" düğmesi çıkmıyor (devrede var). Sonuç alanları yukarıda.
- Miraç için: devreyi açmak için `src/hub/experiments.js` CHOICES'a `{ id: EXPERIMENTS.circuit, to: 'physics-lab', subject: 'Fizik', ... claim: 'Akım ampulde harcanır!' }` satırı ve bir kapak görseli yeter; hub zaten `params: { play: id }` gönderiyor.
- Akın için: hoca tablosu yalnız `fallTime`'ı gösteriyor; yerçekiminde `earthTime`/`earthG` da geliyor, Dünya satırı eklenebilir. Grafikte uzun etiketler sol kenardan taşabiliyor (etiket çizgi ucunun soluna yazılıyor).
- PR #2 (madde 3–6, Can'lı yerçekimi) birleşti; imza an ve Mars ışığı PR #8'de.
- Miraç için: `npm run test:browser` şu an temiz `main`'de de (f05072d) `test/browser.mjs:186`'da düşüyor: `/dev/physics`'te tıklama sonrası `pointerLockElement` 30 s'de gelmiyor. Önceki adımlar (Dünya ve Mars ölçümü dahil) geçiyor. "Esc'den sonra fareyi bırak" değişikliğiyle ilgili olabilir.
- Miraç için: oyuncunun varış ışığı yalnız `player.update` içinde söner. Sahne paneli açıkken `player.update` çağrılmadığından, ışınlandıktan sonraki 1,7 s içinde panel açılırsa ışık donup kalır (Mars'a geçişte tüpün önüne taşınır). Kısa tekrar bu yüzden açılmadan önce 1,9 s bekliyor. Kalıcı çözüm `arrival` yaşının `player.update` dışında da ilerlemesi olabilir.
- Miraç için: `main`'deki yeni "Profilim" düğmesiyle üst çubuk dar ekranda sıkışıyor (adımlar iki-üç satıra kırılıyor).
- `test/browser.mjs` bu dalda geçiyor; 4 denemenin birinde `/dev/physics` fare kilidi adımında (satır 148) zaman aşımı oldu, tekrarında geçti.
- Miraç için: `speakLocally` içinde konuşma `onstart` gelmeden `onend` verirse (ses çıkışı olmayan tarayıcıda oluyor) altyazı hemen kapanıyor. En az okuma süresi kadar beklemek iyi olabilir.
- Öğrencinin tahmini sonuçla gönderilmiyor; istenirse alan adına ekip karar versin.

**Işığın kırılması** (`refraction`, sahne `optics-lab`, `src/physics/refraction.js`, fizik `optics.js`, denetim `node src/physics/optics.test.mjs`): Ahmet'in isteğiyle Claude'un açtığı ayrı dal `modul-b-isik-kirilmasi`. Kırılma ve Fresnel hesabı Ray Optics Simulation'dan (Apache-2.0, CREDITS.md). Akış: hikâye (havuz kurtarma ekibi) → tahmin → lazeri aç, süt damlat, açıyı değiştir, dik tut → iki "Neden?" → 3 açıda ölç, zeytinyağına geç (oran 1,33 / 1,47) → iki "Neden?" → su altı lamba, tam yansıma (48,8°) → "Neden?" → dipteki parayı vur → Can'ı ikna → Evde dene (kaybolan bozuk para). Katalogda Fizik altında; `main.js`, `contracts.js`, `hub/experiments.js` içine birer satır eklendi. Tarayıcıda henüz oynanmadı.

**Müzik: piyano ve gitar** (iki ayrı deney: `piano` sahne `piano-lab`, `guitar` sahne `guitar-lab`; ikisi de `src/physics/music-lab.js`, fizik `music.js`, denetim `node src/physics/music.test.mjs`): Ahmet'in isteğiyle Claude'un açtığı ayrı dal `modul-b-muzik-salonu`, taslak PR 17. Sesler gerçek kayıt: piyano VSCO 2 CE (CC0), gitar Iowa MIS (kısıtsız); tonejs-instruments deposundaki düzenlenmiş kayıtlardan (CC BY 3.0) kırpılmış 18 mp3, 650 KB, `src/physics/sounds`. Frekans ölçer gerçek sesi dinler (PitchDetect'ten uyarlanan otokorelasyon, MIT). Klavye kısayolları uygulamanınkilerle çakışmaz: piyano beyaz Q…O, siyah 2 3 5 6 7 9; gitar telleri Z…N. **Piyano: oktavın sırrı:** serbest çal → hikâye (koro La'dan başlayıp oktav çıkacak) → tahmin (Can: "Her tuşta aynı hertz eklenir!") → Do4, Mi4, Sol4, Do5 ölç → "Neden?" → La4/La5 → "Neden?" → Do4/Do♯4 ve La4/La♯4 yarım ses → "Neden?" → Can'ı ikna → 4 soruluk sınav (`examSection`) → Evde dene (bardak ksilofonu). **Gitar: telin sesi:** serbest çal → hikâye (akortsuz gitar) → tahmin (Can: "Sert vurursan ses incelir!") → hafif/sert vuruş → "Neden?" → 5. ve 12. perde → "Neden?" → burguyla 330 Hz'e akort, 6. tel → iki "Neden?" → Can'ı ikna → 4 soruluk sınav → Evde dene (lastik bant gitarı). Katalogda yeni "Müzik" başlığında iki kart; `main.js`, `contracts.js`, `hub/experiments.js` içine satır eklendi (kapaklar `choose-piano.webp`, `choose-guitar.webp`, PIL ile çizildi). Tarayıcıda henüz oynanmadı.

**Kaldığın yerden devam (Issue 29, dal `modul-b-devam`):** beş deneyde (devre, yay, yıldırım kafesi, ışığın kırılması, piyano ve gitar) Defterim'de yarım sayfa varsa görev kartında "Tekrar hoş geldin" ve `pad.choose('Kaldığın yerden devam et', 'Baştan başla')`. Devamda `pad.resume`, tahmin `save(<id>, { guess })` ile defterden, düzenek o adımın başındaki gibi animasyonsuz kurulur (devrede parçalar yuvada, yayda son asılan kütle kancada, kafeste kabin yerinde, kırılmada sütlü su, gitarda gevşek ya da akortlu tel). Kayıt yarımsa (yayda üç kütle ölçülmemişse) en yakın güvenli adımdan başlar.
- Miraç için (`src/chem/labpad.js`, dokunmadım): `resume()` tablo satırlarını ilk hücreyle anahtarlıyor, `record()` ise deneyin kendi anahtarıyla; yeni ölçüm eski satırı değiştirmek yerine ikinci satır açıyordu. Fizik sahneleri bu yüzden `resume({ ...saved, rows: [] })` deyip satırları kendi anahtarlarıyla `record` ediyor. Ayrıca `resume()` `guessed`'i açmıyor; devamdan sonra "tahmin" başlıklı ilk açık soru raporun hipotezini ezip sınav ve özeti siliyor. Devre ve yayda sonraki tahmin sorularının başlığı devamda "Sence ne olur?" yapıldı. `resume()` içinde `guessed = Boolean(page.hypothesis)` bunu herkes için çözer.

## Akın (Can ile sohbet)

- [x] Ana sayfadaki "Başka bir deney seç" çubuklarında seçili deneyin çubuğu tamamen renkli; eskiden sayaç gibi doluyor, fare üstündeyken ucunda kalıyordu.

- [x] Ortak alt bilgiden etkinlik ve altyapı metni kaldırıldı.

- [x] Koyu Dünya açılışı, diğer bölümlerde açık mavi tema ve 11 deney için yeni kapak görselleri.

- [x] Tam ekran Dünya üzerinde Lizbon, İstanbul, Taşkent, Kano ve Cibuti deney kartları. Kaydırınca menü açılır. Can örneği ve sekmeli deney adımları haritanın altında yer alır.

- [x] Ortak lacivert ve mavi arayüz, yörüngedeki beş kartta çevrimdışı oynayan 3B videolar.

- [x] Ana sayfada sürüklenebilir 3B Dünya ve arkasından geçen beş animasyonlu deney kartı çalışıyor. Çevrimdışı arayüz, hesap ve birim testleri geçti.

**19 Aralık · Sunum arayüzü** — Açılış sahnesi, Dünya, optik masa ve cam kaplar, katalog ve panel güncellendi. Chrome 1920×1080 üzerinde tanıtım → katalog → uydu deneyi → H → ana sayfa akışı geçti. Çevrimdışı etkileşim testi için `npm run test:interface` kullanın. Bu çalışma ağacını diğer sunuculardan ayırmak için PowerShell’de `$env:PORT='4186'` ve ardından `npm start` çalıştırılabilir.

**19 Aralık · Web arayüzü** — [Devir listesi](AKIN_ARAYUZ.md) güncellendi. Çevrimdışı katalog, deneye giriş ve dönüş, öğrenci hesabı, öğretmen ve veli özeti Chrome’da denendi. Hesap akışı için `npm run test:site`, birim testleri için `npm test`. Ana sayfada Can’ın kadrajı ve hologramın saydamlığı düzeltildi. Yay deneyinde Can artık kütle, uzama ve periyodu karşılaştırıyor. Google girişi, gerçek e-posta ve canlı model denenmedi.

Son güncelleme: 19 Aralık 2026

**Bitti**
- **Test çöz** (`/test`, issue 76): Fizik, Kimya, Biyoloji, Uzay için 8 soruluk test (`src/web/quiz.js`, `quiz-bank.js`). `/test?konu=Fizik` konuyu, `/test?deney=orbit` yalnız o deneyin sorularını açar; deney sonundaki düğme bunu kullanabilir. Sorular `exam.js`, `study-data.js` ve `src/bio/exam.js` içinden okunur.
- Yeni ana sayfa ve koyu site teması, dal `claude/chatgpt-interface-design-af409b` (PR 18'in üstüne kurulu, `main` birleştirildi): Dünya'dan İstanbul'a inen kaydırma sahnesi, su tankında ışık deneyi, büyük deney kapakları. Ayrıntı: [AKIN_ARAYUZ.md](AKIN_ARAYUZ.md)
- **Fotosentez laboratuvarı** (`src/bio/photosynthesis.js`, sahne `plant-lab`, kimlik `photosynthesis`) katalogda: tahmin → düzeneği kur → lambayı yaklaştırıp kabarcık say → artış neden durdu → karbonat → karanlık → sınav → Evde dene → Can'ı ikna. Sayılar örnek modeldir (`leaf.js`). Can tarafı, deney raporu ve "Kaldığın yerden devam et" hazır.
- Üç biyoloji deneyinin sonunda üç soruluk sınav (`examOf`, `src/chem/exam.js`): `src/bio/exam.js` içindeki ilk iki soru ve varsa çıkmış ÖSYM sorusu. Fotosentezde çıkmış soru yok, üçü de bizim.
- **Miraç'a:** `src/chem/study-data.js` içinde `plant-lab` yok, çünkü Magenta seçkisinde fotosentez sorusu yok. Soru kimlikleri gelince fotosentez de çalışma planına ve Maarif becerilerine girer.
- **Önce ve şimdi** (İlerlemem sayfası, `src/web/first.js`): öğrencinin ilk tahmini ile Can'ı ikna eden kendi cümlesi yan yana. Can penceresi (`src/teacher/index.js`) ikna eden cümleleri Defterim'e `proof` olarak yazar, rapora da girer. Yeni deneyin sorusu `first-questions.js` içine eklenir.
- **Biyoçeşitlilik yenilendi** (`src/bio/diorama.js`, `biodiversity.js`): toprak katmanlı üç bölge, çimen, gölet, kristal, orman, gece ışığı ve gerçek fotokapan. Öğrenci her bölgede türleri kendi bulup tıklıyor; "Başka tür yok" erken basılırsa eksik tür parlıyor, ikinci basışta kapan sayıyı veriyor. İndeks önce "100 kez iki canlı seç" ile görülüyor (`meet()`, `survey.js`), sonra formülle.
- **Fotosentez yenilendi** (`aquarium.js`, `photosynthesis.js`): su bitkisi, çakıl, ölçekli bardak; lamba 3B'de cetvel boyunca sürükleniyor (`bench.slide`); ilk dakikayı öğrenci gözle sayıyor, sayaçla karşılaştırılıyor.
- Hücre bölünmesinde öğrenci sayımdan önce üç hücrenin evresini kendisi adlandırıyor (`classify()`, `division.js`).
- **Biyoloji deneyleri kolaylaştı** (issue 76): öğrenci 20 saniye durursa ya da iki kez yanılırsa Can ne yapacağını açıkça söyler ve yeri gösterir (`src/bio/bench.js`, `bench.help`). Beklemeler kısaldı.
- Üç biyoloji deneyi de öteki deneyler gibi duvar ekranındaki görevle açılıyor (`mission`, `bench.js`).
- Issue 49: üç biyoloji deneyi 1366×768'de baştan sona oynandı, site sayfaları 1366 ve 375 px'te gezildi. Kapananlar: mikroskobu örten ve yanlış bilgi veren "nasıl gezilir?" kartı, fotosentezde boşa çalışan "Formüller ve test" düğmesi, Deneylerim sekmelerinin 375 px'te taşması, iki uyarı sayfasında eksik başlık.
- **Miraç'a (Issue 49):** biyoloji deneylerinde Can'ın kayıtlı sesi yok. Defterim penceresi (`src/core/journal.js`) fotosentezde de "Formüller ve test" düğmesini gösteriyor, düğme bir şey açmıyor.
- Hücre bölünmesi ve biyoçeşitlilikte "Kaldığın yerden devam et" (Issue 30): her adımın başından, puan ve tabloyla sürer (`comeBack()` `src/bio/bench.js` içinde). Test: `node src/bio/resume.test.mjs`
- **Can kısa cevapları da sayıyor** (issue 76): biyolojide “kabarcıklar oksijen”, “uzun sürüyor”, “mayozda 4” gibi bir iki sözcüklük doğru cevaplar, Can o kavramı sorduysa kota bitince de geçer (`src/teacher/concepts.js`). Can’ın kendi cümlesini geri yazmak sayılmaz.
- Demo öğrenci, öğretmen ve veli girişi; klasörlü çalışma alanı (girişte ve üst çubukta Panelim açılır; öğrenci, öğretmen ve velide aynı düzen), dersler ve Maarif becerileri, açık tema (koyu tema üst çubukta seçenek). Öğretmen sınıfa deney verebilir. Seviye testi, plan ve test sonuçları hesaba kaydedilir. Ayrıntı: [AKIN_ARAYUZ.md](AKIN_ARAYUZ.md)
- Yeni Kâşif: Gemini çizimlerinden (ön, yan, arka) Blender ile kurulan iskeletli model; duruş, yürüme, koşma, önlüklü hâli ve yeni portre. Araçlar ve tarifler `docs/design/characters-v2/`
- Can'ı ikna ekranı yeni tasarımla: `labpad` ile aynı adım çubuğu (yüzde, kanıtlanan kavramların payıdır), beyaz kartlar, mavi düğmeler. Sıradaki eksik kavramın rozeti mavi çerçevelidir.
- Eksik neden akışı: öğrenci konuyla ilgili ama eksik ya da yanlış bir şey söylerse Can özetler, "Hadi tekrar dene!" der ve başka bir örnek sorar (demir çivi, rubidyum, mıknatıs). Örneğe verilen doğru cevap da kavramı kanıtlar. Özet ve örnek `concepts.js` içindeki `recap` ve `example` alanlarıdır; şimdilik yalnız `alkali` için yazıldı, öteki deneyler eski ipuçlarını kullanır.
- Kimya deneyi katalogdan başlanıp oynandı, sonunda Can ikna edilip soruya geçildi.
- **Hücre bölünmesi laboratuvarı** (`src/bio/division.js`, sahne `bio-lab`, kimlik `division`): hikaye → konu anlatımı → tahmin → preparatı mikroskoba koy ve netleştir → dört evreyi hücreye tıklayarak bul → 72 hücreyi say → 24 saatlik döngüyü izle → paklitakselli kökle karşılaştır → mitoz ve mayoz → Evde dene → Can'ı ikna.
- **Biyoçeşitlilik laboratuvarı** (`src/bio/biodiversity.js`, sahne `field-lab`, kimlik `biodiversity`): kurgu gezegenin üç bölgesi masada. Fotokapanları kur → gece canlılar parlar → iki yollu tanı anahtarı → say → çeşitlilik indeksi → sıfır ne demek, ikinci gece → Evde dene → Can'ı ikna.
- İki laboratuvarın da Can tarafı hazır: yanlış iddia, 3 kavram (özet ve örnekle), 2 soru, 1 kart, 1 kısa soru, tekrar canlandırması. Geçici bir sayfada baştan sona oynandı. Sayılar örnek modeldir, ekranda da böyle yazar. `node src/bio/cells.test.mjs` ve `node src/bio/survey.test.mjs` sayıların formülle uyuştuğunu denetler.
- İki laboratuvar da "Defterim"e yazılır (`journal`, kimlikler `bio-lab` ve `field-lab`). Yarıda bırakılan deney baştan başlar.
- Yeni biyoloji deneyi için ortak masa `src/bio/bench.js`: oda, eller, tablet, fare, konu anlatımı ve sorular hazır gelir.
- Demir çivi örneği "sıralama" kavramını kendisi kanıtlıyordu; sorusu değişti.
- Yazılı sohbet ve model bağlantısı (`src/teacher/server/handler.mjs`); kararı kod verir (`judge.js`, `concepts.js`)
- Anahtar, sunucu veya internet yokken hazır cevaplar; offline dosyada da tüm akış biter
- Sesli sohbet: tek tıkla (veya boşlukla) başlar, susunca gönderir, Can cevaplayınca yeniden dinler; canlı yazı, gerçek mikrofon dalgası, Can'ın sesi (`mic.js`)
- Soru, cevabı anlatma, yanlışta kısa tekrar, kanıt kartı (`questions.js`, `replay.js`, `card.js`)
- Açık tema: Can'ın pencereleri ortak renk değişkenlerini kullanır
- Üç deney (yerçekimi, tüy ve gülle, elektrik devresi) için 4'er soru ve 1'er kart. Önce AYT tarzı, beş şıklı sorular gelir. Bunları biz yazdık; MEB'in çıkmış sorular kitabından yalnızca soru biçimi örnek alındı, metin kopyalanmadı.
- Deney sırasında kısa soru balonu (`quick-question.js`)
- Can'ın duyguları: şüpheli, utanmış, ikna olunca dönüş ve konfeti (`can-view.js`)
- Fareyle veya ok tuşlarıyla dönen 3B kanıt kartı; kart deftere uçar (`card.js`)
- Laboratuvar Defteri: kartlar, ölçümler ve grafikler (`notebook.js`)
- Kendi deneyin: öğrenci sorar, Can önce tahmin ister, sonra hesabı anlatır (`whatif.js`)
- Ahmet'in gerçek sonuçları: tabloda Dünya ve havadaki süreler de var; grafik adları üstteki satırda durur, taşmaz. Yerçekimi deneyi oynanıp "Hocaya Anlat" ile kanıt kartına kadar denendi. Tüy deneyi `result.js` çıktısıyla denendi, sahnede oynanmadı.
- Jüri notları (`docs/JURI.md`): öğrenci balonu mavi üstüne beyaz, "Yükseklik (m)" y ekseninin yanında, sesli sohbet düğmesinde mikrofon simgesi, Dünya ve Mars (tüy deneyinde hava var ve hava yok) yan yana
- Can'ın sahnesi: ikna ve kendi deneyin ekranlarında pencerenin sol yarısı Can'dır; soru, tekrar ve kart ekranlarında sohbetin üstüne geçer. Konuşurken öne eğilir (`can-view.js`)
- İkna anı: yeni kanıtlanan kavramın rozeti parlar. Hepsi tamamlanınca `sfx('freeze')`, ışıklar kısılır, Can turuncudan yeşile aşağıdan yukarı döner, sonra `sfx('win')`. Aynı an sorunun açıklaması kabul edilince de olur; kart oradan sonra gelir.
- İkna anında kanıtlanan bütün rozetler sırayla, her biri kendi sesiyle yanar; Can yeşile dönünce ekranı konfeti kaplar (`convince`, `showProofs`)
- Uydu oyununun gerçek ölçüm adları okunur: `speed`, `circleSpeed`, `escapeSpeed`, `period` (PR #9'da yazan `orbitSpeed` artık yok)
- Sunum metni ([DEMO.md](DEMO.md)) eskidi: kaldırılan istasyon salonunu anlatıyor, katalog girişine göre yeniden yazılacak.
- Yerel model (`handler.mjs`): yazılı kuralların tanıdığı doğru cevap modeli beklemeden hemen kabul edilir. Model yalnız geri kalanına cevap verir; 11 s içinde bitiremezse, cevabı ele verirse ya da erken ikna olursa hazır cevap kullanılır. "dahaaz", "düşüyo" gibi yazımlar tanınır.
- Qwen denemesi (15 öğrenci cümlesi, RTX 3050 4 GB): kanıtların hepsi doğru sayıldı. Modele giden 10 cümlede cevap 7-11 s sürdü, 2'si süreyi aştı ve 5'inde daha hazır cevap kullanıldı. Daha güçlü bir bilgisayar ya da gerçek anahtar daha canlı konuşturur. `gemma3:4b` de denendi, sık sık süreyi aştı.
- Yarım: Can'ın sesi seçilmedi: `src/core/speech.js` ortak kod olduğu için Miraç'ın onayı gerekiyor.
- Büyük kıyas: iki önemli sayı grafiğin üstünde büyük yazıyla durur (Dünya 1,43 s, Mars 2,33 s)
- Yeni üç deneyin Can tarafı: `faraday` (yıldırım kafesi), `orbit` (uydu), `alkali` (suda metaller). Her biri için yanlış iddia, 3 kavram, 2 soru, 1 kart, deney sırasında 1 kısa soru ve kısa tekrar canlandırması. Sahneler hazır olmadığı için elle yazılmış örnek sonuçlarla baştan sona denendi. Molekül ve fotosentez kaldırıldı.
- Can kısa cevabı son sözüyle birlikte okur: g'yi sorduysa "mars düşük dünya yüksek" veya "Mars 3,7 Dünya 9,8" kabul edilir. Aynı ipucu art arda gelmez.
- Görsel denemeler (Blender ve Gemini): yerçekimi kartının resmi ve dönen madalyası, elektrik devresi tekrarındaki düzenek (`src/teacher/art`)
- "Laboratuvarda tekrar et": yanlış cevaptan sonra `scene:goto { to: "physics-lab", params: { retry } }` gönderir. "Hocaya Anlat" ile dönünce öğrenci aynı soruya devam eder. Can'ın penceresindeki canlandırma da kalır.

**Miraç için**
- Ortak kodda iki hata, bütün deneyleri etkiler. Biyolojide `src/bio/bench.js` içinde çözüldü, ortak dosyalara dokunulmadı: (1) konu anlatımı penceresi (`src/chem/lesson.js`) açıkken "Deneyler" düğmesi ve H çalışmıyor, deneyden çıkılamıyor; (2) "Can'a sor" kutusuna ya da "Evde dene" notuna "h" yazınca deney kapanıyor (`src/core/app.js`, H tuşu dinleyicisi).
- İki biyoloji laboratuvarı henüz katalogda yok. Gerekenler: `main.js` içinde `'bio-lab': createDivisionScene` ve `'field-lab': createBiodiversityScene`; `contracts.js` içinde `field-lab` sahne adı ve `division`, `biodiversity` kimlikleri; `experiments.js` içinde iki satır (ders: Biyoloji); istenirse `/dev/bio` sayfası.

**Ahmet için**
- Laboratuvarda tekrar iki deney için de baştan sona denendi.
- Soru balonu: `const answer = await askQuick(ctx, { experimentId, questionId })`. Cevap `{ questionId, choice, text, correct }`, öğrenci geçerse `null` olur. `questionId` yazılmazsa deneyin ilk sorusu gelir.
- Soru kimlikleri: `gravity-mars-time`, `gravity-mass`, `feather-air`, `feather-vacuum`, `circuit-after-bulb`, `circuit-open`
- Devre deneyi `experimentId: 'circuit'` ile açılır. Ölçümler: `voltage`, `resistance`, `current`, `currentAfter`. Grafik: x gerilim, y akım.
- Yıldırım kafesi `experimentId: 'faraday'` ile açılır. Ölçümler isteğe bağlı: `plasticField`, `tyreField`, `cageField` (kabinin içindeki elektrik alanı, kV/m). Kısa soru: `faraday-no-tyres`.

**Miraç için**
- Kimya deneyinde Can'ın penceresi kapanınca bitiş sayfası geri gelmiyor; ekranda son sorunun eski kartı kalıyor (`finish`, `src/chem/index.js`). Öğrenci H ile kataloğa dönebiliyor.
- `orbit` ve `alkali` sahneleri `teacher:open { experimentId, result }` göndersin. Ölçümler isteğe bağlı; yoksa Can öğrencinin gördüklerini kanıt sayar. `planet: 'earth'`, `g: 9.8` yine gerekli.
  - `orbit`: `speed`, `circleSpeed`, `escapeSpeed` (km/s), `period` (dakika)
  - `alkali`: `lithiumTime`, `sodiumTime`, `potassiumTime` (saniye). Üç parça eşit büyüklükte olsun.
- Bu adlar `EXPERIMENTS` içinde yok; şimdilik `src/teacher/concepts.js` içindeki `TOPICS`'te duruyor. Sözleşmeye eklersen oradan alırım.
- Defter şu an yalnızca Can'ın penceresinden açılır. Üst çubuğa düğme istersen `openNotebook(ctx)` hazır.
- `SAMPLE_RESULTS` içinde devre örneği yok, bu yüzden `/dev/teacher` sayfasında devre düğmesi de yok.
- `npm run test:browser` Akın'ın bilgisayarında `/dev/physics` adımında fare kilidini beklerken düşüyor (`test/browser.mjs:177`). `/dev/teacher` adımı tek başına geçiyor.

**Sıradaki**
1. `.env` içine anahtar yazıp gerçek modelle denemek
2. Gerçek mikrofonla Türkçe konuşarak denemek
3. Görsel tarz beğenilirse öbür kartlara da resim
4. Yıldırım kafesi, uydu ve alkali sahneleri gelince gerçek sonuçlarla denemek

**Bilinen eksikler**
- Devre, yıldırım, uydu ve alkali deneylerinin yalnızca Can'ın penceresinde tekrarı var.
- Hazır cevaplar anahtar kelimeyle karar verir; alışılmadık doğru cümleleri kaçırabilir.

Denetim: `node src/teacher/teacher.test.mjs`
