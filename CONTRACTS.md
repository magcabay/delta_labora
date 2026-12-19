# Sözleşmeler

Kaynak: PROJE_BRIEF.md bölüm 5. Tipler: `src/core/contracts.js`. **Değiştirmeden önce ekibe sorun.**

## Klasörler

| Klasör | Sahibi |
|---|---|
| `src/hub` | A · Miraç |
| `src/planet` (yerçekimsiz uzay) | A · Miraç |
| `src/physics` | B · Ahmet |
| `src/teacher` (sunucu kodu `server/` içinde) | C · Akın |
| `docs/DURUM.md` | Herkes, yalnız kendi bölümünü |
| `src/core`, `src/dev`, `src/main.js`, `scripts`, `test` | Ortak; değişiklik ekibe sorulur |

## Sahne

`{ id, init(ctx), enter(params), update(dt), exit(), dispose() }` · `dt` saniyedir.
`ctx = { renderer, scene, camera, input, bus, store }`

`init` bir kez çalışır. `enter` eklediğini `exit` kaldırır. Hoca aynı arayüzü kullanır,
ama sahne değil, `teacher:open` ile açılan bir katmandır.

## Olaylar

| Olay | Veri | Gönderen |
|---|---|---|
| `scene:goto` | `{ to, params? }` · to: `hub`, `physics-lab`, `chem-lab`, `bio-lab`, `planet-lab` | Herkes |
| `experiment:done` | Deney sonucu | B |
| `teacher:open` | `{ experimentId, result }` | B |
| `teacher:persuaded` | `{ experimentId, questionId }` | C |
| `card:unlocked` | `{ cardId }` | C |

`bus.on(olay, fn)` aboneliği iptal eden bir fonksiyon döndürür.

## Veri

- **Deney sonucu:** `{ experimentId, planet: "earth"|"mars"|"vacuum", g, measurements, graphData: [{ x, y, label? }] }`
- **Deney kimlikleri:** `gravity`, `feather-ball`, `circuit`, `orbit`, `alkali`
- **Soru:** `{ id, experimentId, stem, options, correct, conceptIds }`
- **Hoca API:** `POST /api/teacher { experimentResult, question?, studentMessage, history }` → `{ reply, covered, missing, persuaded }`
- **store:** `name`, `look` (karakter kimliği), `completedExperiments`, `cards` okunur; `store.set({ name })` ile yazılır.
  Biten deneyleri ve kartları çekirdek, olaylardan kendisi kaydeder. `store.reset()` yeni ziyaretçi içindir.

## Hazır yardımcılar (`src/core`)

- `getPlayer(ctx)`: `enter({ bounds, colliders, spawn, gravity })`, `update(dt)`, `exit()`.
  Eşya `player.character.anchors` noktalarına takılır ve sahne değişince üstte kalır.
- **Yerçekimsiz uçuş:** `player.enter({ ..., gravity: 0 })`. WASD bakılan yöne iter, Boşluk yükseltir, C alçaltır, Shift hızlandırır, X frenler. İtki kesilince hız sabit kalır.
- `createRoom({ theme })`: `physics`, `chemistry` veya `biology` temalı, dolaplı oda, `addBench`, `addDoor`, `addSign`, `update(dt)`.
- `createCan()`: robot Can. `setMood`, `wave(sn)`, `talking = true`, `update(dt, bakılacakNokta)`.
- `createLesson()`: Can ile birlikte, malzeme getirerek yapılan deney. Örnek: `/dev/lesson`.
- `speak()`, `narrate()`, `hush()`: Can'ın sesi, bkz. [docs/SES.md](docs/SES.md). Sunucu ucu: `POST /api/speech { text }`.
- `createPortal()`, `createSign()`, `createSpace()`: ışınlanma halkası, cam etiket, uzay arka planı.
- `createInteractions(ctx, player.position)`: yaklaşınca kendiliğinden çalışan noktalar. Öğrencinin karar vermesi gerekiyorsa `auto: false` (tıklama veya E).
- `hud.toast(metin)`: kısa bildirim.
- Açık bir `<dialog>` yürümeyi kendiliğinden durdurur.
- `.jpg .png .webp .glb .mp3` dosyaları `import` edilince offline build'e gömülür.

## Ekibin karar vereceği konular

- Ana salondaki ekran deneyi doğrudan başlatır: `scene:goto { to, params: { play: experimentId } }`.
- 30 saniyelik tekrar deneyini C nasıl başlatacak? Öneri: `scene:goto { to: "physics-lab", params: { retry: experimentId } }`.
- `measurements` alan adları. İskelette `height`, `fallTime`, `ballTime`, `featherTime` var.
- Hoca yanıtında streaming istenirse API sözleşmesi genişletilmeli.
- Görsellerde Ay da var, ama sözleşmedeki ortamlar `earth`, `mars`, `vacuum`. Ay istenirse `moon` eklenmesine ekip karar vermeli.
