# GÖREV: BİLTAG Hackathon "Sanal Laboratuvar" projesinin temelini kur

Bu dosya projenin TAM tarifidir. Önce hepsini oku. Sonra en alttaki "SENİN İŞİN" bölümündeki
adımları uygula. Bu dosyayı repoya `PROJE_BRIEF.md` olarak da kaydet, ekibin tüm yapay zeka
araçları (Claude Code, Codex, Gemini) bunu okuyacak.

---

## 1. Bağlam ve hedef

- Etkinlik: BİLTAG Hackathon 2026, Fırat Üniversitesi, Elazığ, 19-20 Aralık 2026 (36 saat,
  kodlama etkinlikte başlar). Tema: Eğitim eşitliğinde yapay zeka.
- Seçilen alt tema: **Alt Tema 1 — Engelsiz Erişim: Eğitim Herkese Ulaşsın → 07 Sanal Laboratuvar**.
  Odak soru: "Kim dışarıda kalıyor?" Cevabımız: laboratuvarı olmayan okulların öğrencileri.
- Hedef: **ilk 3'e girmek**. Jüri ürünü masa başında bizzat deneyecek. Bu yüzden ilk 30
  saniyedeki etki, uçtan uca çalışan tek akış ve sesli yapay zeka hoca en önemli şeylerdir.
- Ekip: 3 kişi (hepsi yazılım mühendisliği öğrencisi). Araçlar: Claude Code, Codex, Gemini.
  Herkes birbirinden bağımsız çalışabileceği 3 modül geliştirir. Kimse kimseyi beklemez.
- Dil: arayüz metinleri ve hoca konuşması TÜRKÇE. Kod, değişken ve dosya adları İngilizce.
- Her şey serbest: teknoloji, kütüphane, API seçiminde kısıt yok. Sonucu en iyi yapan seçilir.

## 2. Ürün: öğrenci ne yaşar (sahne sahne)

**Sahne 1 — Hub laboratuvarı (standart laboratuvar ortamı)**
1. Öğrenci laboratuvarda "doğar", gözlerini açar. Başta öğrenci bir **isim** girer/alır; HUD ve
   hoca bu ismi kullanır.
2. **WASD + fare** ile gezer, yürür.
3. Hub'da şu kapılar vardır: **Fizik laboratuvarı, Kimya laboratuvarı, Biyoloji laboratuvarı**.
   Ayrıca astronomi/gezegenleri anlatan bir **gezegen laboratuvarı** eklenebilir (öğrenci oraya
   ışınlanır).
4. Ayrı bir **laboratuvar kuralları alanı** vardır. Burada öğrenci **önlüğünü, gözlüğünü,
   eldivenini takar**. Takma animasyonları çok net görünmelidir (ne takıldığı açık seçik
   anlaşılsın).

**Sahne 2 — Fizik laboratuvarı**
1. Öğrenci fizik kapısına girer: "Fizik laboratuvarına ışınlandınız." Güzel, yürünebilen bir
   laboratuvar sahnesi, içinde birkaç deney istasyonu vardır.
2. Öğrenci deneyi **kendisi yapabilir** ve ayrıca **hazırlanmış deney gösterimlerini izleyebilir**.
3. Deney 1 — **Yerçekimi**: "Dünya'da yerçekimi bu, Mars'ta bu." Öğrenci Mars'a ışınlanır,
   yerçekimini orada ölçer, gerekli grafikleri çizer, sonra fizik labına geri döner.
4. Deney 2 — **Tüy ve gülle (demir top)**: Vakumlu bir ortama ışınlanır. Demir topu ve tüyü aynı
   anda bırakır, aynı anda yere düştüklerini görür.

**Sahne 3 — Yapay zeka hocaya anlatma (sesli sohbet)**
1. Deneyden sonra öğrenci laboratuvarda deneyi tartışır ve **ne anladığını yapay zeka hocaya
   anlatır**. Bu **sessiz/sesli sohbet** şeklinde olacak (API ile). Jüri için etkileyici olacağından
   **sesli sohbet çok önemli**; yazılı mod yedek olarak dursun.
