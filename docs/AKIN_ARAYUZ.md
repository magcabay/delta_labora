# Akın: yeni arayüz (devir dosyası)

Bu dosya, Labora'nın yeni web arayüzünü baştan sona anlatır. İş yarıda kalırsa başka bir ekip üyesi
ya da başka bir yapay zekâ **yalnız bu dosyayı okuyarak** devam edebilmelidir. Her adımdan sonra
kutuları işaretle ve aynı commit'e ekle.

- Dal: `claude/labora-ui-animations-be1181`
- Teslim: 20 Aralık 2026, 12.00
- Önce oku: [AGENTS.md](../AGENTS.md), [DURUM.md](DURUM.md), [AKIN.md](AKIN.md)

## Güncel ana sayfa (19 Aralık gece, koyu tek sahne)

Kaynak: Akın'ın ChatGPT görüşmesindeki tasarım. Koyu tema ve gece sahnesi: zemin `#030A14`, vurgu `#22D3EE`, ana düğme beyaz, yazı Manrope ve Inter. Serif yazı ve açık mavi paneller yok. Renkler `site.css` başındaki değişkenlerde.

- [x] **Yolculuk** (`journey.js`, GSAP ScrollTrigger): kaydırdıkça Dünya uzaklaşır, gece olur, kamera İstanbul'a iner ve su tankı belirir. Kamera, güneş ve şehir ışıkları (gerçek koordinatlar) `scenes.js` içindeki `mountEarth().travel(0..1)`.
- [x] **Işık deneyi** (`tank.js` çizim, `journey.js` akış): Tahmin et → Dene (açı sürgüsü ya da ışını sürükle, üç ölçüm) → Gözlemle (sin oranı 1,33) → Kanıtla. Açı `src/physics/optics.js` ile hesaplanır. Eski "Can ile tanış", "Nasıl çalışır" ve mini deney bölümlerinin yerine geçti.
- [x] **Koleksiyon**: büyük kapaklar, ayrıntı üzerine gelince açılır (`cover`, `cards.js`). Piyano, gitar ve yay kapakları Gemini ile üretildi; diğer kapaklar 448 px, daha büyüğü yok.
- [x] **Neden Labora**: üç madde. Footer sadeleşti.
- [x] Hareket kapalıyken yolculuk yerine iki durağan ekran gösterilir.
- [x] `npm run test:interface` bu akışı çevrimdışı sınar.
- [ ] Video: yeni video üretilmedi, harita kartlarında eski beş WebM döngüsü duruyor.

## Tema ve paneller

Bütün site açık temayla açılır; renkler deney salonunun renkleridir (`src/web/panel.css`, `body[data-tone=light]`). Koyu tema seçenektir: üst çubuktaki ay düğmesi ya da Profilim. Seçim `labora-theme` kaydında durur. Dünya, su tankı ve kapak şeridi gece sahnesidir, iki temada da koyudur (`.night` sınıfı).

- **Demo hesap:** `/giris` sayfasında "Demo öğrenci", "Demo öğretmen", "Demo veli". Şifre ve sunucu gerekmez, dosyadan açınca da çalışır. Veriler `demo.js` içinde uydurulmuştur; her sayfada "Demo hesap" şeridi bunu söyler. Ziyaretçinin kendi çalışması `labora-demo` kaydında bekler ve demodan çıkınca geri gelir.
- **Çalışma alanı:** Giriş yapan kişi solda sabit menüsü, üstte konum satırı olan bir panel görür; tanıtım menüsü ve alt bilgi gizlenir (`workspace.js`, `workspace.css`). Katalog ve deney sayfaları da bu panelin içinde açılır.
- **Öğrenci:** Girişte `/panel` (Panelim) açılır: kaldığı deney, sayılar, ders klasörleri ve son sayfalar. Ders klasörleri sol menüde Kurslarım'ın altındadır. Kurslarım klasör (ders ya da Maarif becerisi), Deneylerim pano ya da tablo, her deneyin kendi sayfası `/defterim/:deney`, dersler, beceriler, testler ve rozetler İlerlemem (`/ilerlemem`) sayfasında.
- **Öğretmen:** Panelim (`/ogretmen`: sayılar, ders klasörleri, verilen deneyler, "Önce bunlara bak"), Dersler (klasör içinde "Sınıfa ver", `POST /api/account/task`), Öğrencilerim, öğrenci sayfası (`/ogretmen/ogrenci/:id`: Özet, Deneyler, Gelişim, Rapor), Maarif becerileri. Sınıf kodu "Öğrenci ekle" penceresindedir.
- **Veli:** Panelim (`/veli`: takıldığı yer, sonraki adım, son deneyler), Kursları, Deneyleri, Gelişimi, Rapor (yazdırılır). Öğrencinin bu görünümü `child.js` dosyasındadır; öğretmen de aynısını görür.
- Ders ve beceri hesabı `learning.js` içindedir. Becerilerin deneylerle eşleştirmesi ekibindir, Bakanlık onayı değildir; ekranda da böyle yazar.

