# Division 2 – Sohbet Özeti ve Build Planner Proje Planı

> Bu dosya başka bir hesapta devam etmek için hazırlandı. Yeni sohbete ya da Code oturumuna ilk mesaj olarak yapıştır veya dosyayı ekle.
> Not: Oyun değerleri Aralık 2026 (Year 8, Spearfall öncesi/PTS dönemi) itibarıyladır; patch'lerle değişebilir.

---

## 1. Bağlam

- Oyuncu: Blizzelf, SHD 1161, solo PvE ağırlıklı (Heroic/Legendary hedefi)
- Build: Striker's Battlegear (4/6) + St. Elmo's Engine, saf DPS (6 kırmızı core)

### 1.1 Mevcut gear

Oyun videosundaki parça kartlarından (3 Aralık 2026). İlk yazımdan farkı: maskede CHC 5.9 yerine PfE 12.0, dizlik WD 21.4 → 20.9 ve HSD 13.7 → 14.0, dizlik augment'i Atomize → Entropy, Memento'da PfE yok.

| Yuva | Parça | Augment | Core | Attribute'lar |
|---|---|---|---|---|
| Maske | Striker's Mask (Prototype) | Paradox Lv1 | WD 21.1 | CHD 16.9, PfE 12.0 |
| Göğüs | Striker's Harness (Prototype) – Press the Advantage | Quantum Lv1 | WD 20.2 | CHC 8.7, PfE 12.0 |
| Holster | Striker's Holster (Prototype) | Paradox Lv1 | WD 21.0 | CHD 16.8 |
| Dizlik | Striker's Kneepads (Prototype) | Entropy Lv1 | WD 20.9 | HSD 14.0 |
| Eldiven | Tassar Fist Enhancers (Fenris Group AB, High-End) | – | WD 15.0 | CHC 6.0 (recal), HSD 8.2 |
| Çanta | Memento (Exotic) – Kill Confirmed | – | WD 15.0, Armor 170k, Skill Tier 1 | – (gear mod yuvası boş) |

- Prototype parçalarda Expertise: +30% Armor; eldiven ve çantada +10% Armor
- Prototype parça kartlarında gear mod yuvası görünmüyor
- Silah: St. Elmo's Engine (Exotic AR, Actum Est), expertise +10% WD, 3. attribute Accuracy 12%
  - Mod'lar: Conductor Rail (+15% CHD), Insulated Magazine (+40), Insulated Grip (+10% Weapon Handling), Overcharged Muzzle (+15% CHC)
  - 977 RPM, 87 mermi şarjör, reload 1.4 sn (Reload Speed Bonus 60%)
- Specialization: Firewall (aktif), 165/165

### 1.2 Oyun içi stat ekranı (St. Elmo's Engine)

Oyun videosundaki Stats sekmesinden (3 Aralık 2026). Golden test bu ekrana göre.

