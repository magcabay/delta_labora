# KanıtlaAI tasarım kuralları

Slogan: **Sana cevabı vermiyoruz. Kanıtlamanı sağlıyoruz.**

Görseller Gemini ile üretilmiş hedef örneklerdir. Düzen ve hava onlardan alınır; sayılar ve bilimsel içerik alınmaz.

| Görsel | Ekran | Sahibi |
|---|---|---|
| [02](design/02-hub-portallar.jpg), [04](design/04-isinlanma.jpg) | Portal salonu, ışınlanma | Miraç |
| [03](design/03-ana-sayfa.jpg) | Açılış ve ders seçimi | Miraç |
| [01](design/01-ay-tupleri.jpg), [05](design/05-hizli-anlatim.jpg), [06](design/06-kontrollu-deney.jpg) | Tahmin ve tüp deneyi | Ahmet |
| [07](design/07-capraz-sorgu.jpg), [09](design/09-tekrar-anlat.jpg), [10](design/10-kanit-karti.jpg), [11](design/11-can-duygular.jpg) | Can'ı ikna etme, soru, kanıt kartı | Akın |
| [08](design/08-kimya-soru.jpg) | Kimya (sonraya) | - |

## Ortak dil

- **Zemin:** koyu lacivert uzay. Bilgiler yarı saydam cam panellerde.
- **Renk:** fizik ve ana düğme mavi, kimya mor, biyoloji ve "kanıtlandı" yeşil, inatçı Can turuncu, yanlış kırmızı.
- **Yazı:** Inter. Büyük ve kısa cümleler.
- **Adımlar:** 1. Tahmin → 2. Deney → 3. Can'ı İkna Et → 4. Soru → Kanıt Kartı.

## Hazır CSS (`src/core/style.css`)

Renkler: `--bg --panel --line --text --muted --blue --purple --green --amber --red`

Sınıflar: `.panel` · `.btn` (`.green .purple .ghost`) · `.pill` (`.active .done`) · `.steps` · `.bubble`

Yeni renk eklemeyin. Modüle özel stilleri kendi klasörünüzde bir `.css` dosyasına yazıp `import` edin.

## Dürüstlük

Jüri ürünü deneyecek. Uydurma sayı göstermeyin ("14 Deney", "8.450 XP", "96/100" gibi). Ekrandaki her değer gerçek veriden gelsin.

## Premium görünüm

**Yapın**
- Tek stil: karakterler, aletler ve simgeler aynı çizgi film dünyasından olsun.
- Her sahnede tek odak: güçlü bir ana ışık, sakin bir arka plan, tek vurgu rengi.
- Yavaşlayarak biten hareket (0,3-0,8 s); her tıklamaya ses ve küçük bir tepki.
- Boşluk bırakın, az yazı kullanın, cümleleri Can söylesin.

**Yapmayın**
- Küre ve silindirden yapılmış karakterler; gerçekçi insanla çizgi film robotu yan yana.
- Her şeyin parlaması, aynı anda dört canlı renk, her yerde cam panel.
- Dümdüz, dokusuz zemin ve duvarlar; gölgesiz nesneler.
- Arayüzde emoji, farklı setlerden simgeler, ekranda sürekli duran yardım yazıları.
