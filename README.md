# Labora · Sanal Fen Laboratuvarı

![Labora ana sayfası: Dünya üzerinde şehirlere yerleşmiş deneyler](docs/screens/home.jpg)

**Laboratuvarı olmayan okulun öğrencisi de deney yapabilsin.**

Türkiye'de pek çok okulda fen laboratuvarı yok. Labora tarayıcıda açılan 3B bir laboratuvar.
Öğrenci deneyi kendi elleriyle yapar, ölçer, grafiğini çizer ve robot arkadaşı **Can**'ı
kendi cümleleriyle ikna ederek konuyu anladığını kanıtlar.

BİLTAG Hackathon 2026 · Alt Tema 1: Engelsiz Erişim · 07 Sanal Laboratuvar

---

## Fark: cevabı seçmek değil, kanıtlamak

Çoğu eğitim uygulaması şık seçtirir. Labora'da Can bilerek **yanlış bir fikirle** gelir
("Işık hep dümdüz gider", "Yıldıza en yakın gezegen en sıcaktır").
Öğrenci deneyde gördüğünü kendi sözleriyle anlatır. Can her eksik fikri tek tek sorar ve
ancak öğrenci hepsini açıklayınca ikna olur.

![Can ikna oldu: öğrencinin kendi cümleleri ekranda](docs/screens/ikna.jpg)

Bir deney dört adımda ilerler:

1. **Tahmin:** Öğrenci deneyden önce ne olacağını tahmin eder.
2. **Deney:** Aletleri kendisi kullanır, sürgüleri oynatır, ölçümleri kaydeder.
3. **Can'ı ikna et:** Sonucun nedenini kendi cümleleriyle, yazarak ya da konuşarak anlatır.
4. **Soru ve evde dene:** Kısa sınav, ardından evdeki malzemelerle yapılabilecek güvenli bir deney.

## Özellikler

**Öğrenci için**
- **3B laboratuvar:** Yürüyerek gezilen laboratuvar, gerçek davranan aletler. Lazer suya girince kırılır, metal suda tepkimeye girer, gezegen ısınıp buz tutar.
- **Can, robot arkadaş:** Deney boyunca adıyla konuşur, "Bana sor" ile her soruyu yanıtlar, takılan öğrenciye ne yapacağını söyler. Konuşmaları sesli okunur ve ekranda yazılı görünür.
- **Laboratuvar tableti:** Görev, teori ve veri sekmeleri. Her yeni ölçümde tablo dolar, altında grafik çizilir.
- **Deney raporu:** Milimetrik kâğıtlı, grafikli rapor (PDF) ve başarı belgesi.
- **Test çöz:** Her konu için 8 soruluk testler; ÖSYM ve YKS tarzı sorular, her cevaptan sonra açıklama. Bilemediği sorunun cevabını öğrenci "Deneyde bul" ile laboratuvarda arar.
- **Defterim:** Ölçümler, Can'a verilen açıklamalar, evde yapılan gözlemler ve kişisel çalışma planı.

**Öğretmen ve veli için**
- Sınıf paneli: kim hangi deneyi bitirdi, ortalamalar, **hangi soruda kimlerin takıldığı**.
- Öğretmen deney verir; veli çocuğunun ilerlemesini kodla takip eder.

![Öğretmen paneli: sınıfın takıldığı yerler](docs/screens/ogretmen.jpg)

**Herkes için**
- **İnternetsiz açılır:** Uzak sunucudan dosya çekmez. Bağlantı kesilirse Can yazılı kurallarla cevap vermeye devam eder.
- **Kolay erişim (Aa):** Büyük yazı, kolay okunan metin, hareketleri durdurma, sesli okuma hızı.
- **Klavyeyle kullanım:** 1–5 ile cevap seçme, Enter ile sıradaki adım, H ile deneylere dönüş, Esc ile duraklatma.
- **Maarif Modeli:** Deneyler Türkiye Yüzyılı Maarif Modeli becerileriyle eşleşir ([docs/MAARIF.md](docs/MAARIF.md)).

