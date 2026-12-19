# Akın: Yapay zeka arkadaş Can (C modülü)

Bu dosya tek başına yeterlidir: kurulum, komut, yapılacaklar ve bitiş ölçütü burada.

## Başlangıç (bir kez)

Gerekenler: Node.js 22+, Chrome, Git. Repo özel olduğu için önce GitHub davetini kabul et.

```sh
git clone https://github.com/magcabay/sanal-laboratuvar.git
cd sanal-laboratuvar
npm run setup
git switch -c modul-c
npm start
```

Sayfan: http://localhost:4173/dev/teacher

API anahtarı için `.env.example` dosyasını `.env` adıyla kopyala ve anahtarı oraya yaz. `.env` hiçbir zaman commit edilmez.

## Yapay zeka aracına ilk komut (kopyala-yapıştır)

> Ben Akın. PROJE_BRIEF.md, CONTRACTS.md, AGENTS.md, docs/DESIGN.md, docs/EKRANLAR.md ve docs/AKIN.md dosyalarını oku; docs/design içindeki 07, 09, 10 ve 11 numaralı görselleri aç. Yalnızca src/teacher klasörüne dokun ve modul-c dalında çalış. docs/AKIN.md içindeki yapılacakları sırayla uygula. Her maddeden sonra /dev/teacher sayfasında dene, testleri çalıştır ve commit at. Sözleşme ya da ortak kod değişmesi gerekirse dur ve bana sor. API anahtarını asla istemci koduna koyma.

Yeni oturum açınca şunu yaz: "AGENTS.md ve docs/AKIN.md dosyalarını oku, `git log` ile nerede kaldığımıza bak ve sıradaki maddeden devam et."

## İşi gönderme

Her madde bitince:

```sh
npm run build && npm test
git add src/teacher docs/DURUM.md
git commit -m "Ne yaptığını kısaca yaz"
git push -u origin modul-c
```

Ardından GitHub'da `main` için PR aç. Güncellemeleri almak için: `git pull origin main`.

| Dokunabilirsin | Dokunma, önce Miraç'a sor |
|---|---|
| `src/teacher` | `src/core`, `scripts`, `test`, diğer modüller |

## Görünüm

