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

## Şimdi öncelik: imza an (19 Aralık akşamı)

Sahne gösterisi bu ana kurulu. Sıra önemli; 1-4 bitmeden başka işe geçme.

1. **Dünya hayaleti yarışı** (`gravity.js`, `tower.js`): Mars'ta top bırakılınca yanında yarı saydam mavi bir top da düşer: `heightAt(DROP_HEIGHT, GRAVITY.earth, t)`. t = 1,429 s'de zaman 2,5 saniye donar: mavi top yerde, öğrencinin topu hâlâ 6,2 m'de. Donma anında `sfx('freeze')` ve `hud.headline('Dünya bitti. Mars hâlâ havada.', 'Aynı top, aynı yükseklik, 1,43 saniye')`; devam ederken `hud.headline('')`.
2. **Düşüş kamerası ve ağır çekim** (`stage.js`): Kamera topu izler, görüş açısı 62'den 45'e iner. `fall.time += dt * hız`; son 2 metrede hız 0,2. Kronometre hep fizik süresini gösterir, ekranda "5× yavaş" yazar. `calm()` doğruysa ağır çekim ve sarsıntı olmaz.
3. **Sinema modu:** Bırakınca `hud.cinema(true)`, inince `hud.cinema(false)`. Panel ve üst çubuk kendiliğinden kayar.
4. **Ses:** `sfx('release')`, `sfx('fall', süre)`, `sfx('gate')`, `sfx('impact')` (hepsi `src/core/sfx.js` içinde hazır).
5. **Mars ışığı** (`mars.js`): Düz gökyüzü yerine ufka doğru açılan gradyan, alçak güneş, uzun gölgeler, zeminde yumuşak doku; pikselli görünmesin.
6. **Panel sığsın:** `max-height: calc(100vh - 120px)`, "Hocaya Anlat" panelin altında sabit kalsın.
7. Sonra elektrik devresi (aşağıda madde 7). Yeni içerik fikri: aynı tüpte Ay ve Jüpiter seçimi; kod aynı, yalnız g değişir.

Güzellik kuralı: az parça, büyük an. Her yeni şey için "salonun arkasından görünüyor mu?" diye bak.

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

## İkinci tur: görsel şov (asıl liste bitince, sırayla)

7. **Elektrik devresi:** `src/physics/electric.js`, laboratuvarın içinde üçüncü masa. Kimliği `circuit`.
   - Kamera masaya yaklaşır; öğrenci pil, anahtar, ampul ve kabloyu fareyle sürükleyip yuvalara takar. Eller masada görünür (elleri Miraç hazırlıyor; gelene kadar imleçle yap).
   - Devre kapanınca akım kabloda akan ışık noktalarıyla görünür. Ampul sıcak ışıkla yanar ve masayı aydınlatır.
   - Can'ın yanlış iddiası: "Akım ampulde harcanır, dönüşte azalır." Öğrenci ampulün iki yanında akımı ölçer: aynı çıkar.
   - Değerler: I = V / R. Pil 1,5 / 3 / 4,5 V; ampul 10 Ω. Düşük voltajlı pil kullanılır; Can "Prizle asla deneme" der.
   - Devre açıkken ampul sönük kalır. Kısa devrede güvenlik sigortası açar ve Can uyarır.
8. **Deney sırasında soru:** Deneyin ortasında zaman yavaşlar ve Can sorar: "Sence hangisi önce düşecek?" Soru metinleri ve pencere Akın'dan gelir.
9. **Yavaş çekim finali:** Vakumda tüy ve gülle düşerken kamera etraflarında döner, hız 1/8'e iner, yere değince toz halkası çıkar.
10. **Vakum görseli:** Hava taneleri pompa çalıştıkça azalır, cam buğusu kaybolur, ibre titreyerek iner.
11. **Mars geçişi:** Laboratuvar duvarları açılır, kum fırtınası geçer, ufuk görünür.

## Aydınlık tema

Tema artık aydınlık. `gravity.css` ve `prediction.css` içindeki sabit koyu renkleri (`#050b16`, `#06182a`, `#ffffff12`, `#ffffff0a`) değişkenlerle değiştir: `--panel-solid`, `--text`, `--line`, `--blue`.

## Bitti sayılır

- İki deney de baştan sona yapılabiliyor ve tekrarlanabiliyor.
- Ölçülen g değerleri 9,8 ve 3,7'ye uyuyor.
- `/dev/physics` olay listesinde iki olay da gerçek ölçümlerle görünüyor.
