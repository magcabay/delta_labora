# Nerede kaldık?

Hesap, bilgisayar veya yapay zeka modeli değişince buradan devam edilir. Herkes yalnız kendi bölümünü günceller.

**Yeni bir yapay zekaya yapıştır:**

> Ben [Miraç / Ahmet / Akın]. Önce docs/DURUM.md, sonra AGENTS.md, CONTRACTS.md ve docs/EKRANLAR.md dosyalarını oku. `git log --oneline | head -20` ile son işlere bak. Benim bölümümdeki "Sıradaki" listesinin ilk maddesinden devam et. İş bitince bu dosyayı güncelle.

## Hedef: 20 Aralık 2026, 12:00

| Saat | Miraç | Ahmet | Akın |
|---|---|---|---|
| 19 Ara 20:00 | Ses kayıtları, öğrenci modeli | Tüy-gülle baştan sona | Yazılı sohbet ve ikna puanı |
| 20 Ara 00:00 | Üç modülü birleştirme | Dünya ve Mars, grafik | Mikrofon, soru, kanıt kartı |
| 20 Ara 04:00 | Baştan sona tur | Hata düzeltme | Hata düzeltme |
| 20 Ara 09:00 | **Yeni özellik yok.** Demo bilgisayarında prova, yedek video | Prova | Prova |
| 20 Ara 12:00 | Teslim | Teslim | Teslim |

## Miraç (hub, ortak kod)

Son güncelleme: 19 Aralık 2026

**Bitti**
- Karşılama ekranı, isim girişi, Can'ın sesli karşılaması (`src/hub/welcome.js`, `src/core/speech.js`)
- Portal salonu; portala yürüyünce ışınlanma
- Güvenlik alanı: önlük, gözlük, eldiven takma sahnesi (`src/hub/safety.js`, `gear.js`)
- Üçüncü şahıs kamera, V ile birinci şahıs
- Yerçekimsiz gezegen turu (`src/planet`)
- Can ile birlikte deney altyapısı (`src/core/lesson.js`, örnek `/dev/lesson`)
- Derse göre farklı, dolaplı laboratuvarlar (`src/core/room.js`, `decor.js`)
- Tıklamadan fare bakışı; kapı ve malzemeler E'siz çalışıyor
- Kayıtlı ses ve ElevenLabs desteği ([SES.md](SES.md)); gerçek anahtarla henüz denenmedi

**Sıradaki**
1. Can'ın seslerini kaydetmek: `npm run voice`
1. Öğrenci ve Can için üretilen 3B modelleri (GLB) bağlamak, bkz. [GORSEL-URETIM.md](GORSEL-URETIM.md)
2. Zayıf bir dizüstünde akıcılık testi
3. Ses efektleri: portal, adım, giyinme
4. İkinci tur: Biyoloji

**Bilinen eksikler**
- Karakter ve aletler şu an kodla çizili, hazır model değil.
- Can'ın sesi bilgisayardaki Türkçe sese bağlı. Türkçe ses yoksa yalnız altyazı çıkar.

## Ahmet (fizik)

**Bitti:** henüz yok · **Sıradaki:** [AHMET.md](AHMET.md) listesinin ilk maddesi

## Akın (Can ile sohbet)

Son güncelleme: 19 Aralık 2026

**Bitti**
- Yazılı sohbet ve model bağlantısı (`src/teacher/server/handler.mjs`); kararı kod verir (`judge.js`, `concepts.js`)
- Anahtar, sunucu veya internet yokken hazır cevaplar; offline dosyada da tüm akış biter
- Sesli sohbet: tek tıkla (veya boşlukla) başlar, susunca gönderir, Can cevaplayınca yeniden dinler; canlı yazı, gerçek mikrofon dalgası, Can'ın sesi (`mic.js`)
- Soru, cevabı anlatma, yanlışta kısa tekrar, kanıt kartı (`questions.js`, `replay.js`, `card.js`)
- Deney başına 2 soru ve 1 kart

**Sıradaki**
1. `.env` içine anahtar yazıp gerçek modelle denemek
2. Gerçek mikrofonla Türkçe konuşarak denemek
3. Ahmet'in gerçek ölçümleriyle uçtan uca denemek
4. İkinci tur: Kimya ve Biyoloji soruları

**Bilinen eksikler**
- Tekrar, Ahmet'in sahnesinde değil, Can'ın penceresinde hesaplanmış bir canlandırmadır.
- Hazır cevaplar anahtar kelimeyle karar verir; alışılmadık doğru cümleleri kaçırabilir.

Denetim: `node src/teacher/teacher.test.mjs`