2. Hoca "olmadı, tekrar düşün" diyerek yönlendirir (direktif verir).

**Sahne 4 — Soru ve ikna**
1. Deneyle ilgili bir **ÖSYM/LGS/YKS tarzı soru** gelir (kendi yazacağımız sorular; gerekirse
   çıkmış soru). Öğrenci çözer ve bir şık işaretler.
2. Şık **doğru olsa bile cevap hemen "doğru" sayılmaz**. Önce öğrenci cevabını hocaya
   **anlatmalı ve hocayı ikna etmeli**. İkna ederse soru doğru kabul edilir.
3. Yanlışsa ya da ikna edemezse: öğrenci **30 saniyelik bir tur/deneyi tekrar çözer**, sonra
   soruyu yeniden çözer. Doğru yaparsa tekrar anlatır.
4. Başarırsa ekrana bir **bilgi kartı** basılır: ilgili formül/deney, gerçek hayatla bağlantısı.
   Amaç: öğrenci formülü ve deneyi gerçek hayatla bağdaştırarak öğrenir.

## 3. Modüller (3 bağımsız parça)

| Modül | İçerik | Araç önerisi |
|---|---|---|
| **A — Dünya ve gezinme** | Hub laboratuvarı, isim girişi, WASD yürüme, kapılar, ışınlanma, laboratuvar kuralları alanı (önlük/gözlük/eldiven animasyonları), sahne yöneticisi, (opsiyonel) gezegen lab | Claude Code (taban + A) |
| **B — Fizik laboratuvarı ve deneyler** | Fizik lab sahnesi, deney istasyonları, yerçekimi deneyi (Dünya↔Mars), tüy-gülle (vakum), ölçüm toplama, grafik çizme, deney sonucunu JSON çıkarma | Codex |
| **C — Yapay zeka hocası ve öğrenme akışı** | Sesli/yazılı sohbet, API proxy, kavram listesi ve puanlama, soru bankası, anlat→ikna akışı, 30 sn tekrar deneyi, bilgi kartı, ilerleme | Gemini |

## 4. Altyapı: açık kaynak AEGIS reposu

- Repo: https://github.com/Mnilax/aegis (Three.js + WebGL, JS; Node 24, `npm run setup`, `npm start`).
- Lisans: **AEGIS Attribution License**. Kullanım, değişiklik ve satış serbest; lisans dosyası
  korunacak ve uygulamada bir "Hakkında" ekranında projeye ve yazara link ile kredi verilecek.
- Repo bir uçuş + savaş oyunu. Biz sadece **render, sahne, kontrol (klavye/fare/dokunmatik),
  HUD ve tek dosya offline build** altyapısını kullanacağız. Şehir, yıkım, savaş, zırh, görev
  sistemlerini KALDIR. Eğitim ürününde şiddet içeriği kalmayacak.
- `npm run create-game -- ../proje-adi` komutu temiz bir başlangıç şablonu üretir; bunu veya
  repoyu sadeleştirmeyi kullan.
- Önemli: kontroller uçuş için yazılmış. Biz **yerde yürüyen karakter** istiyoruz. Fizik
  (yerçekimi, eğik atış vb.) oyunun fiziğinden değil, **kendi yazacağımız küçük kodla** hesaplanır.

## 5. Sözleşmeler (herkes bunlara BİREBİR uyar)

**Sahne arayüzü**: her sahne `{ id, init(ctx), enter(params), update(dt), exit(), dispose() }`
döndürür. `ctx` içinde: renderer, scene, camera, input, bus, store.

**Olaylar (bus)**
- `scene:goto` { to: "hub" | "physics-lab" | "chem-lab" | "bio-lab" | "planet-lab", params? }
- `experiment:done` { experimentId, planet, g, measurements, graphData }
- `teacher:open` { experimentId, result }
- `teacher:persuaded` { experimentId, questionId }
- `card:unlocked` { cardId }

**Deney sonucu**: `{ experimentId: string, planet: "earth"|"mars"|"vacuum", g: number,
measurements: object, graphData: Array<{x:number, y:number, label?:string}> }`

**Soru**: `{ id, experimentId, stem, options: string[], correct: number, conceptIds: string[] }`