## 1. Amaç

Laboratuvarı olduğu gibi koruyup çevresine gerçek, çalışan bir site kurmak: ana sayfa, katalog, üyelik,
öğrenci paneli, öğretmen ve veli paneli. Statik prototip değil. Jüri ilk 10 saniyede etkilenmeli.

Değişmez kurallar:

- Bütün arayüz metni Türkçe; kod, dosya ve commit adları İngilizce.
- Uydurma sayı yok. Veri yoksa düzgün bir boş durum göster.
- Uygulama internetsiz ve tek dosyadan açılmalı: CDN ve uzak dosya yok.
- `.env` ve `data/` git'e girmez. Yapay zekâ anahtarını yalnız `src/teacher/server` okur.
- Eski ilerleme (localStorage anahtarları) korunur. Anahtarların adı değiştirilmez.
- LICENSE, CREDITS.md ve "Hakkında" sayfasındaki AEGIS bağlantıları kalır.
- Şifre düz metin saklanmaz, sahte giriş gerçek üyelik gibi gösterilmez.

## 2. Tasarım kararları

| Konu | Değer |
|---|---|
| Renkler | Zemin `#030A14`, panel `#071523`, metin `#EAF5FB`, ikinci metin `#9FB4C5`, vurgu `#22D3EE`, ana düğme `#F2FAFF` |
| Yazı | Başlık Manrope 600–750, gövde Inter 400–500 |
| Düzen | 8 px boşluk adımı, 12 sütun, en çok 1320 px, köşe 12–20 px, yumuşak gölge |
| Hareket | Küçük 150–250 ms, kart ve pencere 300, sayfa 350–450, belirme 500–700, sıra farkı 60–100; eğri `cubic-bezier(0.22, 1, 0.36, 1)`; yalnız `transform` ve `opacity` |
| Az hareket | `prefers-reduced-motion` ya da `html.calm` (sitedeki düğme) |
| Erişilebilirlik | WCAG 2.2 AA, klavye, görünür odak, ekran okuyucu, dokunma alanı en az 44 px |
| Yasak | Gereksiz gradyan, neon, emoji, kutu içinde kutu, çocuksu görünüm |

## 3. Dosyalar

Hepsi `src/web/` içinde. Çatı (framework) yok, düz JavaScript modülleri.

| Dosya | Görev |
|---|---|
| `index.js` | `startSite`: gezinme, sayfa seçimi, laboratuvara giriş ve çıkış |
| `router.js` | Gerçek adresler; dosyadan açılınca `#/...` |
| `dom.js` | Simge, pencere, bildirim, belirme, FLIP, hareket anahtarı |
| `stage.js`, `scenes.js`, `sky.js` | 3B resimler: Can, Dünya, uydu, cam malzeme. Görünmeyince durur, yavaşlayınca çözünürlüğü düşürür |
| `home.js`, `home-data.js` | Ana sayfa ve metinleri |
| `journey.js`, `tank.js`, `carousel.js`, `cards.js` | Ana sayfa yolculuğu, su tankı, koleksiyon, deney kartı |
| `catalog.js`, `catalog-data.js` | Katalog ve deney sayfası. Veri `src/hub/experiments.js` dosyasından gelir |
| `auth.js`, `account.js` | Giriş, kayıt, şifre yenileme; tarayıcı tarafındaki hesap |
| `server/accounts.mjs` | Sunucu tarafındaki hesap (scrypt, HttpOnly çerez, deneme sınırı) |
| `progress.js`, `report.js` | Kayıtlı çalışmayı okuma, rozet, özet ve puan hesabı |
| `student.js` | Panel, defter, başarılar, profil |
| `watchers.js` | Öğretmen ve veli paneli, yazdırılabilir özet |
| `about.js` | Hakkında, gizlilik, koşullar, 404 |
| `site.css`, `pages.css`, `interface.css`, `home.css` | Ortak bileşenler ve sayfa stilleri |

**Sayfa sözleşmesi:** `sayfa(app, params)` → `{ html, mount?(root) → temizlik }` ya da `{ redirect }`.
Kullanıcıdan gelen her metin `escape()` içinden geçer.

Rotalar: `/`, `/deneyler`, `/deney/:id`, `/laboratuvar/:id`, `/giris`, `/kayit`, `/sifremi-unuttum`, `/panel`,
`/defterim`, `/basarilarim`, `/profil`, `/ogretmen`, `/veli`, `/hakkinda`, `/gizlilik`, `/kosullar`.

**Laboratuvar köprüsü:** `createApp` ilk deneyde başlar. Site, `hub` sahnesinin yerine geçer. Site görünürken
`body` üzerinde `on-site` sınıfı vardır. Eski katalog yalnız `/dev/hub` sayfasında durur.

