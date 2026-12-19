# Can'ın sesi

Can önce kayıtlı sesi çalar. Kayıt yoksa ElevenLabs'e, o da yoksa bilgisayarın Türkçe sesine geçer. Hiçbiri yoksa altyazı kalır.
Bütün sabit cümleler: [`src/assets/voice/lines.json`](../src/assets/voice/lines.json). Kayıtlar offline sürüme de gömülür.

## Yol 1: ElevenLabs ile otomatik (önerilen)

1. elevenlabs.io'da Türkçe konuşan, genç ve neşeli bir ses seçin; "Voice ID" değerini kopyalayın.
2. `.env` dosyasına `ELEVENLABS_API_KEY` ve `ELEVENLABS_VOICE_ID` yazın. Anahtarı sohbete, koda veya GitHub'a yapıştırmayın.
3. `npm run voice` komutu eksik bütün cümleleri kaydeder. Toplam karakter sayısını baştan yazar.
4. Beğenmediğiniz cümleyi yeniden kaydedin: `npm run voice -- welcome-2`

Can'ın yapay zekayla verdiği canlı cevaplar da aynı sesle konuşur (`npm start` ve internet gerekir).

## Yol 2: Kendiniz kaydedin ya da Chatterbox kullanın

Her cümleyi MP3 yapıp adını `lines.json` içindeki kimlikle aynı verin, örneğin `welcome-1.mp3`, ve `src/assets/voice/` klasörüne koyun. Başka bir işlem gerekmez.

Başkasının sesini izinsiz kopyalamayın. Kullandığınız planın lisansını kontrol edin.
