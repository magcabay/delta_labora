# Siteyi yayına alma

Sunucu: **Render** (ücretsiz web servisi). Veritabanı: **Neon** (ücretsiz Postgres). İkisi de GitHub hesabıyla açılır. Ayarlar hazır: `render.yaml`, `src/web/server/store.mjs`.

1. **Neon** (neon.com): proje aç, bölge Frankfurt. "Connection string" adresini kopyala. Bu adres şifredir: sohbete, GitHub'a yazma.
2. **Render** (render.com): New → Blueprint → `sanal-laboratuvar` deposu. Sorduğu gizli alanları doldur:
   - `DATABASE_URL`: Neon adresi
   - `TEACHER_API_KEY`: Google AI Studio anahtarı (boş bırakılırsa Can yazılı cevap verir)
   - `PUBLIC_URL`: sitenin adresi, ör. `https://labora.onrender.com` (Render başka ad verirse sonra düzelt, yoksa giriş çalışmaz)
3. Açılınca dene: kayıt ol → çıkış → giriş → bir deney aç → Can'a soru sor.

**Bilmeniz gerekenler**
- Ücretsiz sunucu 15 dakika ziyaret olmayınca uyur, ilk açılış yaklaşık bir dakika sürer. Sunumdan önce siteyi bir kez açın.
- Sunumu yine bilgisayardan (`npm start`) yapın; canlı site "telefonunuzdan deneyin" içindir.
- Kendiliğinden güncelleme kapalı: yeni sürüm için Render'da "Manual Deploy".
- Ücretsiz Gemini sürümünün koşulları 18 yaş ve üstü içindir ve yazılanlar Google'a gider. Siteyi öğrencilere açacaksanız anahtarı boş bırakın ya da ücretli sürüme geçin.
- Öğrenci bilgisi saklanır (ad, e-posta, ilerleme). Gerçek öğrencilerle denerken takma ad ya da demo hesap kullanın.
