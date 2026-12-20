# Siteyi yayına alma

Sunucu: **Render** (ücretsiz web servisi). Veritabanı: **Neon** (ücretsiz Postgres). İkisi de GitHub hesabıyla açılır. Ayarlar hazır: `render.yaml`, `src/web/server/store.mjs`.

1. **Neon** (neon.com): proje aç, bölge Frankfurt. "Connection string" adresini kopyala. Bu adres şifredir: sohbete, GitHub'a yazma.
2. **Render** (render.com): New → Blueprint → `sanal-laboratuvar` deposu. Sorduğu gizli alanları doldur:
   - `DATABASE_URL`: Neon adresi
   - `TEACHER_API_KEY`: Google AI Studio anahtarı (boş bırakılırsa Can yazılı cevap verir)
   - `PUBLIC_URL`: sitenin adresi, ör. `https://labora.onrender.com` (Render başka ad verirse sonra düzelt, yoksa giriş çalışmaz)
3. Açılınca dene: kayıt ol → çıkış → giriş → bir deney aç → Can'a soru sor.

**Bilmeniz gerekenler**
- Ücretsiz sunucu 15 dakika ziyaret olmayınca uyur, ilk açılış yaklaşık bir dakika sürer. Sunumdan 5 dakika önce siteyi bir kez açın; jüri açarken uyanık kalır. Bekleme süresince "Laboratuvar hazırlanıyor" ekranı görünür.
- Sayfa tek dosya (~20 MB, sıkıştırılmış ~10 MB). Yavaş bağlantıda (10 Mbps) açılış ~18 sn sürer; ikinci açılış tarayıcı önbelleğinden gelir.
- Sunumu yine bilgisayardan (`npm start`) yapın; canlı site "telefonunuzdan deneyin" içindir.
- Kendiliğinden güncelleme kapalı: yeni sürüm için Render'da "Manual Deploy".
- Ücretsiz Gemini sürümünün koşulları 18 yaş ve üstü içindir ve yazılanlar Google'a gider. Siteyi öğrencilere açacaksanız anahtarı boş bırakın ya da ücretli sürüme geçin.
- Öğrenci bilgisi saklanır (ad, e-posta, ilerleme). Gerçek öğrencilerle denerken takma ad ya da demo hesap kullanın.

**Veritabanı olarak Supabase** (Neon yerine, ücretsiz): proje aç → Project Settings → Database → "Connection string" (URI, *Session pooler*). Bu adresi `DATABASE_URL`'e yazın. Kod aynı.

**Google ile giriş** (isteğe bağlı, ücretsiz). Google Cloud'da onay ekranı (External) kuruldu (Default Gemini Project). Canlı adres belli olunca:
1. Google Auth Platform → Clients → Create client → Web application. Redirect URI: `https://<site>/api/account/google/callback` (yerel için `http://localhost:4173/api/account/google/callback`).
2. Audience → Test users: sunumda seçilecek Gmail adresleri.
3. Render'a `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (ve `PUBLIC_URL`). Ayarın oturması 5 dk–birkaç saat sürebilir: sunumdan saatler önce yapın.

**Can'ın sesi.** Kayıtlı cümleler mp3'ten çalar. Kaydı olmayanlar (Bana sor, ikna cevapları) Gemini sesiyle okunur. Ücretsiz ses günde ~10 cümle verir; anahtarın projesinde ödeme açıksa sınır kalkar (cümle başına kuruştan az). Ayrı bir anahtar için `SPEECH_API_KEY`. Kota dolarsa bilgisayar sesi okur, deney durmaz.
