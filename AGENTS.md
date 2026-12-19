# Ajan kuralları

0. **Önce docs/DURUM.md dosyasını oku.** Nerede kalındığı orada. Her iş bitince kendi bölümünü güncelle ve aynı commit'e ekle.
1. Sonra PROJE_BRIEF.md, CONTRACTS.md ve docs/DESIGN.md dosyalarını oku, kendi ekranlarının görsellerini aç.
2. Kullanıcının kim olduğunu öğren: adını yazmadıysa dal adına bak, o da belirsizse sor. Yalnızca onun klasörüne dokun:
   - Miraç (A): `modul-a`, `src/hub`, `src/planet` ve ortak kod
   - Ahmet (B): `modul-b`, `src/physics`, talimat `docs/AHMET.md`
   - Akın (C): `modul-c`, `src/teacher`, `src/bio`, talimat `docs/AKIN.md`
3. Sözleşme veya ortak kod (`src/core`, `scripts`, `test`) değişecekse önce Miraç'a sor.
4. Kendi dalında çalış (`modul-a`, `modul-b`, `modul-c`), küçük commit at, `main`'e PR aç.
5. Arayüz metni ve hoca konuşması Türkçe; kod ve dosya adları İngilizce.
6. API anahtarı yalnızca `.env` içinde durur ve yalnızca `src/teacher/server` okur.
7. Uygulama offline açılmalı: CDN ve uzak dosya kullanma. Şiddet içeriği ekleme.
8. LICENSE, CREDITS.md ve "Hakkında" ekranındaki AEGIS bağlantılarını koru.
9. Bitirmeden önce `npm run build`, `npm test` ve kendi `/dev/...` sayfanı kontrol et.

Çalıştırma: `npm run setup` (ilk sefer), sonra `npm start` → http://localhost:4173
