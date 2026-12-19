# Ahmet: Fizik laboratuvarı (B modülü)

Bu dosya tek başına yeterlidir: kurulum, komut, yapılacaklar ve bitiş ölçütü burada.

## Başlangıç (bir kez)

Gerekenler: Node.js 22+, Chrome, Git. Repo özel olduğu için önce GitHub davetini kabul et.

```sh
git clone https://github.com/magcabay/sanal-laboratuvar.git
cd sanal-laboratuvar
npm run setup
git switch -c modul-b
npm start
```

Sayfan: http://localhost:4173/dev/physics

## Yapay zeka aracına ilk komut (kopyala-yapıştır)

> Ben Ahmet. PROJE_BRIEF.md, CONTRACTS.md, AGENTS.md, docs/DESIGN.md, docs/EKRANLAR.md ve docs/AHMET.md dosyalarını oku; docs/design içindeki 01, 05 ve 06 numaralı görselleri aç. Yalnızca src/physics klasörüne dokun ve modul-b dalında çalış. docs/AHMET.md içindeki yapılacakları sırayla uygula. Her maddeden sonra /dev/physics sayfasında dene, testleri çalıştır ve commit at. Sözleşme ya da ortak kod değişmesi gerekirse dur ve bana sor.

Yeni oturum açınca şunu yaz: "AGENTS.md ve docs/AHMET.md dosyalarını oku, `git log` ile nerede kaldığımıza bak ve sıradaki maddeden devam et."

## İşi gönderme

Her madde bitince:

```sh
npm run build && npm test
git add src/physics docs/DURUM.md
git commit -m "Ne yaptığını kısaca yaz"
git push -u origin modul-b
```

Ardından GitHub'da `main` için PR aç. Güncellemeleri almak için: `git pull origin main`.

| Dokunabilirsin | Dokunma, önce Miraç'a sor |
|---|---|
| `src/physics` | `src/core`, `scripts`, `test`, diğer modüller |

## Görünüm

Kurallar: [DESIGN.md](DESIGN.md). Hedef ekranlar: [kontrollü deney](design/06-kontrollu-deney.jpg) ve [tüpler](design/01-ay-tupleri.jpg).
Solda büyük 3B deney, sağda değişkenler ve grafik. İki cam tüp: Oda A hava, Oda B vakum; 10 m ölçek ve lazer sensör kapısı.

**Görsellerdeki hataları kopyalama:**
- 10 m'den düşüş Dünya yerçekiminde 1,43 s sürer. Ay'da (g = 1,62) 3,51 s, Mars'ta (g = 3,7) 2,32 s olur.
- Vakumda hız-zaman grafiği düz bir doğrudur (v = g·t). Havadaki tüyün eğrisi ise yataylaşır.

## Can ile birlikte deney (önce bunu oku)

Can malzeme ister, öğrenci getirir, deneyi birlikte yaparlar. Altyapı hazır: `createLesson()` (`src/core/lesson.js`).
**Çalışan örnek:** http://localhost:4173/dev/lesson · kodu `src/dev/lesson.js`. `steps()` akışını kendi sahnene uyarla.

- `lesson.say('feather-bring-ball')`: Can konuşur. Hazır cümleler `src/assets/voice/lines.json` içinde (`feather-…`, `gravity-…`).
- `lesson.bring('ball', yer)`: turuncu ok malzemeyi gösterir; öğrenci yaklaşınca alır, masada bırakır.
- `lesson.use({ x, z, label })`: "Bırak" gibi bir düğme; tıklama veya E bekler.
- Malzemeler: `createBall`, `createFeather`, `createPump`, `createStopwatch` (`src/core/props.js`).
- Dolaplar, lavabo ve aletler `createRoom({ theme: 'physics' })` ile kendiliğinden gelir.

**Başlamadan önce:** `git pull origin main`

## Hareketli aletler

- **Vakum pompası:** düğmeye basınca çalışır, basınç ibresi 101,3 kPa'dan 0'a iner. Oda B ancak vakum olunca hazır olur.
- **Bırakma kıskacı:** açılır, top ve tüy aynı anda serbest kalır.
- **Lazer kapıları:** cisim geçince yanar ve süreyi kaydeder.
- **Kronometre ve grafik:** deney sürerken canlı ilerler, sonunda donar.
- **Tüy:** havada sağa sola savrulur, vakumda dümdüz düşer.

## Yapılacaklar (sırayla)

0. **Tahmin (POE):** Deneyden önce öğrenci "Demir top önce düşer" veya "İkisi aynı anda düşer" seçer ve kilitler ([görsel](design/05-hizli-anlatim.jpg)).

1. **Yerçekimi deneyi:** Öğrenci cismi bırakır, düşme süresi ölçülür, g hesaplanır. Önce Dünya (9,8), sonra Mars'a ışınlanma (3,7) ve laboratuvara dönüş.
   Mars ayrı bir sahne kimliği değildir; fizik sahnesinin içinde ortam değişimidir. Oyuncuya `gravity: 3.7` verilir.
2. **Tüy ve gülle:** Vakumda ikisi aynı anda bırakılır ve aynı anda yere düşer. Önce havada, sonra vakumda göstermek farkı netleştirir.
3. **Grafik:** Ölçümlerden yükseklik-zaman grafiği; Dünya ve Mars aynı eksende.
4. **Sonuç:** `SAMPLE_RESULTS` yerine gerçek ölçümü `experiment:done` ile gönder. Öğrenci "Hocaya anlat" deyince `teacher:open` gönder.
5. **Yerçekimsiz gösterim (önceki maddeler bitince):** Oyuncuya `gravity: 0` ver, öğrenci deneyin içinde süzülsün. Bırakılan top ve tüy de g = 0 iken düşmez, oldukları yerde kalır.
6. **30 saniyelik tekrar:** Deneyin kısa sürümü (başlatma yöntemini Akın ile kararlaştır).

Hareketi `h = h0 - g·t²/2` ile zamandan hesapla; kare hızına bağlı olmasın.

## Bitti sayılır

- İki deney de baştan sona yapılabiliyor ve tekrarlanabiliyor.
- Ölçülen g değerleri 9,8 ve 3,7'ye uyuyor.
- `/dev/physics` olay listesinde iki olay da gerçek ölçümlerle görünüyor.
