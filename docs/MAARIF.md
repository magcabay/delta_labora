# Labora ve Türkiye Yüzyılı Maarif Modeli

Maarif Modeli fen derslerinde bilgiyi ezberlemeyi değil, bilimsel beceriyi öne çıkarır. Labora'daki her deney bu becerilerle yapılır: öğrenci önce tahmin eder, sonra ölçer, sonunda nedenini kendi cümlesiyle kanıtlar.

Beceri adları Millî Eğitim Bakanlığının [Fen Bilimleri Alan Becerileri](https://tymm.meb.gov.tr/beceriler/fen-bilimleri-alan-becerileri) listesinden alındı. **Deneylerle eşleştirmeyi ekip yaptı; Bakanlığın onayı ya da incelemesi yoktur.** Sunumda da böyle söylenmeli.

| Labora'daki adım | Beceri |
|---|---|
| Tahmin: "Ne olacak?" | Hipotez oluşturma, bilimsel gözleme dayalı tahmin |
| Dene: ölçüm ve veri tablosu | Bilimsel gözlem, deney yapma |
| Deney raporu: milimetrik kâğıtta grafik | Bilimsel veriye dayalı tahmin, tümevarımsal akıl yürütme |
| Neden? soruları | Bilimsel çıkarım yapma |
| Can'ı ikna et | Kanıt kullanma, bilimsel sorgulama |

Her deneyin becerileri `src/chem/study-data.js` içinde (`skills`). Öğrenci bunları "Formüller ve test" penceresinde, biriktirdiklerini "Çalışma planım"da görür.

**Öğrenciye göre ilerleme:** Seviye testi beş alanda ikişer soru sorar; ikinci soru ilk cevaba göre kolaylaşır ya da zorlaşır. Sonuçtan, en zayıf alandan başlayan ve her gün bir deney öneren bir plan çıkar. Kural açık ve sabittir (`src/chem/study-plan.js`), internetsiz çalışır.

**Jüriye tek cümle:** "Maarif Modeli'nin istediği hipotez kurma, deney yapma ve kanıt kullanma becerilerini, laboratuvarı olmayan okuldaki öğrenci de çalışabiliyor."