**Hoca API**: `POST /api/teacher { experimentResult, question?, studentMessage, history }`
→ `{ reply: string, covered: string[], missing: string[], persuaded: boolean }`

**Öğrenci profili (store)**: `{ name, completedExperiments: string[], cards: string[] }`

JS kullanılıyorsa bu tipleri JSDoc `@typedef` ile tanımla. Sözleşmeyi değiştirmek gerekirse
önce ekibe sor.

## 6. Yapay zeka hoca (C modülü) — ayrıntı

- Kimlik: Mars Araştırma Üssü'nde çalışan **kuşkucu fizik hocası**. Türkçe, en fazla 3 cümle,
  samimi ama sorgulayıcı. Öğrencinin ismini kullanır.
- İlk iddiası yanlıştır: "Mars'ta cisimler daha yavaş düşer, menzil de kısalır." Doğrudan cevabı
  söylemez, ipucu verir ("Ölçtüğün uçuş süresine tekrar bak"). Öğrencinin ölçtüğü sayıları
  (g, süre, menzil) kullanır ve doğruluğunu kontrol eder. Hatalı bilgiyi nazikçe düzeltir.
- Her turda model **JSON** döner: `{ reply, covered[], missing[], persuaded }`. Kontrol edilen
  kavramlar sabit bir listedir (ör. `g_mars_kucuk`, `kutle_etkilemez`, `sure_g_ile_ilgili`,
  `menzil_formulu`). **`persuaded` kararı kodda verilir**: zorunlu kavramların hepsi `covered`
  içindeyse true. Modelin keyfine bırakma.
- Her çağrıda deneyin ölçüm değerlerini komuta ekle.
- API anahtarı **asla istemci kodunda olmayacak**. Küçük bir proxy (Express ya da Cloudflare
  Worker) ve `.env` kullan. Model: hızlı/ucuz bir model (ör. `claude-haiku-5-5`), isteğe bağlı
  daha güçlüsü. Streaming aç. API hata verirse hazır bir yedek cevap göster, demo durmasın.
- **Ses (jüri için kritik)**: V1 = Web Speech API (`tr-TR`) ile ses tanıma + LLM + `speechSynthesis`.
  Bas-konuş (düğme/boşluk tuşu basılı tutulunca), hoca konuşurken mikrofon kapalı, öğrencinin
  sözü ekranda canlı yazıya dökülür, yazılı mod her zaman yedek. V2 = daha doğal TTS servisi.
  V3 = canlı ses API'si (ör. Gemini Live). Önce V1'i bitir.
- Mikrofon izni için sayfa `localhost` ya da HTTPS üzerinden açılmalı. Demo tarayıcısı Chrome.

## 7. Kapsam ve öncelik

**P0 — 12 saatlik çekirdek (uçtan uca bir tur)**
- Hub, isim, WASD yürüme, fizik kapısı, ışınlanma.
- Laboratuvar kuralları alanı: önlük, gözlük, eldiven. Basit versiyon (eşya takılır, kısa ve
  net geçiş animasyonu). Rig'li gerçek karakter animasyonu P1.
- Fizik lab: yerçekimi (Dünya g≈9,8; Mars g≈3,7) ve tüy-gülle (vakum), ölçüm ve grafik.
- Sesli (V1) + yazılı hoca, ikna puanlaması, soru akışı, 30 sn tekrar deneyi, bilgi kartı.

**P1 — cila**
- Mars: turuncu gökyüzü, toz parçacıkları, düşük yerçekimi hissi. Deney anında yavaş çekim tekrar.
- HUD'da Dünya ve Mars değerlerinin yan yana karşılaştırması. Hoca avatarının konuşma animasyonu.
- Rig'li önlük/gözlük/eldiven animasyonları. Hazırlanmış deney gösterimlerini izleme modu.

**P2 — yetişirse**
- Kimya ve biyoloji laboratuvarları (ilk sürümde kapı var, içeride "Yakında" levhası).
- Gezegen laboratuvarı (gezegenleri anlatan, ışınlanılan alan). Ses V2/V3. Geniş soru bankası.

