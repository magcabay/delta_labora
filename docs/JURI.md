# Deneme jürisi (19 Aralık)

Üç Gemini jürisi yalnız ekran görüntülerine baktı, oyunu oynamadı. Puanlar düzeltmelerden öncesine ait.

| Jüri | Puan | En beğendiği |
|---|---|---|
| Fizik öğretmeni | 62 | Tahmin, deney, ikna, soru akışı |
| Tasarımcı | 62 | Cam kubbe, ışınlanma, Dünya ve Mars düşüş izi |
| Teknik jüri | 59 | Yanlış iddia kuran Can'ı kanıtla ikna etme fikri |

## Düzeltildi
- Uzayda itki kesilince hız artık sabit kalıyor; hız göstergesi ve X freni var.
- Gezegen etiketleri uzaktan okunuyor, kurallar tabelası üst çubuğun altında kalmıyor.
- Fizik penceresinde Mars yerine Dünya manzarası var.
- `/dev/teacher` örnek verisi de 10 m; oyundaki sonuç zaten gerçek ölçüm.

## Ahmet
1. Deney paneli sığmıyor, "Hocaya Anlat" yarım görünüyor. Altyazı artık panelin soluna kayıyor; `max-height` değerini `calc(100vh - 120px)` yap, düğmeyi panelin altına sabitle.
2. Formülün yanına "ilk hızsız, hava direnci yok" yaz.

## Akın
1. Öğrencinin mesaj balonu okunmuyor (koyu üstünde koyu): yazıyı beyaz yap.
2. "Yükseklik (m)" etiketi y ekseninin yanında olsun; sesli sohbet düğmesine mikrofon simgesi koy.
3. Ölçüm panelinde Dünya ve Mars'ı yan yana göster (`measurements.earthTime`, `marsTime`).
4. Soru ve kanıt kartını gerçek deney sonucuyla baştan sona dene.
