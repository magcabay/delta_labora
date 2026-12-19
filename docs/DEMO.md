# 3 dakikalık sahne planı

Sunan kişi konuşur, oynayan kişi fareyi tutar. Oynayan hiç konuşmaz, sunan hiç ekrana dönmez.

| Süre | Ekranda | Oynayan | Sunan söyler |
|---|---|---|---|
| 0:00–0:35 | Uzay istasyonu, penceredeki Dünya, Can'ın karşılaması, deney seçimi, el yıkama ve önlük | Adı yazar, ekranlara yürür, 1'e basar (Üç gezegende düşüş). Yıkanma ve giyinme kendiliğinden oynar | "Pek çok okulda laboratuvar yok. Biz tarayıcıda açılan bir tane kurduk. Bu Can. Her konuda inatla yanlış bir şey savunuyor. Önce güvenlik: önlüksüz deney yok." |
| 0:35–1:30 | Fizik salonu, **Can'a karşı** (oyun kendiliğinden açılır) | Dünya'da sepeti vurur, Mars'ta aynı çizgiden bırakıp ıskalar; sonra Mars'ı ve Ay'ı vurur | "Can'a göre top her gezegende aynı sürede düşer. Dünya'da tuttu. Mars'ta aynı yerden bırakıyoruz…" |
| (içinde) | **Donma anı:** Dünya'nın süresi doldu, top Mars'ta hâlâ havada | Hiçbir şeye basmaz | 2 saniye susun. Sonra: "Dünya'da top çoktan yere inmişti." |
| 1:30–2:20 | **Can'ı ikna et**, rozetler tek tek yanar, Can yeşile döner, konfeti | Hazır cevabı yazar ve gönderir | "Yapay zeka burada cevap vermiyor. Yanlış iddia kuruyor, öğrenci kendi ölçümüyle çürütüyor. Karar yapay zekanın değil: hangi kavramın kanıtlandığına kod bakıyor." |
| 2:20–2:50 | **Uydu finali** | Can'ın penceresini kapatır, H ile salona döner, ekranlarda 2'ye basar; uyduyu yörüngeye oturtur, yerçekimini kapatır | "Can şimdi de uzayda yerçekimi yok diyor. Kapatalım, görelim." |
| 2:50–3:00 | Uydu dümdüz uzaklaşırken | Fareyi jüriye uzatır | "Ezberletmiyoruz, kanıtlatıyoruz. Buyurun, Can'ı bir de siz ikna edin." |

Süreler plandır, kronometreyle ölçülmedi. Provada ölçüp bu tabloyu düzeltin.

## Can'a karşı: bırakma uzaklıkları

Araç 2 m/s gider. "Can'ı ikna et" düğmesi ancak Ay da vurulunca gelir, bu yüzden oynayan bu üç sayıyı ezbere bilmeli:

| Dünya | Mars | Ay |
|---|---|---|
| 2,9 m | 4,7 m | 7,0 m |

## Can'a yazılacak cevap

Panoya önceden kopyalayın. Üç kavramı tek mesajda kanıtlar, üç rozet art arda yanar:

> Top Dünya'da 1,43 saniyede, Mars'ta 2,33 saniyede düştü. Çünkü Mars'ın yerçekimi Dünya'dan daha küçük, yerçekimi küçükse top daha yavaş hızlanır.

Vakit varsa önce şunu yazın: "çünkü öyle". Can ikna olmaz; jüri kararın gerçek olduğunu görür.

## Süre kayarsa
- **2:20'de Can hâlâ ikna olmadıysa** uydu oyununu atlayın. Doruk nokta ikna anıdır, o kesilmez.
- **Oyun uzarsa** Esc ile çıkın. Fizik tüpündeki yerçekimi deneyinin "Hocaya Anlat" düğmesi de aynı Can ekranını açar.
- **Mars'ta ilk atış sepete girerse** donma anı kaçmaz, yalnız ıska esprisi gider. Ay ile devam edin.
- **Soru ekranını** sahnede açmayın. Jüri sorarsa gösterin: ikna, soru, neden, kart.

## İnternet kesilirse
Oyunun internete ihtiyacı yok. Sunucu sunum bilgisayarında çalışır, Can da aynı bilgisayardaki Qwen ile konuşur.

| Ne oldu | Ne yapılır |
|---|---|
| İnternet gitti | Hiçbir şey. Yalnız sesli sohbet durur, cevabı yazın. |
| Qwen cevap vermiyor | En geç 12 saniye bekleyin. Can hazır cevaplara kendisi geçer, rozetler yine yanar. |
| Sunucu kapandı (`npm start`) | Masaüstündeki tek dosyalık `dist/index.html` sürümünü açın. Can hazır cevaplarla konuşur. |
| Bilgisayar dondu | Yedek videoyu oynatın, aynı metni okuyun. |

Hazır cümle: "İnternet olmasa da çalışıyor." Jüri isterse Wi-Fi'ı gerçekten kapatın.

## Sahneye çıkmadan
- [ ] Şarj takılı, bildirimler ve ekran koruyucu kapalı (Mac'te `caffeinate -dims`)
- [ ] Ollama açık, `npm start` çalışıyor, Can'a bir kez mesaj yazıldı (ilk cevap modeli belleğe yükler)
- [ ] `npm run build` ile üretilen `dist/index.html` masaüstünde ve bir kez açılıp denendi
- [ ] Yedek video masaüstünde
- [ ] Profil (P) > "Yeni öğrenci" ile baştan başlandı, ad kararlaştırıldı
- [ ] Salondan oyuna geçiş prova edildi: sayfa yenilenince önlük çıkar, ilk seçimde yıkanma ve giyinme yeniden oynar
- [ ] Ses açık, salonun en arkasından duyuluyor
- [ ] Hazır cevap panoda

## Sahnede girme
- Seçim ekranında olmayan deneyler.
- Sesli sohbet: salon gürültülüyse kullanmayın. Yazmak her zaman çalışır.
