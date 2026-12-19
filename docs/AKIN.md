# Akın: Yapay zeka arkadaş Can (C modülü)

Bu dosya tek başına yeterlidir: kurulum, komut, yapılacaklar ve bitiş ölçütü burada.

## Yeni görevler (19 Aralık akşamı, Miraç)

### En önemli: giriş, öğrenci paneli, veli paneli (Miraç bu işi sana verdi)

1. **Giriş yap / üye ol ekranı** ("adını yaz" adımının yerine), tasarımı da senin. Şimdilik "Demo öğrenci" ve "Demo veli" düğmeleri: basınca doğrudan giriş, şifre ve gerçek hesap yok. Google ile giriş sonraya; ekranda pasif bir yer bırak.
2. **Öğrenci paneli** (girişten sonra, Labster ya da kurs sitesi gibi): "Deneylerim / Kurslarım", yapılan ve yarım kalan deneyler, puan, süre, "Kaldığın yerden devam et", katalog, öğrencinin **kendi deney önerisi** formu.
3. **Veli paneli:** çocuğun hangi deneyleri yaptığı, hangi adımda takıldığı, kaç denemede doğruyu bulduğu, puanı, evde gözlemi, deney önerileri; yazdırılabilir özet.
4. **Gezinme:** deneyin içinden panele dön ("⌂ Deneyler" ve H şimdi kataloğa gidiyor) ve panelden deneye geri gir.

Veri hazır: `src/core/journal.js` (Defterim) her hazır deneyin adımını, tablo satırlarını, kanıtlanan cevaplarını, puanını, süresini ve evde notunu tutuyor; tabletin `journal: { id, title }` seçeneği yazıyor. Eksik: yanlış cevap sayısı ve takılınan soru; `src/chem/labpad.js` içindeki `ask()` ile `keep()`'e eklenebilir. Bu dosyalar ortak kod; `src/hub`, `src/core/hud.js`, `src/core/app.js` değişikliği için PR açman yeterli, Miraç onaylı.

**Öğrenci paneline eklenecek kişisel bölüm (hazır, yalnız bağla):** `src/chem/study.js`

```js
import { studentSummary, openPlan, openStudy } from '../chem/study.js'
const { levels, plan, tests, wrong, notes, skills } = studentSummary()
```

- `levels` boşsa tek büyük düğme göster: "Seviye testine başla" → `openPlan(go)`. `go(id)` deneyi açar; örneği `src/core/app.js` içindeki `hud.onJournal`.
- `plan[0]` "Bugünkü deneyin": `title`, `why`, "Deneye git" → `go(plan[0].id)`. Tüm plan → `openPlan(go)`.
- `tests` son test sonuçları, `wrong` yeniden çözülecek soru sayısı, `notes` öğrencinin notları (`openStudy(id)` açar), `skills` kullandığı Maarif becerileri.
- "Yeni öğrenci" ya da çıkış, `labora-journal` ve `labora-study` kayıtlarını da silmeli; örneği `src/core/profile.js`.
- Eski fizik salonu, yürüyen karakter, `planet-lab` ve `/dev/lesson` kaldırıldı. Birleştirirken dalında bu dosyalar geri gelirse `main`'deki silinmiş hali kalsın.

Önce `docs/DESIGN.md` en baştaki **Yeni tasarım dili** bölümünü oku; her yeni iş onu temel alır. Ana mesaj: eğitimde fırsat eşitliği. Laboratuvar Labster kadar gerçekçi olmalı.

1. İki biyoloji deneyi katalogda; kapaklar laboratuvarın içinden çekildi. Daha iyi kapağın varsa `src/assets/choose-division.webp` ve `choose-biodiversity.webp` olarak gönder.
2. İki biyoloji deneyine sonda YKS tarzı birer soru ekle (`src/chem/exam.js` örneği) ve gezegen deneyindeki gibi "Kaldığın yerden devam et" (`pad.saved`, `pad.resume`).
3. Can'ı ikna ekranında konuşurken parlayan mikrofon gibi küçük cilalar istenirse Miraç'ın yedeğinde örnek var; sor.
4. Ahmet'in yeni fizik deneyleri için Can tarafını (iddia, kavramlar, kart) hazırla.

## Başlangıç (bir kez)

Gerekenler: Node.js 22+, Chrome, Git. Repo özel olduğu için önce GitHub davetini kabul et.

```sh
git clone https://github.com/magcabay/sanal-laboratuvar.git
cd sanal-laboratuvar
npm run setup
git switch -c modul-c
npm start
```

Sayfan: http://localhost:4173/dev/teacher

API anahtarı için `.env.example` dosyasını `.env` adıyla kopyala ve anahtarı oraya yaz. `.env` hiçbir zaman commit edilmez.

## Yapay zeka aracına ilk komut (kopyala-yapıştır)

