# Labora · Sanal Laboratuvar

![Portal salonu tasarımı](docs/design/02-hub-portallar.jpg)

Laboratuvarı olmayan okulların öğrencileri için tarayıcıda çalışan, yürünebilen 3B laboratuvar.
Öğrenci deneyi kendisi yapar, sonucu yapay zeka hocaya sesle anlatır ve onu ikna ederse konuyu geçer.

> Türkiye'de binlerce okulda laboratuvar yok. Biz öğrenciyi Mars'a götürüyoruz, deneyi
> yaptırıyoruz ve anlatamazsa öğrenmediğini kanıtlıyoruz.

BİLTAG Hackathon 2026 · Alt Tema 1: Engelsiz Erişim · 07 Sanal Laboratuvar

## Çalıştırma

Node.js 22 veya üstü ve Chrome gerekir.

```sh
npm run setup   # ilk kurulum
npm start       # http://localhost:4173
```

Kod değişince sayfayı yenilemek yeterli. Sunucu kodu değişiyorsa `npm run dev` kullanın.

| Adres | İçerik |
|---|---|
| `/` | Labora ana sayfası |
| `/deneyler`, `/deney/:id`, `/laboratuvar/:id` | Katalog, deney bilgisi ve 3B deney |
| `/giris`, `/kayit`, `/sifremi-unuttum` | Hesap işlemleri |
| `/panel`, `/defterim`, `/basarilarim`, `/profil` | Öğrenci çalışmaları ve ayarlar |
| `/ogretmen`, `/veli` | Kodla bağlanan öğrencilerin özetleri |
| `/hakkinda`, `/gizlilik`, `/kosullar` | Proje ve kullanım bilgileri |
| `/dev/chem`, `/dev/world` | Kimya ve gezegen geliştirme sayfaları |
| `/dev/hub` | Yalnız hub (A) |
| `/dev/physics` | Yalnız fizik laboratuvarı (B) |
| `/dev/lesson` | Can ile birlikte deney örneği |
| `/dev/teacher` | Yalnız Can, yapay zeka arkadaş (C) |

`npm run build` sonrasında `dist/index.html` internet olmadan, çift tıklayarak açılır.
Dosyadan açıldığında adresler `#/deneyler` biçimindedir. Misafir ilerlemesi tarayıcıda tutulur. Hesap ve kodla paylaşım için `npm start` kullanın.

`npm run test:site` geçici hesaplarla kayıt, giriş ve paylaşımı sınar. `npm test` birim testlerini, `npm run test:browser` Chrome testini çalıştırır.

**Kontroller:** WASD yürü · fare bak · yaklaş ya da tıkla: kullan · Shift koş · Boşluk zıpla · V kamera

**Yerçekimsiz ortamda** (gezegen portalı): WASD baktığın yöne uç · Boşluk yüksel · C alçal · X fren · Shift hızlan

## Durum

Hazır: portal salonu, robot Can, ışınlanma, yerçekimsiz gezegen turu, offline build.
Deneyler örnek veri gönderir, hoca henüz modele bağlı değildir.

### Kim ne yapıyor?

| Kişi | İş | Dal | Klasör | Talimat |
|---|---|---|---|---|
| **Miraç** (A) | Portal salonu, isim, önlük/gözlük/eldiven, ortak kod | `modul-a` | `src/hub`, `src/planet`, `src/core` | [PROJE_BRIEF.md](PROJE_BRIEF.md) |
| **Ahmet** (B) | Fizik laboratuvarı, yerçekimi, tüy-gülle, grafik | `modul-b` | `src/physics` | **[docs/AHMET.md](docs/AHMET.md)** |
| **Akın** (C) | Can ile sesli sohbet, ikna, soru, kanıt kartı | `modul-c` | `src/teacher` | **[docs/AKIN.md](docs/AKIN.md)** |

**Nerede kaldık: [docs/DURUM.md](docs/DURUM.md)** · Can'ın sesi: [docs/SES.md](docs/SES.md) · 3B model üretme: [docs/GORSEL-URETIM.md](docs/GORSEL-URETIM.md) · Ekran ekran dağılım: [docs/EKRANLAR.md](docs/EKRANLAR.md) · Tasarım: [docs/DESIGN.md](docs/DESIGN.md) · Ekip kuralları ve sözleşme: [CONTRACTS.md](CONTRACTS.md) · Proje tarifi: [PROJE_BRIEF.md](PROJE_BRIEF.md)

## Emeği geçenler

Altyapı **[AEGIS](https://github.com/Mnilax/aegis) by [Mnilax](https://x.com/mnilax)** projesinden
uyarlandı ve değiştirildi. Ayrıntılar: [CREDITS.md](CREDITS.md) · [LICENSE](LICENSE)
