# Ahmet: Fizik laboratuvarı (B modülü)

Bu dosya tek başına yeterlidir: kurulum, komut, yapılacaklar ve bitiş ölçütü burada.

## Yeni görevler (19 Aralık gece, Miraç): yalnız bu liste geçerli

Eski görevlerin bitti: devre, yay, yıldırım kafesi, piyano ve gitar `main`'de ve katalogda. Ellerine sağlık! Teslim 20 Aralık 12:00, **08:00'den sonra yeni özellik yok.** Önce `git pull origin main`.

**Ses kayıtları ve soru yazımı Miraç'ta, bunlara dokunma.** Sınav soruları hazır, sen yalnız deneye bağlayacaksın.

- [ ] **1. Üç deneyi baştan sona oyna:** devre, yay, yıldırım kafesi. Ana sayfadan gir, yanlış cevap da ver, H tuşuyla çık, yeniden gir. Takılan ya da üst üste binen her şeyi düzelt. Ekranı 1280×720 yapıp da bak.
- [x] **2. Sınavı bağla:** `pad.home(...)` bittikten sonra, `finish()` çağrısından önce `await stoppable(examSection(pad, ask, TESTS.circuit, say))` ekle (`TESTS.spring`, `TESTS.faraday`). Örnek: `src/physics/music-lab.js`. `ask` doğru seçeneği 0 sayar ve ilk seçilenin asıl sırasını döndürür; senin dosyandaki `ask` böyle değilse `music-lab.js`'tekini kullan. **Bitti:** üçünde `TESTS` ile; sınav Evde dene'den hemen önce (uydu ve müzikteki gibi), çünkü `pad.home()` kâğıdı açık kalıyor ve sınavın üstünü örtüyordu.
- [x] **3. Hikaye filmi:** devre, yay, yıldırım kafesi, piyano ve gitar da "görev çağrısı" filmiyle açılsın. Örnek: `src/planet/orbit-lab.js` içindeki `CALL` ve `await stoppable(film(CALL))` (`src/chem/film.js`). **Bitti:** beşinde de `film(CALLS.x)` (`src/physics/films.js`, görseller `src/physics/film/`). Ses yok, yalnız metin.
  - Film dersin en başında oynar: 3 sahne, her biri 1–2 kısa cümle, toplam 15–20 saniye; "Geç" ile kapanır.
  - Birisi yardım ister, sorun gerçek hayattan olur, son cümle öğrenciye görevi verir. Konu `src/hub/experiments.js` içindeki `story` ile aynı olsun.
  - Arayan kişi görünmez, yalnız adı yazar ("Köy Okulu · Müdür" gibi). Şiddet, korku ve yaralanma yok.
  - Görseller bilgisayardaki dosyalardan gelir (`src/assets/choose-*.webp` ya da kendi deneyinin ekran görüntüsü), uzak bağlantı yok.
  - Ses kaydı yapma, yalnız metni yaz; sesi Miraç ekler.
- [x] **4. Gitar:** akort adımını ve sonrasını sona kadar oyna. Ölçer, "%NaN" ve karışan piyano notaları düzeltildi (`docs/DURUM.md`); bozulan bir şey var mı bak. **Bitti:** akorttan sona oynandı (73 N’da 330 Hz, 6. tel 82 Hz); "%NaN" yok, sınav ve Defterim çalışıyor.
- [ ] **5. Deney raporu:** her deneyin sonunda "Deney raporu (PDF)" düğmesine bas, tablo ve grafik doğru mu bak. Yanlışsa `src/chem/report-data.js` içindeki satırı Miraç'a yaz.
- [x] **6. `/dev/physics` testi:** `ONLY=/dev/physics node test/browser.mjs` "Mars'a Işınlan" adımında takılıyordu; düzelt. **Bitti:** test, iniş sonrası yakın çekim bitene kadar bekliyor.
- [x] **7. PR 10:** yerini PR 13 aldı, kapat. **Bitti:** kapatıldı.

Sıra önemli: yetişmezse 1, 2 ve 3 yeter. Bitince `main`'e PR aç ve Miraç'a yaz.

## Başlangıç (bir kez)

Gerekenler: Node.js 22+, Chrome, Git. Repo özel olduğu için önce GitHub davetini kabul et.

```sh
git clone https://github.com/magcabay/sanal-laboratuvar.git
cd sanal-laboratuvar
npm run setup
git switch -c modul-b
npm start
```

Sayfan: http://localhost:4173/dev/physics

## Yapay zeka aracına ilk komut (kopyala-yapıştır)