## 8. Kalite ve teslim

- Chrome (masaüstü), düşük/orta seviye dizüstünde akıcı çalışmalı.
- **Offline çalışan tek dosya build'i** (AEGIS'in `dist` çıktısı gibi) + 60-90 sn'lik **yedek demo
  videosu** hazır olacak. Jüri salonunda internet düşebilir.
- Demo senaryosu (60-90 sn): isim gir → kuralları gör, önlüğü/gözlüğü/eldiveni tak → fizik kapısı →
  yerçekimi deneyi (Dünya→Mars) → grafik → hocaya sesle anlat → ikna → soru → bilgi kartı.
- Sunum cümlesi: "Türkiye'de binlerce okulda laboratuvar yok. Biz öğrenciyi Mars'a götürüyoruz,
  deneyi yaptırıyoruz ve anlatamazsa öğrenmediğini kanıtlıyoruz."

## 9. Çalışma düzeni

- Tek repo, her modül kendi klasöründe (`src/hub`, `src/physics`, `src/teacher`), her kişi
  kendi dalında çalışır, sadece kendi klasörüne dokunur. Küçük commit'ler.
- Her modülün bağımsız dev sayfası olacak: `/dev/hub`, `/dev/physics`, `/dev/teacher`. Diğer
  modüller yokken sahte veriyle test edilir (A→ B yoksa boş sahne açar; B→ olayı konsola yazar;
  C→ sahte deney sonucu JSON'u ile çalışır).
- Entegrasyon noktaları: 14:30 yürüyen karakterli taban repoda, 20:00 A↔B bağlantısı,
  01:00 üç modül uçtan uca bir tur. Sonrası cila, hata ayıklama, sunum.

---

## SENİN İŞİN (bu görevde sadece iskelet; modül içlerini YAZMA)

1. Repoyu klonla, çalıştır (`npm run setup`, `npm start`). `src/` yapısını incele ve yeniden
   kullanılabilir parçaları kısa bir listeyle raporla.
2. `create-game` ile starter oluştur ya da repoyu sadeleştir. Savaş/şehir/zırh/görev kodunu çıkar.
   Render, input, HUD ve tek dosya (offline) build'ini koru.
3. Uçuş kontrolünü kaldır. Yerde WASD + fare ile yürüyen karakter ekle (zemin çarpışması, düz
   zemin, temel ışık, rahat hız ve kamera).
4. Sahne yöneticisi ve olay yolu (event bus) yaz. Bölüm 5'teki sözleşmeye birebir uy.
5. Üç stub modül oluştur: `src/hub`, `src/physics`, `src/teacher`. Her biri sahne arayüzünü
   gerçekleştirsin, içi boş ya da basit placeholder olsun.
6. Bağımsız dev sayfalarını ekle: `/dev/hub`, `/dev/physics`, `/dev/teacher`.
7. Kök dizine `CONTRACTS.md` (sözleşmeler, klasör yapısı, çalıştırma komutları), `AGENTS.md` ve
   `CLAUDE.md` yaz: her modülün sahibi yalnızca kendi klasörüne dokunur, sözleşme değişikliği
   ekibe sorulur. Bu dosyayı `PROJE_BRIEF.md` olarak da kaydet.
8. "Hakkında" ekranına AEGIS kredisini koy, LICENSE dosyasını koru.
9. Küçük commit'ler at, `main`'e it, ne yaptığını 10 maddeyi geçmeyen özetle bildir.

Kısıtlar: 60-90 dakikada bitmesi hedef. Takılırsan en basit çalışan çözümü seç, sorma, kararı
raporda belirt. Şiddet içeriği bırakma. API anahtarı istemci koduna girmesin.

**Tamamlandı sayılır**: `npm start` ile açılıyor ve yürüyen karakter çalışıyor; `/dev/hub`,
`/dev/physics`, `/dev/teacher` açılıyor; `scene:goto` ile hub↔physics geçişi stub'larla çalışıyor;
`CONTRACTS.md`, `AGENTS.md`, `CLAUDE.md`, `PROJE_BRIEF.md` yazılı; lisans ve kredi yerinde.
