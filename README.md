# KanıtlaAI · Sanal Laboratuvar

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
| `/` | Uygulamanın tamamı |
| `/dev/hub` | Yalnız hub (A) |
| `/dev/physics` | Yalnız fizik laboratuvarı (B) |
| `/dev/teacher` | Yalnız yapay zeka hoca (C) |

`npm run build` sonrasında `dist/index.html` internet olmadan, çift tıklayarak açılır.
`npm test` birim testlerini, `npm run test:browser` Chrome testini çalıştırır.

**Kontroller:** WASD yürü · fare bak · E kullan · Shift koş · Boşluk zıpla · V kamera

## Durum

Şu an **iskelet** hazır: yürüyen karakter, sahne geçişleri, olay yolu, offline build.
Deneyler örnek veri gönderir, hoca henüz modele bağlı değildir.

- [ ] A · İsim girişi, önlük, gözlük, eldiven
- [ ] B · Yerçekimi ve tüy-gülle deneyleri, grafik ([görev](docs/GOREV-B-FIZIK.md))
- [ ] C · Sesli hoca, ikna, soru, bilgi kartı ([görev](docs/GOREV-C-HOCA.md))

Tasarım: [docs/DESIGN.md](docs/DESIGN.md) · Ekip kuralları ve sözleşme: [CONTRACTS.md](CONTRACTS.md) · Proje tarifi: [PROJE_BRIEF.md](PROJE_BRIEF.md)

## Emeği geçenler

Altyapı **[AEGIS](https://github.com/Mnilax/aegis) by [Mnilax](https://x.com/mnilax)** projesinden
uyarlandı ve değiştirildi. Ayrıntılar: [CREDITS.md](CREDITS.md) · [LICENSE](LICENSE)
