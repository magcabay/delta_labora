# Görev B: Fizik laboratuvarı

Dal: `modul-b` · Klasör: `src/physics` · Test sayfası: http://localhost:4173/dev/physics

## Yapılacaklar (sırayla)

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

> PROJE_BRIEF.md, CONTRACTS.md, AGENTS.md ve docs/GOREV-B-FIZIK.md dosyalarını oku. B modülünün sahibisin, yalnızca src/physics klasörüne dokun. Yapılacaklar listesini sırayla uygula, her maddeden sonra /dev/physics sayfasında dene ve commit at.