> Ben Ahmet. PROJE_BRIEF.md, CONTRACTS.md, AGENTS.md, docs/DESIGN.md, docs/DURUM.md ve docs/AHMET.md dosyalarını oku. docs/design içindeki eski görselleri kullanma. Yalnızca src/physics klasörüne dokun ve modul-b dalında çalış. docs/AHMET.md içindeki "Görevlerin" listesini sırayla uygula. Her maddeden sonra /dev/physics sayfasında dene, testleri çalıştır ve commit at. Sözleşme ya da ortak kod değişmesi gerekirse dur ve bana sor.

Yeni oturum açınca şunu yaz: "AGENTS.md ve docs/AHMET.md dosyalarını oku, `git log` ile nerede kaldığımıza bak ve sıradaki maddeden devam et."

## İşi gönderme

Her madde bitince:

```sh
npm run build && npm test
git add src/physics docs/DURUM.md
git commit -m "Ne yaptığını kısaca yaz"
git push -u origin modul-b
```

Ardından GitHub'da `main` için PR aç. Güncellemeleri almak için: `git pull origin main`.

| Dokunabilirsin | Dokunma, önce Miraç'a sor |
|---|---|
| `src/physics` | `src/core`, `scripts`, `test`, diğer modüller |

## Yeni tasarım (eski salon, karakter ve eski görseller geçersiz)

Önce http://localhost:4173 adresinde **Suya atılan metaller** ve **Serbest laboratuvar** deneylerini baştan sona oyna. Senin deneyin de aynı görünmeli.

- Birinci şahıs: yalnız mavi eldivenli eller. Karakter, ana salon ve ışınlanma yok.
- Aydınlık laboratuvar, üstte numaralı adım çubuğu, sol altta görev kartı, sağda "Can'a sor", mavi düğmeler.
- Akış: tanıtım → tahmin → deney → "Neden?" → yanlışta Can özetler, "Hadi tekrar dene" der → Can'ı ikna et → Evde dene.

**Hazır parçalar (yeniden yazma, içe aktar):**

| Dosya | Ne verir |
|---|---|
| `src/chem/free.js` | En kısa tam örnek; bunu kopyalayıp başla |
| `src/chem/labpad.js` | Adım çubuğu, görev kartı, soru, puan, veri tablosu |
| `src/chem/ask.js` | Can'la yazılı ve sesli sohbet, komut |
| `src/chem/lab-room.js`, `kit.js` | Laboratuvar odası, cam malzeme, zaman çizelgesi |
| `src/chem/hand.js` | Eller: `pose('grasp')`, `goal.at` |

Bu dosyaları değiştirmen gerekirse önce Miraç'a sor. Yeni deneyi kataloğa ve sahne listesine Miraç ekler.

## Görevlerin (sırayla)

- [x] **1. Yay ve kütle** (`src/physics/spring.js`, kimlik `spring`)
  - Can'ın iddiası: "Ağır kütle daha hızlı sallanır!"
  - Öğrenci eliyle yaya 100, 200, 400 g kütle asar, çeker, bırakır; 10 salınımın süresini kendi ölçer.
  - Uzama `x = m·g/k`, periyot `T = 2π·√(m/k)`. k = 20 N/m için T: 0,44 s, 0,63 s, 0,89 s. Kütle 4 katı olunca periyot 2 katı olur.
  - Sorular: Ağır kütle neden yavaş? Daha çok çekince periyot değişir mi? (Hayır.) Ay'da değişir mi? (Hayır, yalnız uzama değişir.)
  - Evde dene: lastik, poşet ve bozuk parayla salınım sayma.
- [x] **2. Yıldırım kafesi, yeni tasarımla:** PR 10'daki fiziği ve yıldırım efektini kullan; ekranı ve akışı yukarıdaki düzene göre baştan kur. PR 10 eski görünümle birleştirilmeyecek.
- [x] **3. Elektrik devresi, yeni tasarımla:** `modul-b` dalındaki devreyi aynı düzene geçir. Can'ın iddiası: "Akım ampulde harcanır!"

Her madde bitince kutuyu işaretle, aynı commit'e ekle ve PR aç. 20 Aralık 08:00'den sonra yeni özellik yok.

## Bitti sayılır

- Deney baştan sona oynanıyor ve diğer iki deneyle aynı görünüyor.
- En az 3 "Neden?" sorusu var; her yanlışta Can özetleyip tekrar denetiyor.
- Ölçülen sayılar formülle uyuşuyor, ağ kapalıyken de çalışıyor.