| Stat | Değer | Breakdown'daki kaynaklar |
|---|---|---|
| Weapon Damage | 129,118 | 6 core, saat, St. Elmo AR core, E.M.I 3, Fenris |
| PvP Weapon Damage | 51,595 | |
| Critical Hit Chance | 64.7% (sınır 60%, 4.7% boşa) | Eldiven, göğüs, Overcharged Muzzle, saat (toplam 39.7; 25'i listede yok) |
| Critical Hit Damage | 143.7% | Holster, maske, Conductor Rail, saat (toplam 68.7; baz 25 dışında 50'si listede yok) |
| Headshot Damage | 97.2% | Eldiven, dizlik, saat + silahın baz HSD'si 55 |
| Armor Damage | 0.0% | |
| Health Damage | 21.0% | St. Elmo |
| Reload Time / Reload Speed Bonus | 1.4 sn / 60.0% | Insulated Grip, Striker 2 parça, saat |
| Accuracy / Stability / Weapon Handling | 47.0% / 35.0% / 25.0% | |
| Armor / Health | 1.1M / 395.0k | |

İlk yazımdaki eski ekran: WD 129,540, CHC 70.6%, CHD 169.7%, HSD 83.2%, Armor/Health 893.6k / 335.3k.

### 1.3 Konuşulanlar ve verilen kararlar

1. **Augment'ler (Prototype Gear):** DPS için en iyileri Echo ve Paradox. Solo'da hayatta kalmak için 1–2 Quantum mantıklı. Augment'ler her yuvaya gelebiliyor ve üst üste biniyor. Raid, Incursion, Dark Zone ve Conflict'te augment'ler kapalı.
2. **Set:** Striker'ın bonusları 4 parçada doluyor. 5. parça bir şey eklemiyor. Chest (Press the Advantage, max stack 100→200) ve backpack (Risk Management) talentleri setin çekirdeği.
3. **Boş 2 yuva:** Saf DPS için Contractor's Gloves ve Fox's Prayer/Overlord dizlik. Solo dayanıklılık için Deathgrips ve Turmoil.
4. **Deathgrips:** Dark Zone'a özel named 5.11 Tactical eldiven. DZ'de targeted loot gloves/5.11 iken farmlanır, PvP istemiyorsan Toxic Dark Zone (PvE). DZ vendor'larına haftalık bakılmalı.
5. **Build incelemesi – yapılacaklar listesi:**
   - [ ] Eldiven: recal'lı CHC 6.0 → CHD 12 (en iyisi, 3 Aralık 2026 hesabı): DPS +%2,5, CHC 58.7, CHD 155.7
   - [ ] ~~Alternatif: dizlik HSD 14.0 → CHD 12~~ geri çekildi (4 Aralık 2026): dizlik prototype ve Ubisoft'un Y8 yama notlarına göre prototype parçalar recal edilemez (Y8S4'ten beri yerine Prototype Schematics var). Web kaynağı, oyundan doğrulanmadı
   - [ ] ~~Göğüs: CHC 8.7 → CHD~~ artık önerilmiyor: CHC 56.0'a iner, DPS sadece +%0,5
   - [x] Atomize → Entropy oldu (Echo değil)
   - [ ] Paradox ve Echo augment'lerini seviye atlat (hepsi Lv1, ilerleme 0%)
   - [ ] Değerlendir: Memento yerine Striker's Pack (Risk Management). Bunu yaparsan dizliği bir DPS named'ine çevir.
   - [ ] Hedef: CHD ~195–200%, CHC 60% sınırında
   - [ ] Kontrol: Armor videoda 1.1M, stat ekranında 893k görünüyordu (loadout farkı?)

---

## 2. Proje: Division 2 Build Planner

### 2.1 Amaç

Gear, silah, mod ve augment'leri seçerek toplam stat'ları, sınır ihlallerini ve yaklaşık DPS'i gösteren, "şu attribute'u şuna recal edersem ne olur?" sorusuna anında cevap veren bir araç.

### 2.2 Önerilen teknoloji

- **TypeScript + React + Vite** (tek sayfa web uygulaması, sonra istenirse masaüstü için Tauri/Electron)
- Veri: sürümlenmiş **JSON** dosyaları (`data/<sezon>/gear.json` vb.), şemayı **Zod** ile doğrula
- Hesap motoru UI'dan bağımsız saf TS modülü olmalı (`/engine`). **Vitest** ile test et.
- Kalıcılık: build'leri `localStorage` + JSON export/import, paylaşım için URL'e encode edilmiş build

### 2.3 Veri modeli (taslak)

```ts
type Slot = "mask" | "chest" | "backpack" | "gloves" | "holster" | "kneepads";
type Rarity = "highEnd" | "named" | "gearSet" | "exotic" | "prototype";
type CoreType = "weaponDamage" | "armor" | "skillTier";

interface AttributeRoll { stat: StatKey; value: number; recalibrated?: boolean }

interface GearItem {
  id: string; name: string; slot: Slot; rarity: Rarity;
  brand?: string;            // brand set id
  gearSet?: string;          // gear set id
  core: { type: CoreType; value: number }[];
  attributes: AttributeRoll[];
  talent?: string;           // chest/backpack talent ya da named/exotic talent
  mod?: AttributeRoll;
  augment?: { id: AugmentId; level: number };
  expertise?: number;
}

interface GearSetDef {
  id: string; name: string;
  bonuses: { pieces: 2 | 3 | 4; effects: Effect[] }[];
  chestTalent?: Effect[]; backpackTalent?: Effect[];
}

interface BrandDef { id: string; name: string; bonuses: { pieces: 1 | 2 | 3; effects: Effect[] }[] }

interface Weapon {
  id: string; name: string; type: "AR" | "SMG" | "LMG" | "MMR" | "Rifle" | "Shotgun" | "Pistol";
  baseDamage: number; rpm: number; magSize: number; reloadSec: number;
  coreAttrs: AttributeRoll[]; attribute?: AttributeRoll; talent?: string;
  mods: AttributeRoll[]; expertise?: number;
}

type AugmentId = "echo" | "paradox" | "quantum" | "amalgam" | "trapper" | "entropy" | "anomaly" | "synesthesia" | "atomize";
```

`Effect`'ler veriyle tanımlanmalı. Mesela `{ stat: "rateOfFire", value: 15 }` ya da koşullu/stack'li etkiler için `{ kind: "stacking", perStack, maxStacks, decay }`. Hesap motoru bunları yorumlamalı.

### 2.4 Hesap motoru

1. **Stat toplama:** core + attribute + mod + brand/set bonusu + expertise + specialization/SHD.
2. **Sınırlar ve uyarılar:** CHC 60% sınırı (fazlasını göster), attribute'ların max roll'a göre yüzdesi (rarity'ye göre: Prototype max değerleri High-End'den yüksek, örn. WD 15 → 22.5, CHC 6 → 9).
3. **Hasar formülü (topluluk modeli, doğrulanmalı):**
   - Additive havuz: gear WD + silah tipi hasarı + brand WD + expertise
   - "Total weapon damage" etkileri (Striker's Gamble vb.) ayrı çarpan
   - Crit: beklenen çarpan = `1 + min(CHC, 0.6) * CHD` (headshot'ta HSD ile birlikte)
   - Armor Damage / Health Damage / Damage to Targets Out of Cover ayrı çarpanlar
4. **DPS tahmini:** mermi başı hasar × (RPM/60) × reload dahil uptime
   - **Paradox:** mermi başı `p` şansla şarjöre 2 mermi ekliyor, efektif şarjör yaklaşık `mag / (1 - 2p)`
   - **Echo:** beklenen ek hasar = şans × hasar (seviyeye göre değer tablosu)
   - **Striker stack simülasyonu:** isabet başına +1 stack, max 100 (Press the Advantage ile 200), decay: 0–50 arası 1/sn, 50–100 arası 2/sn, 100–200 arası 3/sn. Reload ve ıskalama da dahil zaman adımlı simülasyonla ortalama stack hesapla.
   - Risk Management'ın stack başı değeri kaynaklar arasında çelişkili (0.65 → 1% ya da 0.90%). **Oyun içinden doğrula.**
5. **"What-if" motoru:** tek attribute/augment/parça değiştirildiğinde DPS ve stat farkı (Δ) tablosu.

### 2.5 Doğrulama (golden test)

Bölüm 1'deki build test verisi olarak kullanılmalı. Motorun ürettiği değerler oyun içi stat ekranıyla eşleşmeli:
- CHC 64.7%, CHD 143.7%, HSD 97.2%, Health Damage 21.0%, Weapon Damage 129,118 (1.2'deki güncel ekran)
- Fark çıkarsa buradan kalibre et.

### 2.6 Veri kaynakları

- Ubisoft'un açık API'si yok. Veri elle girilecek ya da topluluğun "Division 2 Gear Spreadsheet"inden (Division 2 Discord #build-advice) dönüştürülecek.
- Her sezon için ayrı klasör ve patch notlarına göre değişiklik kaydı tut.
- İlk sürüm için sadece kullanılan parçaları gir: Striker seti, Fenris, Memento, St. Elmo's, ilgili named'ler, augment tablosu.

### 2.7 Yol haritası

| Aşama | İçerik | Durum |
|---|---|---|
| v0.1 | Veri şeması + Striker/Fenris/Memento/St. Elmo verisi, stat toplama, CHC sınır uyarısı, golden test | Bitti |
| v0.2 | UI: 6 yuva + silah seçimi, attribute düzenleme, recal "what-if" | Bitti (katalog yok, bkz. bölüm 3) |
| v0.3 | DPS tahmini + Striker stack simülasyonu + augment etkileri (Echo/Paradox/Quantum) | Bitti (değerler tahmin, bkz. bölüm 3) |
| v0.4 | Build kaydet/paylaş (URL), iki build'i yan yana karşılaştırma | Bitti (bkz. 3.1) |
| v1.0 | Daha fazla gear set/brand verisi, specialization ve SHD watch, mod/oyun modu filtreleri (raid'de augment kapalı vb.) | Kısmen: 37 marka, 30 gear set (4 parça yetenekleri hariç), 291 silah ve 519 gear parçalık katalog , 6 specialization ağacı ve oyun modu bitti; yetenek etkileri eksik (bkz. 3.1, 3.4) |

### 2.8 Açık sorular

- Platform: sadece web mi, masaüstü uygulaması da olacak mı?
- DPS modeli: basit beklenen değer mi yeterli, yoksa zaman adımlı simülasyon mu?
- Veri girişi: elle mi, spreadsheet'ten otomatik dönüştürme script'i mi?

---

## 3. Durum (4 Aralık 2026)

**Masaüstü uygulama (4 Aralık 2026):** arayüz kabuk + beş ekran (Build, Karşılaştır, Kayıtlar, Kütüphane, Ayarlar) + sabit sağ panel olarak yeniden yazıldı; Türkçe ve İngilizce; recal önerisi motorda (`engine/recal.ts`); kayıtlar dışa/içe aktarılıyor; kurulabilir web uygulaması (manifest, service worker, depoda barınan yazı tipleri). 90 test ve typecheck geçiyor. Tasarım ve plan: `docs/superpowers/`. GitHub Pages yayını kullanıcı onayını bekliyor. Sonraki projeler (ayrı): Prototype Schematics verisi, yapay zekâ build danışmanı, Remotion tanıtım videosu.

v0.1–v0.4 ve v1.0'ın bir kısmı yazıldı. div2hub/game-data silah, gear parça ve gear set kataloğu ve specialization ağaçları bağlandı; set, parça ve silah yeteneklerinin metni gösteriliyor; gear ve silah mod'ları ve silahın 3. attribute'u listeden seçiliyor. 68 test ve typecheck geçiyor. Depo: https://github.com/Blizzelf/division2-build-planner (public). Kod yapısı ve kurallar: `CLAUDE.md`.

### 3.1 Verilen kararlar

- Teknoloji: TypeScript + React + Vite + Zod + Vitest (2.2'deki öneri aynen).
- Parçalar build dosyasının içinde duruyor (`builds/blizzelf-striker.json`). Her gear kartında katalogdan parça seçilebiliyor (yuva başına Exotic / Named / Gear Set / High-End grupları, 519 parça). Seçince parça tamamen değişir: core markanın/setin varsayılan core'u, üst değerde; sabit attribute'lar (named, exotic) üst değerde ya da katalogdaki kilitli değerde; seçilebilir attribute'lar boş gelir ("Attribute ekle" ile girilir); expertise, augment ve gear mod'u sıfırlanır. Katalogdaki marka adları wiki adlarına aksansız önek eşleşmesiyle bağlanır ("Golan Gear Ltd" → Golan Gear); bonussuz "Improvised" markası bağlanmaz.
- Gear mod'u: mod yuvası olan parçada (katalogdaki `mod_N` sütunu; maske, göğüs, çanta ve Improvised eldiven/holster/dizlik) 17 mod'dan biri seçilir (`gear/gear_mods.csv`, Offensive / Defensive / Skill grupları). Seçilen mod üst değerinde gelir (CHC 6, CHD 12, HSD 10...), değer elle düzeltilebilir. Elle yazılmış parçada mod yuvası bilgisi yoksa maske/göğüs/çanta varsayılır. Status direnç mod'ları için 7 direnç stat'ı ve Incoming Repairs eklendi; bunlar sadece toplanır, DPS'e girmez.
- Katalog kaynağı: [div2hub/game-data](https://github.com/div2hub/game-data) (CC BY 4.0, 3 Aralık 2026'da bulundu). CSV'ler `data/div2hub/` altına sabit bir commit'ten değiştirilmeden kopyalanıyor (`npm run data:sync`), çeviri `engine/catalog.ts`'te. Silah seçici 291 silahı (hasarsız Cooler hariç) yükler: baz hasar, RPM, şarjör, reload, sabit core'lar üst değerinde, sabit mod'lar. Seçilebilir mod yuvaları (Optics, Magazine, Muzzle, Underbarrel) silahın uyumlu tipine göre süzülmüş listeden seçilir (`weapons/weapon_mods.csv`, 91 mod; negatif stat'larıyla). Takılı mod `weapon.modSlots` içinde adı ve stat'larıyla saklanır. Elle girilen mod satırları ("Mod ekle") ayrıca durur. 3. attribute: 8 named silahta katalogdaki sabit değeriyle gelir; diğerlerinde boş gelir ve 11 seçenekten biri üst değerinde seçilir (`attributes.csv`, weapon-minor; DTOC ve swap speed modelde yok). Sabit attribute arayüzde kilitli değil, elle değiştirilebilir. Gear setler: Striker elle yazılan haliyle kalır, diğer 29 set katalogdan eklenir; 2 ve 3 parça stat bonusları sayılır, 4 parça yetenekleri sayılmaz. Modelde karşılığı olmayan stat'lar (DTOC, swap speed, shield health vb.) atlanır.
- St. Elmo's referans build'i katalogla hizalandı: baz hasar 52.722,8 (kalibre) → 46.917,5, reload 2,4 (tahmin) → 2,24, AR Damage core %15 eklendi. Güncel stat ekranındaki 129.118, WD 133,2 + AR 42 (Fenris 12, core 15, E.M.I 3 15) ile kalibrasyonsuz tutuyor.
- Augment seviye tablosu bilinmediği için augment değeri parçanın üstünde elle girilen yüzde (`augment.value`).
- DPS modeli: stack'ler oturduktan sonraki sürekli ateş. Çatışma başındaki tırmanış sayılmıyor.
- Hasar çarpanı: `1 + CHC×CHD + kafa oranı×HSD` (CHD ve HSD toplanıyor), Striker amplifikasyonu, hedef tipi ve Echo ayrı çarpan.
- Expertise additive WD havuzunda sayılıyor (2.4.3'teki topluluk modeli).
- Kayıt: build'ler tarayıcının localStorage'ında (`d2bp.builds`), ada göre; aynı ad üzerine yazar. JSON dosya dışa/içe aktarma yok.
- Paylaşım: build JSON'u URL-güvenli base64 olarak adresin `#b=` kısmında (~4 KB). Sunucu yok, sıkıştırma yok, sürüm yok: şema değişirse eski bağlantılar açılmaz.
- Karşılaştırma: ayrı iki sütunlu ekran yerine fark tablosunun referansı seçilebilir (dosyadaki build ya da herhangi bir kayıtlı build).
- Marka verisi: 37 markanın 1/2/3 parça bonusu thedivision.fandom.com/wiki/Brand_Sets tablosundan (3 Aralık 2026). Tablo güncel görünüyor (2026 markaları var) ve eski, hafızadaki değerlerden farklı; hafıza yerine wiki kullanıldı. Fenris bu yüzden %10 → %12 AR hasarı oldu ve baz hasar yeniden kalibre edildi.
- Yeni stat'ların çoğu (skill, armor, direnç) sadece toplanıp gösteriliyor. DPS'e giren tek yenisi şarjör yüzdesi.
- Oyun modu: `assumptions.mode`. Raid, Incursion, Dark Zone ve Conflict'te augment'ler DPS'e sayılmıyor (1.3'teki bilgi). Başka mod etkisi (PvP hasar çarpanı vb.) yok.
- Specialization: div2hub'daki 6 ağaç bağlandı (`Build.specialization`: ağaç kimliği ve düğüm adı → kademe; isteğe bağlı alan, eski bağlantılar açılır). Kademe seçilir, puan 165 sınırına ve hub bütçelerine göre sayılır, aşılırsa kırmızı yazar. Sadece "Increases <Stat> by N%" cümleleri stat'a eklenir (silah türü hasarları, stability vb.); koşullu cümleler ("... with Rifles and Marksman Rifles") ve item düğümleri sadece metin. Ağaç sırası (üst düğüm alınmadan alt düğüm) kontrol edilmiyor. Örnek build'in specialization'ı oyun videosundan girildi (3 Aralık 2026): aktif ağaç Firewall, 165/165, bütün düğümleri tam (bkz. 3.3). Golden test artık katalogla (`catalogGame`) birlikte koşuyor.
- SHD Watch ayrı bir özellik olmadı; aynı düzenlenebilir kaynaklardan biri olarak kaldı.

### 3.2 Oyundan doğrulanması gereken değerler

Hepsi arayüzden düzenlenebilir. Gerçek değer gelince build dosyasına yazılacak ve kalibrasyon kovası küçültülecek.

| Değer | Şu an | Nereden |
|---|---|---|
| St. Elmo's baz hasar | 46.917,5 | div2hub kataloğu |
| Fenris 1 parça AR hasarı | %12 | Wiki. Eldivenin marka satırından bakılabilir |
| St. Elmo's AR Damage core'u | %15 | div2hub'da üst değer; silah kartından bakılabilir |
| Kalibrasyon farkı | CHC +25,0, CHD +50,0, Reload Speed +25,0, Magazine Size % +25,0 | Stat ekranı toplamı − Breakdown'da listelenen kaynaklar. Oyun bu kısmın kaynağını göstermiyor (gizli baz değer olabilir). AR ve HSD farkı kalmadı |
| Reload süresi | baz 2,24 sn, efektif 1,40 sn | Baz div2hub kataloğundan. Efektif = baz / (1 + (Weapon Handling + Reload Speed) / 100); stat ekranındaki 1,4 sn ve %60 bonusla tutuyor. Bonusun 25'i Breakdown'da görünmüyor, kalibrasyon kovasında |
| Gizli şarjör yüzdesi | %25 (kalibrasyon kovasında) | Kural oyundan doğrulandı (3.3), kaynağı bilinmiyor: Breakdown'da görünmüyor. Elenenler: SHD Ammo Capacity (yedek cephane), Library'deki Magazine Size %12,5 (3. attribute'un üst değeri, pasif değil), Insulated Magazine (+40) |
| Maske ve göğüsteki Protection from Elites 12,0 | build dosyasında `attributes` içinde | div2hub'da PfE yalnız gear mod'u (üst değer 13). Büyük olasılıkla mod yuvasındaki mod attribute olarak yazılmış; toplamı değiştirmez. Parça kartından bakılabilir |
| Prototype parçalar recal edilebiliyor mu | hayır (öneri motoru atlıyor) | Ubisoft Y8 yama notları (web). Recalibration Station'da dizlik denenerek bakılabilir |
| Paradox yüzdesi (Lv1) | parça başı %1,5 | Forum kırıntısı |
| Risk Management stack değeri | %0,9 | div2hub gear_talents.csv ile aynı (0,65 → 0,9) |
| Silah ve gear set kataloğu | `data/div2hub/` | Topluluk verisi; oyundan doğrulanmadı |
| İsabet / kafa / cana giden pay | %85 / %20 / %25 | Keyfi başlangıç |
| Diğer 36 markanın bonusları | `data/y8/game.json` | Wiki; oyundan doğrulanmadı |

### 3.3 Oyundan doğrulananlar

**Specialization ve silah kartı** (YouTube'a yüklenen 8 oyun videosu, 3 Aralık 2026):

- Aktif ağaç Firewall (hub'ında onay işareti). Altı ağacın hepsi 165/165, kullanılmayan puan 0.
- Firewall'da alınan silah düğümleri: E.M.I 3 (%15 AR), Running the Gun 3 (%15 Shotgun), Gunslinger 3 (%15 Pistol). This is my Rifle, Depleted Rounds, Onslaught, Spray and Pray alınmamış. Diğer bütün düğümler "Fully upgraded"; maliyetleri katalogla toplam 165 tutuyor. Ağaçta katalogda olmayan bir item düğümü daha var: Tactical Short Grip.
- St. Elmo's: 3. attribute Accuracy %12, expertise 10 (+%10 Weapon Damage), core'lar AR %15 ve Health Damage %21, mod'lar Conductor Rail (+%15 CHD), Insulated Grip (+%10 Weapon Handling), Overcharged Muzzle (+%15 CHC), Insulated Magazine (+40 Rounds; Weapon Modding ekranındaki mod kartı, 4 Aralık 2026). Aynı ekranda MAG 87, RPM 978, Total DMG 143,19k (Stats sekmesindeki 129.118'den yüksek; sebebi bakılmadı).
- Şarjör kuralı (Weapon Modding videosu, 4 Aralık 2026): şarjör = aşağı((katalog bazı + mag mod'u) × 1,25). ACR, Born Great ve Carbine 7 (katalogda 30) mod'suz 37, Light Extended 5.56 Mag (+15) ile 56 (+19) gösteriyor; St. Elmo (30 + 40) 87. M1911/The Mop 7 → 8 de tutuyor. Yani yüzde baz + mod toplamına uygulanıyor ve aşağı yuvarlanıyor. Aynı videoda Infantry 5.56 Mag (+%70 Optimal Range) 31 → 53.
- Şarjör yüzdeleri toplanıyor (kullanıcı, 4 Aralık 2026): Fenris 2 parça bonusu oyunda +%32 (wiki %30 diyordu) ve St. Elmo'yu 109 yaptı = aşağı(70 × (1 + 0,25 + 0,32)). Çarpılsaydı 115 olurdu.
- Paradox augment: Striker's Holster ve Striker's Mask'ta, her biri %1,5, toplam %3.

**Gear kartları ve Stats sekmesi** (2 oyun videosu daha, 3 Aralık 2026): 6 parçanın kartı ve Stats sekmesinin silah bölümü Breakdown'larıyla okundu; 1.1 ve 1.2 bu videolara göre yazıldı, golden test yeniden kuruldu.

- Weapon Damage 129.118 kalibrasyonsuz tutuyor; eski ekrandan farkı dizliğin WD'sinin 21,4 → 20,9 olması.
- HSD 97,2 = St. Elmo'nun baz HSD'si 55 (div2hub `hsd`) + 8,2 + 14,0 + saat 20. HSD kalibrasyonu kalktı.
- CHC'deki 5,9 düşüş maskenin CHC'sinin PfE ile değişmesinden. CHC'de listelenmeyen +25 ve CHD'de listelenmeyen +50 (eskiden 76) kaynağı oyunda görünmüyor.

**Tinkering Station Library** (2 oyun videosu, 3 Aralık 2026): silah ve gear attribute'larının en yüksek değerleri ve yetenek metinleri [data/y8/library.md](data/y8/library.md) içinde. Attribute'larda div2hub ile tek fark silah 3. attribute'unda Health Damage (%9,5, div2hub %10). Yeteneklerde 5 sayısal fark var: Soft Spot (%27 / 10 sn, div2hub %19 / 15 sn), Pumped Up (%1, div2hub %1,2), Empathic Resolve (20 sn, div2hub 10 sn), Tech Support (20 sn, div2hub 25 sn), Clutch (yeni mekanik). Oyunda okunan 98 yeteneğin metni (AR sayfası dahil) arayüzde div2hub metninin yerine geçer (`data/y8/talents.json`); yetenekler hâlâ hesaba girmiyor.

**SHD Watch** (oyun içi ekran videosu, 3 Aralık 2026; SHD seviye 1161, her stat 50/50, Scavenging 240 puan):

| Kategori | Stat | Değer | Puan başı |
|---|---|---|---|
| Offensive | Weapon Damage | %10 | 0,2 |
| Offensive | Critical Hit Chance | %10 | 0,2 |
| Offensive | Critical Hit Damage | %20 | 0,4 |
| Offensive | Headshot Damage | %20 | 0,4 |
| Defensive | Total Armor | %10 | 0,2 |
| Defensive | Total Health | %10 | 0,2 |
| Defensive | Hazard Protection | %10 | 0,2 |
| Defensive | Explosive Resistance | %10 | 0,2 |
| Utility | Skill Damage | %10 | 0,2 |
| Utility | Skill Repair | %10 | 0,2 |
| Utility | Skill Haste | %10 | 0,2 |
| Utility | Skill Duration | %20 | 0,4 |
| Handling | Reload Speed | %10 | 0,2 |
| Handling | Ammo Capacity | %20 | 0,4 |
| Handling | Stability | %10 | 0,2 |
| Handling | Accuracy | %10 | 0,2 |

Ayrıca 1000 üstü SHD seviyelerinden gelen can bonusu: +34.830 Health.

Dört Offensive değer daha önce hafızadan girilmişti ve aynı çıktı; bu yüzden kalibrasyon farkı değişmedi (CHC +25,0, CHD +76,0, HSD +41,3 hâlâ açıklanmayı bekliyor). Saldırı dışındaki 12 stat ve can bonusu sadece toplanıp gösteriliyor, DPS'e girmiyor.

### 3.4 Modelde olmayanlar

- Striker dışındaki gear setlerin 4 parça yetenekleri: setler katalogdan seçilebiliyor, metni "Set ve marka bonusları" kartında gösteriliyor ("hesaba girmiyor" etiketiyle), ama etkisi DPS'e girmiyor
- Specialization'ın koşullu talent'ları (One in the Head gibi) ve item'ları (bomba, imza silahı): metin olarak görünüyor, hesaba girmiyor; ağaç sırası kontrolü yok
- SHD Watch'ın seviyeye göre hesabı: örnek build'de tam değerler var (3.3), ama düşük seviyeli bir oyuncu puanlarını elle girer
- Gear talent'larının ve exotic yeteneklerinin etkisi (Coyote's Mask Pack Instincts, Memento Kill Confirmed vb.): parça kartında adı ve oyundaki metni görünüyor, etkisi hesaba girmiyor
- Prototype parçalar: prototype nadirliği katalogda ayrı satır değil
- Accuracy ve Stability'nin isabete etkisi: isabet elle girilen varsayım. (Reload Speed ve Weapon Handling reload süresine giriyor.)
- Max roll yüzdesi ve değer sınırı kontrolü (2.4.2)
- Memento Kill Confirmed buff'ı, Actum Est şok mermisi ve diğer silah yetenekleri: metinleri kartlarda görünüyor, etkisi hesaba girmiyor
- Echo, Paradox, Quantum dışındaki augment'ler
- Out-of-cover hasarı, armor hesabı (prototype expertise +%30 armor saklanıyor ama toplanmıyor)
- Kaydedilmemiş değişiklik uyarısı: "Aç" düğmesi o anki düzenlemeyi sormadan değiştirir