Kurallar: [DESIGN.md](DESIGN.md). Hedef ekranlar: [çapraz sorgu](design/07-capraz-sorgu.jpg), [soru ve tekrar anlatma](design/09-tekrar-anlat.jpg), [kanıt kartı](design/10-kanit-karti.jpg), [Can'ın duyguları](design/11-can-duygular.jpg).
Hoca artık **Can** adlı robot arkadaş. Yanlış bir iddiada inat eder ("Ağır cisim daha hızlı düşer!"), öğrenci onu kanıtla ikna eder.
Hazır 3B robot: `createCan()` (`src/core/can.js`), duygular: `stubborn`, `thinking`, `surprised`, `convinced`.

**Karttaki puanlar gerçek olmalı.** Yüzdeleri kapsanan kavramlardan hesapla; hesaplanmayan puanı gösterme.

## Hazır parçalar

- `narrate(can, [{ id, text, mood }])` ve `speak(text, id)` (`src/core/speech.js`): Can Türkçe konuşur, ağzı oynar, altyazı çıkar. Susturmak için `hush()`.
- Altyazı açık bir `<dialog>` arkasında kalır; kendi penceresinde metni sohbet balonuna yaz ve `speak` kullan.

- Can'ın hazır tepkileri: `can-retry`, `can-more`, `can-convinced`, `can-card` gibi, `src/assets/voice/lines.json` içinde.
- Canlı cevaplarda `speak(text)` yeterli; ElevenLabs ayarlıysa doğal sesle konuşur. Ayrıntı: [SES.md](SES.md)

**Başlamadan önce:** `git pull origin main`

## Hareketli olacaklar

- **Can:** her cevapta duygusu değişir, konuşurken ağzı oynar (`can.talking = true`).
- **Ses dalgası:** öğrencinin gerçek mikrofon seviyesine göre hareket eder.
- **Kanıt kartı:** dönerek açılır, Can kutlar.

## Şimdi öncelik: ikna anı (19 Aralık akşamı)

1. **Okunurluk** (`teacher.css`): Öğrenci balonunun yazısı beyaz olsun; "Yükseklik (m)" etiketi y ekseninin yanına.
2. **Can büyüsün** (`can-view.js`): Pencerenin yarısı Can olsun; sohbet diğer yarısı. Konuşurken öne eğilsin, yüzü değişsin.
3. **İkna anı** (`index.js`): Her doğru kavramda rozet ışıkla yansın. Üçü tamamlanınca `sfx('freeze')`, Can'ın rengi turuncudan yeşile dalga gibi dönsün, sonra `sfx('win')` ve kart.
4. **Dünya ve Mars yan yana:** Ölçüm panelinde iki süre büyük yazıyla dursun (`measurements.earthTime`, `marsTime`).
5. **Sorular:** Her deney için 3 soru hazırla; yanlış seçenekte Can nedenini öğrencinin kendi ölçümüyle anlatsın.
6. **Ses:** Mikrofon simgesi, konuşurken ses dalgası. Mikrofon yoksa yazı kutusu kendiliğinden öne çıksın.
7. Sonra laboratuvar defteri (aşağıda madde 11): kazanılan kartların sergilendiği güzel bir sayfa.

Güzellik kuralı: az parça, büyük an. Beyaz kutu eklemek yerine sahneyi kullan.

## Yapılacaklar (sırayla)

1. **Yazılı sohbet:** `server/handler.mjs` içinde modeli bağla. `.env.example` dosyasını `.env` olarak kopyalayıp anahtarı oraya yaz. Her istekte ölçümleri modele ver. Kişilik: PROJE_BRIEF.md bölüm 6, ama adı Can.
2. **İkna puanı:** Zorunlu kavramlar deney başına sabit liste. `covered` ve `missing` sohbet boyunca birikir, `persuaded` kararını kod verir.
3. **Yedek cevap:** API hata verir veya gecikirse hazır cevap gösterilir, akış durmaz.
4. **Ses:** Web Speech API (`tr-TR`), bas-konuş, canlı yazı, hoca konuşurken mikrofon kapalı. Yazılı mod hep açık.
5. **Soru akışı:** Şık seç → hocaya anlat → ikna et → `teacher:persuaded` → bilgi kartı → `card:unlocked`. Yanlışta 30 saniyelik tekrar (Ahmet ile kararlaştır).
6. **İçerik:** Deney başına en az 2 özgün soru ve 1 bilgi kartı.

Öğrencinin adı `ctx.store.name` içindedir; boş olabilir. API sözleşmesinde ad alanı yok, gerekirse ekibe sor.
Chrome'un ses tanıması genelde internet ister; salonda yazılı mod yedektir.

## İkinci tur: görsel şov (asıl liste bitince, sırayla)

7. **Deney sırasında soru:** Küçük bir soru balonu (`src/teacher/quick-question.js`): Can deneyin ortasında tek soru sorar, 2 şık veya konuşma ile cevaplanır. `askQuick(ctx, { experimentId, questionId })` cevabı döndürsün; Ahmet çağırır.
8. **Elektrik devresi soruları:** Kimlik `circuit`. Yanlış iddia: "Akım ampulde harcanır." Zorunlu kavramlar: kapalı devre, akımın her yerde aynı olması, enerji dönüşümü. 2 soru ve 1 kart.
9. **Can'ın duyguları:** Şüphelenince gözlerini kısar, ikna olunca döner ve konfeti saçar, yanılınca utanıp antenini indirir.
10. **Kart kazanma sahnesi:** 3B kart ışıkla açılır, öğrenci fareyle çevirebilir, sonra koleksiyona uçar.
11. **Laboratuvar defteri:** Kazanılan kartlar ve ölçüm grafikleri sayfaları çevrilen bir defterde görünür.
12. **Kendi deneyim:** Öğrenci sesle "Can, Ay'da denesek ne olur?" diye sorar; Can önce tahminini ister, sonra açıklar.

Kart kazanılınca "Meydan okuyorum!" penceresi kendiliğinden çıkar (`src/core/challenge.js`). Kendi penceren kapanana kadar bekler; ayrıca yazma.

## Aydınlık tema

Tema artık aydınlık. `teacher.css` içindeki sabit koyu renkleri (`#1d4a68`, `#0a111f`, `#17352f`, `#04150e`, `#ffffff0f`) değişkenlerle değiştir: `--panel-solid`, `--text`, `--line`, `--blue`, `--green`.

## Bitti sayılır

- `/dev/teacher` sayfasında sohbetten bilgi kartına kadar tüm akış çalışıyor.
- Sadece "doğru" şıkkı seçmek yetmiyor, anlatmak gerekiyor.
- Ağ kapalıyken ekran takılmıyor. Anahtar `dist/` içinde yok (`npm test` denetler).