## Deneyler

![Deney kataloğu](docs/screens/deneyler.jpg)

| Ders | Deney |
|---|---|
| Fizik | Işığın kırılması · Elektrik devresi · Yay ve kütle · Yıldırım kafesi |
| Kimya | Suya atılan metaller (lityum, sodyum, potasyum) |
| Biyoloji | Hücre bölünmesini yakala · Gizli canlıları say · Işığın sınırını bul |
| Uzay | Uyduyu yörüngeye oturt · Gezegenini şekillendir |
| Serbest | Kendi deneyini kur |

<p>
  <img src="docs/screens/veri-grafik.jpg" alt="Tablette ölçüm tablosu ve grafik" width="49%">
  <img src="docs/screens/test-coz.jpg" alt="Test çöz sayfası" width="49%">
</p>

## Tasarım

- **Açık ve sade:** Beyaz kartlar, yumuşak gölgeler, tek vurgu rengi. Ana sayfada Dünya; her deney bir şehre yerleşmiş.
- **Kaybolma yok:** Sıradaki düğme ya da alet hafifçe parlar; her adımda ne yapılacağı tek cümleyle yazar.
- **Gerçek veri:** Ekrandaki her sayı öğrencinin kendi ölçümünden gelir; uydurma puan ya da istatistik yok.
- **Fırsat eşitliği:** Zayıf bilgisayarda görüntü kalitesi kendiliğinden düşer, sayfa yine akıcı çalışır.

## Kurulum

Node.js 22 veya üstü ve güncel bir Chrome ya da Edge gerekir.

```sh
npm run setup   # bağımlılıkları kurar, derler ve testleri çalıştırır
npm start       # http://localhost:4173
```

Ayarlar isteğe bağlıdır: `.env.example` dosyasını `.env` adıyla kopyalayıp doldurun.
Ayar olmadan da bütün deneyler çalışır; Can yazılı kurallarla cevap verir.

`npm run build` sonrasında `dist/index.html` çift tıklayarak, internet olmadan açılır.

| Komut | Ne yapar |
|---|---|
| `npm start` | Yerel sunucuyu açar |
| `npm run build` | Tek dosyalık, internetsiz çalışan sürümü üretir |
| `npm test` | Birim testleri |
| `npm run test:browser` | Deneyleri Chrome'da baştan sona oynayan tarayıcı testi |

## Proje yapısı

| Klasör | İçerik |
|---|---|
| `src/web` | Site: ana sayfa, katalog, Test çöz, öğrenci, öğretmen ve veli panelleri |
| `src/core` | Ortak parçalar: sahne yöneticisi, üst çubuk, ses, kolay erişim |
| `src/physics` | Fizik deneyleri |
| `src/chem` | Kimya deneyi ve laboratuvar tableti |
| `src/bio` | Biyoloji deneyleri |
| `src/planet`, `src/hub` | Uzay deneyleri ve deney kataloğu |
| `src/teacher` | Can: soru yanıtlama, ikna değerlendirmesi, öğretmen raporu |
| `scripts` | Derleme ve yerel sunucu |
| `test` | Birim ve tarayıcı testleri |

## Ekip

| Kişi | Alan |
|---|---|
| **Miraç** | Ana sayfa, deney kataloğu, uzay ve kimya deneyleri, ortak kod |
| **Ahmet** | Fizik deneyleri |
| **Akın** | Can, öğretmen ve veli paneli, biyoloji deneyleri |

## Emeği geçenler

Altyapı **[AEGIS](https://github.com/Mnilax/aegis) by [Mnilax](https://x.com/mnilax)** projesinden
uyarlandı ve değiştirildi. 3B motor: [Three.js](https://github.com/mrdoob/three.js) (MIT).
Ayrıntılar: [CREDITS.md](CREDITS.md)

## Lisans

[LICENSE](LICENSE)
