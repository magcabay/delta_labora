# Görev C: Yapay zeka hoca

Dal: `modul-c` · Klasör: `src/teacher` · Test sayfası: http://localhost:4173/dev/teacher

## Yapılacaklar (sırayla)

1. **Yazılı sohbet:** `server/handler.mjs` içinde modeli bağla. `.env.example` dosyasını `.env` olarak kopyalayıp anahtarı oraya yaz. Her istekte ölçümleri modele ver. Kişilik: PROJE_BRIEF.md bölüm 6.
2. **İkna puanı:** Zorunlu kavramlar deney başına sabit liste. `covered` ve `missing` sohbet boyunca birikir, `persuaded` kararını kod verir.
3. **Yedek cevap:** API hata verir veya gecikirse hazır cevap gösterilir, akış durmaz.
4. **Ses:** Web Speech API (`tr-TR`), bas-konuş, canlı yazı, hoca konuşurken mikrofon kapalı. Yazılı mod hep açık.
5. **Soru akışı:** Şık seç → hocaya anlat → ikna et → `teacher:persuaded` → bilgi kartı → `card:unlocked`. Yanlışta 30 saniyelik tekrar (B ile kararlaştır).
6. **İçerik:** Deney başına en az 2 özgün soru ve 1 bilgi kartı.

Öğrencinin adı `ctx.store.name` içindedir; boş olabilir. API sözleşmesinde ad alanı yok, gerekirse ekibe sor.
Chrome'un ses tanıması genelde internet ister; salonda yazılı mod yedektir.

## Bitti sayılır

- `/dev/teacher` sayfasında sohbetten bilgi kartına kadar tüm akış çalışıyor.
- Sadece "doğru" şıkkı seçmek yetmiyor, anlatmak gerekiyor.
- Ağ kapalıyken ekran takılmıyor. Anahtar `dist/` içinde yok (`npm test` denetler).

## Yapay zeka aracına verilecek komut

> PROJE_BRIEF.md, CONTRACTS.md, AGENTS.md ve docs/GOREV-C-HOCA.md dosyalarını oku. C modülünün sahibisin, yalnızca src/teacher klasörüne dokun. Yapılacaklar listesini sırayla uygula, her maddeden sonra /dev/teacher sayfasında dene ve commit at. API anahtarını asla istemci koduna koyma.