**Roller:** öğrenci, öğretmen, veli. Öğretmen ve veliye 6 karakterlik kod verilir. Öğrenci kodu profiline
yazınca (izin) çalışması onlara görünür. "Demo öğrenci" ve "Demo veli" düğmeleri hesap açmaz.

## 4. Ortak koda dokunulan yerler (Miraç baksın)

- `src/main.js`: artık `startSite` çağırıyor.
- `src/core/app.js`, `scene-manager.js`, `input.js`, `motion.js`: dışarıdan `bus` ve `store`, örtülü sahnede çizim yok, site açıkken tuşlar kapalı.
- `src/core/contracts.js`: `spring` ve `faraday` deneyleri eklendi.
- `src/chem/labpad.js`: deftere yanlış sayısı (`wrong`) ve en çok zorlanılan soru (`stuck`) yazılıyor. Veli paneli bunu kullanıyor.
- `src/physics/circuit-lab.js`, `spring-lab.js`, `faraday-lab.js`, `refraction.js`: deftere kayıt ve `finish()`.
- `src/hub/experiments.js`: devre, yay ve Faraday katalogda.
- `scripts/serve.mjs`, `scripts/pages.mjs`: hesap adresleri, sayfa yenileme, yeni lisans metinleri.

Bu dal PR 13 (`modul-b`) ve PR 17'yi (`modul-b-muzik-salonu`, taslak) içinde birleştirir. PR 16 alınmadı: çakışıyor
ve yaklaşık 3 MB ekliyor; karar Miraç'ta.

## 5. Yapılacaklar

### Bitti
- [x] Üyelik sunucusu, oturum, şifre yenileme, izleme kodu
- [x] Yönlendirme, gezinme çubuğu, altbilgi, laboratuvar köprüsü
- [x] 3B açılış sahnesi ve Can sahnesi (kod)
- [x] Ana sayfa, katalog, deney, giriş ve kayıt sayfaları (kod)
- [x] Öğrenci, öğretmen, veli, hakkında, gizlilik ve koşullar sayfaları (kod)

### Arayüz doğrulaması
- [x] `site.css`: renkler, yazı tipi, düğme, alan, kart, gezinme, altbilgi, pencere, bildirim
- [x] `pages.css`: her sayfanın düzeni, mobil, yazdırma, az hareket
- [x] `npm run build` yeniden çalışıyor
- [x] `src/web/web.test.mjs`: birleştirme, durum, rozet, yönlendirme ve hesap sunucusu testleri; `npm test` içine ekle
- [x] `test/browser.mjs`: `/` artık yeni site; eski katalog beklentilerini güncelle
- [x] Chrome kontrolü: 1920x1080, 1440x900, 1366x768, 1024x768, 768x1024, 390x844, 360x800. Taşma, boş bağlantı ve konsol hatası olmamalı
- [x] Akış kontrolü: kayıt, çıkış, giriş, öğretmen kodu, veli özeti, deneye giriş ve çıkış
- [x] Dosyadan (`file:`) açılış ve internetsiz kontrol
- [x] Hız kontrolü: ana sayfa kare hızı
- [x] CREDITS.md: Manrope (SIL OFL) ve Lucide (ISC)
- [x] README rotaları, DURUM.md, AKIN.md kutuları

- [x] Can için yay ve Faraday yanıtları, soru ve kanıt kartları

19 Aralık kontrolü — 16 sayfa × 7 boyut. Chrome’da 1440×900 ana sayfada 5 saniyelik requestAnimationFrame örneği 144 kare/sn verdi. Bu ölçüm cihaza bağlıdır. Can’ın selamlama düğmesi yedi boyutta da kadraja sığıyor. Yay için örnek ölçümlerle çevrimdışı soru, grafik ve tekrar denendi.

### Dışarıdan bir şey gerekiyor
- [ ] Google ile giriş: `.env` içine `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `PUBLIC_URL`. Anahtar yokken düğme pasif. Anahtarla denenmedi
- [ ] Şifre yenileme e-postası: `RESEND_API_KEY`, `MAIL_FROM`. Yoksa bağlantı sunucu terminaline yazılır. Anahtarla denenmedi
- [ ] GitHub deposu özel; altbilgideki bağlantı yalnız üyelere açılır

## 6. Çalıştırma

```
npm run setup
npm run build
npm start          # http://localhost:4173
npm test
npm run test:interface # çevrimdışı açılış, kartlar, sohbet, optik ve filtreler
npm run test:site     # geçici hesaplar, öğretmen ve veli kodları
npm run test:browser
```

Hesap verisi `data/accounts.json` dosyasında durur (git'e girmez). Testte başka dosya için `ACCOUNTS_FILE` kullan.

## 7. Devralan için not

1. Bu dalı çek, 5. bölümde ilk boş kutudan başla.
2. Sınıf adlarının listesi için `src/web/*.js` içindeki HTML'e bak; CSS bu adlara yazılır.
3. Küçük commit at, kutuyu işaretle, push et. Aynı PR güncellenir.
