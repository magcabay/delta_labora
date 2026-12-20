# Siteyi yayına alma

## Seçilen yol: Google Cloud Run

Sunucu: **Cloud Run** (Gemini anahtarıyla aynı Google projesi, "Default Gemini Project"). Hesaplar: **Cloud Storage** kovası. Sunucu hesapları zaten tek dosyada tutuyor (`data/accounts.json`); kova o klasöre bağlanınca dosya kapanmalarda ve güncellemelerde silinmez. Kod değişikliği ve Supabase gerekmez. Hazır dosya: `Dockerfile` (yerelde derlendi ve denendi).

Ücret: projede ödeme hesabı bağlı olmalı; ayda 2 milyon istek ve bolca işlemci süresi ücretsiz, bu trafik onun çok altında. İstek yokken kapanır, uyanması birkaç saniye ("Laboratuvar hazırlanıyor" ekranı görünür).

1. **Ödeme hesabı**: console.cloud.google.com/billing → proje Default Gemini Project → bağlı değilse *Link a billing account*. Ücretsiz kota aşılmadıkça para kesilmez.
2. **Cloud Run** (console.cloud.google.com/run) → *Deploy container* → *Continuously deploy from a repository* → *Set up with Cloud Build*:
   - GitHub'ı bağla, depo `sanal-laboratuvar`, dal `^main$`, Build type **Dockerfile** (yol `/Dockerfile`).
   - Service name `labora`, bölge `europe-west1`, Authentication: **Allow public access**.
   - Billing: *Request-based*. Scaling: en az **0**, en çok **1** kopya (hesap dosyasına aynı anda iki kopya yazmasın).
   - **Volumes** → Add volume → *Cloud Storage bucket* → yeni kova (ör. `labora-hesaplar`, bölge **us-central1**: ücretsiz 5 GB yalnız ABD bölgelerinde). **Container → Volume mounts** → bu kova, yol `/app/data`.
   - Container → port **8080**, bellek **1 GiB**, CPU 1.
   - Variables: `TEACHER_MODEL=gemini-3.5-flash-lite`, `AI_PER_DAY=450`, `TEACHER_API_KEY`, `PUBLIC_URL` (bir sonraki adımda). `DATABASE_URL` girilmez.
3. Create → birkaç dakika sonra adres çıkar: `https://labora-….run.app`. Bu adresi `PUBLIC_URL` olarak ekle (Edit & deploy new revision).
4. Dene: kayıt ol → çıkış → giriş → bir deney aç → Can'a soru sor. Sağlık: `/saglik` → `ok`.
5. **Sunum günü:** Edit → Scaling → en az **1** kopya: hiç uyumaz (gün boyu birkaç lira). Sunumdan sonra 0'a geri al.
6. Yeni sürüm: `main`'e her birleştirme kendiliğinden dağıtılır.

İleride Postgres istenirse `DATABASE_URL` girilir, kova gerekmez. Aşağıdaki "Bilmeniz gerekenler" ve Google girişi aynen geçerli; "Render'a" yazan yerlerde Cloud Run → Edit → Variables kullanın, redirect adresi `https://labora-….run.app/api/account/google/callback` olur.

## Eski yol: Render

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