> Ben Akın. PROJE_BRIEF.md, CONTRACTS.md, AGENTS.md, docs/DESIGN.md, docs/DURUM.md ve docs/AKIN.md dosyalarını oku. docs/design içindeki eski görselleri kullanma. Yalnızca src/teacher ve src/bio klasörlerine dokun ve modul-c dalında çalış. docs/AKIN.md içindeki "Görevlerin" listesini sırayla uygula. Her maddeden sonra /dev/teacher sayfasında dene, testleri çalıştır ve commit at. Sözleşme ya da ortak kod değişmesi gerekirse dur ve bana sor. API anahtarını asla istemci koduna koyma.

Yeni oturum açınca şunu yaz: "AGENTS.md ve docs/AKIN.md dosyalarını oku, `git log` ile nerede kaldığımıza bak ve sıradaki maddeden devam et."

## İşi gönderme

Her madde bitince:

```sh
npm run build && npm test
git add src/teacher src/bio docs/DURUM.md
git commit -m "Ne yaptığını kısaca yaz"
git push -u origin modul-c
```

Ardından GitHub'da `main` için PR aç. Güncellemeleri almak için: `git pull origin main`.

| Dokunabilirsin | Dokunma, önce Miraç'a sor |
|---|---|
| `src/teacher`, `src/bio` | `src/core`, `scripts`, `test`, diğer modüller |

## Yeni tasarım (eski salon, karakter ve eski görseller geçersiz)

Önce http://localhost:4173 adresinde **Suya atılan metaller** ve **Serbest laboratuvar** deneylerini baştan sona oyna. Senin deneyin de aynı görünmeli.

- Birinci şahıs: yalnız mavi eldivenli eller. Karakter, ana salon ve ışınlanma yok.
- Aydınlık laboratuvar, üstte numaralı adım çubuğu, sol altta görev kartı, sağda "Can'a sor", mavi düğmeler.
- Akış: tanıtım → tahmin → deney → "Neden?" → yanlışta Can özetler, "Hadi tekrar dene" der → Can'ı ikna et → Evde dene.

**Hazır parçalar (yeniden yazma, içe aktar):**

| Dosya | Ne verir |
|---|---|
| `src/chem/free.js` | En kısa tam örnek; bunu kopyalayıp başla |
| `src/chem/labpad.js` | Adım çubuğu, görev kartı, soru, puan, veri tablosu |
| `src/chem/ask.js` | Can'la yazılı ve sesli sohbet, komut |
| `src/chem/lab-room.js`, `kit.js` | Laboratuvar odası, cam malzeme, zaman çizelgesi |
| `src/chem/hand.js` | Eller: `pose('grasp')`, `goal.at` |

Bu dosyaları değiştirmen gerekirse önce Miraç'a sor. Yeni deneyi kataloğa ve sahne listesine Miraç ekler.

## Görevlerin (sırayla)

En önemli farkımız görüntü değil: **öğrencinin anladığını yapay zekaya kanıtlaması.** Bu senin bölümün.

- [x] **1. Can'ı ikna ekranı, yeni tasarımla** (`src/teacher`): renkler, düğmeler ve kartlar `labpad` ile aynı olsun. Öğrenci yazarak ya da sesle anlatır → Can eksik nedeni bulur → özetler → "Hadi tekrar dene" → farklı bir örnekle yeniden sorar. Önce kimya deneyinde (`alkali`) çalışsın.
- [ ] **2. Kişisel ilerleme** (`src/teacher/progress.js`, `createProgress(ctx)` bir `<dialog>` döndürür; düğmeyi Miraç bağlar)
  - Bitirilen deneyler, kanıtlanan ve zorlanılan kavramlar, "ilk cevabım → şimdiki açıklamam", sıradaki öneri.
  - Her sayı gerçek veriden gelir (`experiment:done`, `teacher:persuaded`, `covered` / `missing`). Veri yoksa "Henüz deney yapmadın" yazar.
  - Kayıt yalnız bu bilgisayarda (`localStorage`, `sanal-laboratuvar:ilerleme`). Ad değişince sıfırlanır.
- [ ] **3. Fotosentez deneyi** (`src/bio/`, kimlik `photosynthesis`)
  - Can'ın iddiası: "Işığı yaklaştırdıkça bitki hep hızlanır, sınırı yok!"
  - Öğrenci lambayı su bitkisine yaklaştırır, dakikadaki oksijen kabarcığını sayar. Bir noktada artış durur, çünkü CO₂ yetmez. Karbonat ekleyince yeniden artar.
  - Sorular: Kabarcık hangi gaz? Artış neden durdu? Karanlıkta bitki ne yapar?
  - Evde dene: ıspanak yaprağı, bir bardak su ve pencere.
- [ ] **4. YKS çıkmış soruları:** Miraç gönderecek. Yılı ve sınav adıyla ekle, metni ve cevabı değiştirme; her soruda gerekçe de iste.

Her madde bitince kutuyu işaretle, aynı commit'e ekle ve PR aç. 20 Aralık 08:00'den sonra yeni özellik yok.

## Bitti sayılır

- Deney baştan sona oynanıyor ve diğer iki deneyle aynı görünüyor.
- En az 3 "Neden?" sorusu var; her yanlışta Can özetleyip tekrar denetiyor.
- Ölçülen sayılar formülle uyuşuyor, ağ kapalıyken de çalışıyor.
