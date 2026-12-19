# Ahmet: Fizik laboratuvarı (B modülü)

Bu dosya tek başına yeterlidir: kurulum, komut, yapılacaklar ve bitiş ölçütü burada.

## Yeni görevler (19 Aralık akşamı, Miraç)

Önce `docs/DESIGN.md` en baştaki **Yeni tasarım dili** bölümünü oku; her yeni iş onu temel alır. Ana mesaj: eğitimde fırsat eşitliği. Laboratuvar Labster kadar gerçekçi olmalı.

1. PR 13'ü `main` ile güncelle (fizik deneyleri yeni tasarımda). PR 10 PR 13'ün içindeyse kapat. **Bitti:** PR 13 güncel; PR 10 kapatıldı (kafes `faraday-lab.js` içinde).
2. `/dev/physics` tarayıcı testi "Mars'a Işınlan" adımında takılıyor; düzelt, `node test/browser.mjs` baştan sona geçsin. **Bitti:** iniş sonrası yakın çekimde panel ekran dışındaydı; test artık panelin geri gelmesini bekliyor.
3. Her fizik deneyinin tabletine `journal: { id, title }` ekle (Defterim'e kaydetsin) ve sona `src/chem/exam.js` gibi bir YKS tarzı soru koy. **Bitti:** üçünde Defterim kaydı ve 4 soruluk sınav (`src/physics/exam.js`, `examSection`).
4. Odayı yeniden yapma: `createLabRoom` kullan; pencere, duvar ekranında görev brifingi (`drawBriefing`) ve tıkla-git (`createStations`) hazır. **Bitti:** üçü de `createLabRoom`, açılışta pencere, duvarda brifing, tıkla-git.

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
