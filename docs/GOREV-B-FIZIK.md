# Görev B: Fizik laboratuvarı

Dal: `modul-b` · Klasör: `src/physics` · Test sayfası: http://localhost:4173/dev/physics

## Görünüm

Kurallar: [DESIGN.md](DESIGN.md). Hedef ekranlar: [kontrollü deney](design/06-kontrollu-deney.jpg) ve [tüpler](design/01-ay-tupleri.jpg).
Solda büyük 3B deney, sağda değişkenler ve grafik. İki cam tüp: Oda A hava, Oda B vakum; 10 m ölçek ve lazer sensör kapısı.

**Görsellerdeki hataları kopyalama:**
- 10 m'den düşüş Dünya yerçekiminde 1,43 s sürer. Ay'da (g = 1,62) 3,51 s, Mars'ta (g = 3,7) 2,32 s olur.
- Vakumda hız-zaman grafiği düz bir doğrudur (v = g·t). Havadaki tüyün eğrisi ise yataylaşır.

## Yapılacaklar (sırayla)

0. **Tahmin (POE):** Deneyden önce öğrenci "Demir top önce düşer" veya "İkisi aynı anda düşer" seçer ve kilitler ([görsel](design/05-hizli-anlatim.jpg)).

1. **Yerçekimi deneyi:** Öğrenci cismi bırakır, düşme süresi ölçülür, g hesaplanır. Önce Dünya (9,8), sonra Mars'a ışınlanma (3,7) ve laboratuvara dönüş.
   Mars ayrı bir sahne kimliği değildir; fizik sahnesinin içinde ortam değişimidir. Oyuncuya `gravity: 3.7` verilir.
2. **Tüy ve gülle:** Vakumda ikisi aynı anda bırakılır ve aynı anda yere düşer. Önce havada, sonra vakumda göstermek farkı netleştirir.
3. **Grafik:** Ölçümlerden yükseklik-zaman grafiği; Dünya ve Mars aynı eksende.
4. **Sonuç:** `SAMPLE_RESULTS` yerine gerçek ölçümü `experiment:done` ile gönder. Öğrenci "Hocaya anlat" deyince `teacher:open` gönder.
5. **30 saniyelik tekrar:** Deneyin kısa sürümü (başlatma yöntemini C ile kararlaştır).

Hareketi `h = h0 - g·t²/2` ile zamandan hesapla; kare hızına bağlı olmasın.

## Bitti sayılır

- İki deney de baştan sona yapılabiliyor ve tekrarlanabiliyor.
- Ölçülen g değerleri 9,8 ve 3,7'ye uyuyor.
- `/dev/physics` olay listesinde iki olay da gerçek ölçümlerle görünüyor.

## Yapay zeka aracına verilecek komut

> PROJE_BRIEF.md, CONTRACTS.md, AGENTS.md, docs/GOREV-B-FIZIK.md ve docs/DESIGN.md dosyalarını oku, docs/design içindeki 01, 05 ve 06 numaralı görselleri aç. B modülünün sahibisin, yalnızca src/physics klasörüne dokun. Yapılacaklar listesini sırayla uygula, her maddeden sonra /dev/physics sayfasında dene ve commit at.
