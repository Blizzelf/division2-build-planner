# Masaüstü Uygulama Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tek sayfalık Build Planner arayüzünü, solda menüsü ve sağda sabit stat paneli olan, Türkçe/İngilizce, kurulabilir bir masaüstü web uygulamasına çevirmek ve recal önerisini motora eklemek.

**Architecture:** `engine/` saf TypeScript olarak kalır; tek yeni motor işlevi recal önerisidir. `src/App.tsx` (826 satır) bir kabuk, beş ekran, bir sağ panel ve ortak parçalara bölünür; build durumu tek bir bağlamda (context) tutulur. Metinler `src/i18n.ts` sözlüğünden gelir. Kurulum `vite-plugin-pwa`, yayın GitHub Pages ile yapılır.

**Tech Stack:** TypeScript 7, React 19, Vite 8, Zod 4, Vitest 5. Yeni bağımlılıklar: `@fontsource/barlow`, `@fontsource/barlow-condensed`, `vite-plugin-pwa` (+ `workbox-build`, `workbox-window`).

**Spec:** [docs/superpowers/specs/2026-12-04-masaustu-uygulama-design.md](../specs/2026-12-04-masaustu-uygulama-design.md)

## Global Constraints

- Arayüz hesap yapmaz, yalnız `engine/` çağırır. Motor değişikliği önce testle başlar (kırmızıyı gör, sonra kod).
- Mevcut 71 test ve golden test yeşil kalır. Her görevin sonunda `npm test` ve `npm run typecheck` geçer, sonra commit + push (`main`).
- `Build` şemasına yalnız `.optional()` alan eklenir. Eski `#b=` bağlantıları ve `d2bp.builds` kayıtları açılır.
- Stat, parça, marka, set ve yetenek adları ile oyun metinleri iki dilde de İngilizce kalır. Yeni her arayüz metni `tr` ve `en` sözlüğüne birlikte girer.
- Sayılar dile göre: `tr-TR` ya da `en-US`. Yüzdeler 0–100 saklanır.
- Renkler (spec'ten, birebir): zemin `#20241F`, yüzey `#2A2F28`, çizgi `#3D443A`, metin `#ECE7DA`, ikincil `#A3A894`, vurgu `#F0701A` (yalnız seçili öğe ve ana eylem), Exotic `#E4572E`, High-End `#E0B13A`, Gear Set `#6FAF5E`, Named `#C9972E`, Prototype `#8FB3C9`.
- Yasak görünüm: mor/lacivert geçiş, neon mavi ya da camgöbeği parıltı, blur, gölge, gradyan, oyunun logosu ya da görseli.
- Yazı: Barlow (gövde) ve Barlow Condensed (sayı, başlık), depoda barınır; dış adrese istek kalmaz.
- Commit: `git commit -F <dosya>`; e-posta depodaki noreply ayarı; sır ya da kişisel bilgi girmez.
- Yayını açmak (GitHub Pages) kullanıcıya ayrıca sorulur.

## Review Focus

1. **Eski bağlantı ve eski kayıt:** `fixed` alanı olmayan build çözülür ve aynen geri kodlanır. Test: Task 1.
2. **Bozuk içe aktarma dosyası:** JSON olmayan metin, dizi yerine nesne, yarısı bozuk dizi; uygulama çökmeden geçerli olanları alır, kaç kayıt alındığını söyler. Test: Task 5 (`mergeBuilds`, `parseSavedBuilds`).
3. **Depolama kapalı (gizli pencere):** dil seçimi ve kayıt okuma hata fırlatmaz, varsayılana düşer. Test: Task 2 (`pickLang(null, …)`), elle kontrol Task 5.
4. **Önerilecek parça yok:** boş gear, tamamı prototype/exotic build; `recalSuggestions` `[]` döner, panel sebebini yazar. Test: Task 1.
5. **Uzun adlar ve dar pencere:** "Ceska Vyroba s.r.o. Kneepads" gibi adlar kutucuğu taşırmaz; 1000 px genişlikte yatay kaydırma çıkmaz. Elle kontrol: Task 4 ve Task 5.

## Dosya yapısı

```
engine/recal.ts            recal önerisi (yeni)
engine/recal.test.ts
engine/share.ts            + mergeBuilds
engine/catalog.ts          + readGearAttributes, fixed işareti
engine/div2hub.ts          + catalogGearAttributes
engine/schema.ts           Roll.fixed (optional)
src/i18n.ts                sözlük, pickLang, makeT, fmtNumber
src/i18n.test.ts
src/state.tsx              AppProvider + useApp (build, referans, kayıtlar, dil)
src/labels.ts              LABEL, FLAT, effect, yuva ve nadirlik anahtarları
src/ui.tsx                 Num, Field, RollRow, Talent, Compare
src/App.tsx                kabuk: üst şerit, sol menü, ekran seçimi, sağ panel
src/StatPanel.tsx          sağ panel
src/screens/BuildScreen.tsx
src/screens/CompareScreen.tsx
src/screens/SavedScreen.tsx
src/screens/LibraryScreen.tsx
src/screens/SettingsScreen.tsx
src/editors/WeaponEditor.tsx, GearEditor.tsx, SpecEditor.tsx,
            SourcesEditor.tsx, AssumptionsEditor.tsx, SetsList.tsx
src/tokens.css             renk, yazı, aralık değişkenleri
src/app.css                bileşen stilleri (yeniden yazılır)
public/icon.svg            uygulama simgesi (kendi çizimimiz)
.github/workflows/pages.yml
```

---

### Task 1: Recal önerisi (motor)

**Files:**
- Create: `engine/recal.ts`, `engine/recal.test.ts`
- Modify: `engine/schema.ts:58-62` (Roll), `engine/catalog.ts` (`readGear` içindeki `attributes`, yeni `readGearAttributes`), `engine/div2hub.ts`, `engine/catalog.test.ts`, `engine/share.test.ts`

**Interfaces:**
- Produces:
  ```ts
  // engine/recal.ts
  type Gear = Build["gear"][number];
  type Roll = Gear["attributes"][number];
  export interface RecalSuggestion { slot: Gear["slot"]; index: number; from: Roll; to: Roll; dps: number; gain: number } // gain: şimdiki DPS'e göre yüzde
  export function recalEligible(g: Gear): boolean; // rarity highEnd | named | gearSet
  export function recalSuggestions(build: Build, game: GameData, candidates: Roll[], limit?: number): RecalSuggestion[]; // limit varsayılan 3
  // engine/catalog.ts
  export const readGearAttributes: (csv: string) => { category: string; roll: Roll }[]; // attributes.csv, compatibility "gear-minor", range_max
  // engine/div2hub.ts
  export const catalogGearAttributes: { category: string; roll: Roll }[];
  ```
- `Roll` şemasına `fixed: z.boolean().optional()` eklenir.

- [ ] **Step 1: Başarısız testleri yaz** (`engine/recal.test.ts`; `game`, `base`, `vary`, `piece` yardımcıları `engine/dps.test.ts:8-15` ile aynı kurulur; `candidates` = CHC 6, CHD 12, HSD 10, Weapon Handling 8)

```ts
it("referans build: tek aday eldiven, en iyisi CHC 6 → CHD 12, yaklaşık +%2,5", () => {
  const r = recalSuggestions(base, game, candidates);
  expect(r.length).toBeGreaterThan(0);
  expect(r.every((s) => s.slot === "gloves")).toBe(true);
  expect(r[0]).toMatchObject({ slot: "gloves", from: { stat: "criticalHitChance", value: 6 }, to: { stat: "criticalHitDamage", value: 12 } });
  expect(r[0].gain).toBeCloseTo(2.52, 1);
  expect(r[0].dps).toBeCloseTo(dps(base, game).dps * (1 + r[0].gain / 100), 0);
});
it("sıralı, yalnız kazanç getirenler, en çok limit kadar", () => {
  const r = recalSuggestions(base, game, candidates, 2);
  expect(r.length).toBeLessThanOrEqual(2);
  expect(r.every((s) => s.gain > 0)).toBe(true);
  expect(r.map((s) => s.gain)).toEqual([...r.map((s) => s.gain)].sort((a, b) => b - a));
});
it("parçada zaten olan stat önerilmez (eldivende HSD var)", () => {
  expect(recalSuggestions(base, game, candidates, 99).some((s) => s.to.stat === "headshotDamage")).toBe(false);
});
it("recal işareti yoksa attribute'lar tek tek denenir: eldiven HSD 8,2 → CHD 12 öne geçer", () => {
  const b = vary((b) => piece(b, "gloves").attributes.forEach((a) => delete a.recalibrated));
  const r = recalSuggestions(b, game, candidates, 99);
  expect(r[0]).toMatchObject({ from: { stat: "headshotDamage" }, to: { stat: "criticalHitDamage", value: 12 } });
  expect(r[0].gain).toBeCloseTo(2.7, 1);
});
it("sabit attribute denenmez", () => {
  const b = vary((b) => {
    const g = piece(b, "gloves");
    g.attributes.forEach((a) => delete a.recalibrated);
    g.attributes.find((a) => a.stat === "headshotDamage")!.fixed = true;
  });
  expect(recalSuggestions(b, game, candidates, 99).every((s) => s.from.stat === "criticalHitChance")).toBe(true);
});
it("prototype ve exotic parçalar için öneri yok", () => {
  const b = vary((b) => void (piece(b, "gloves").rarity = "prototype"));
  expect(recalSuggestions(b, game, candidates)).toEqual([]);
  expect(recalSuggestions({ ...base, gear: [] }, game, candidates)).toEqual([]);
});
it("girdi build'i değişmez", () => {
  const before = JSON.stringify(base);
  recalSuggestions(base, game, candidates);
  expect(JSON.stringify(base)).toBe(before);
});
```

`engine/catalog.test.ts`'e ekle:

```ts
it("katalogdan gelen sabit gear attribute'u fixed işaretli", () => {
  const all = catalogGear.flatMap((g) => g.attributes);
  expect(all.length).toBeGreaterThan(0);
  expect(all.every((r) => r.fixed === true)).toBe(true);
});
it("gear attribute üst değerleri: CHC 6, CHD 12, HSD 10, Weapon Handling 8", () => {
  const max = (stat: string) => catalogGearAttributes.find((a) => a.roll.stat === stat)?.roll.value;
  expect([max("criticalHitChance"), max("criticalHitDamage"), max("headshotDamage"), max("weaponHandling")]).toEqual([6, 12, 10, 8]);
});
```

`engine/share.test.ts`'e ekle (Review Focus 1):

```ts
it("fixed alanı olmayan eski build çözülür ve aynen geri kodlanır", () => {
  const old = Build.parse(buildJson); // dosyada fixed yok
  expect(decodeBuild(encodeBuild(old))).toEqual(old);
});
```

- [ ] **Step 2: Kırmızıyı gör.** Run: `npx vitest run engine/recal.test.ts engine/catalog.test.ts engine/share.test.ts`. Expected: recal ve catalog testleri FAIL ("recalSuggestions is not a function" / `fixed` undefined); share testi geçebilir.
- [ ] **Step 3: `Roll`'a `fixed` ekle; `readGear`'da `attributes` rolllerine `fixed: true` koy; `readGearAttributes` ve `catalogGearAttributes` yaz.** `readWeaponAttributes` (catalog.ts:83) ile aynı kalıp, uyumluluk `gear-minor`, `category` sütunu taşınır.
- [ ] **Step 4: `recalEligible` ve `recalSuggestions` yaz.** Her uygun parçada denenecek dizinler: `recalibrated` işaretli varsa yalnız o, yoksa `fixed` olmayanların hepsi. Her dizin × her aday için build'in kopyasında o attribute'u adayla değiştir (`recalibrated: true` ile), `dps()` çağır. Atla: adayın stat'ı parçada zaten varsa (değiştirilen attribute'un kendisi dahil). `gain <= 0` olanlar atılır, DPS'e göre azalan sıralanır, `limit` kadar döner.
- [ ] **Step 5: Yeşili gör.** Run: `npm test` ve `npm run typecheck`. Expected: hepsi PASS (71 + yeni testler). Mevcut bir catalog testi `fixed` yüzünden `toEqual` ile kırılırsa beklenen değere `fixed: true` eklenir.
- [ ] **Step 6: Commit + push.** Mesaj: `Recal önerisi: motor işlevi, Roll.fixed, gear attribute üst değerleri`.

---

### Task 2: Dil altyapısı

**Files:**
- Create: `src/i18n.ts`, `src/i18n.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type Lang = "tr" | "en";
  export const LANG_STORE = "d2bp.lang";
  export const dict: { tr: Dict; en: Dict };            // en: typeof tr; eksik anahtar derlenmez
  export type Key = keyof Dict;
  export function pickLang(stored: string | null, navigatorLang: string): Lang; // stored "tr"|"en" ise o; yoksa navigatorLang "tr" ile başlıyorsa "tr", değilse "en"
  export function makeT(lang: Lang): (key: Key, vars?: Record<string, string | number>) => string; // "{name}" yer tutucuları
  export function fmtNumber(lang: Lang, n: number, digits: number): string; // tr-TR / en-US
  ```

- [ ] **Step 1: Başarısız testleri yaz** (`src/i18n.test.ts`)

```ts
it("kayıtlı dil önceliklidir; yoksa tarayıcı dili; tanınmayan değer yok sayılır", () => {
  expect(pickLang("en", "tr-TR")).toBe("en");
  expect(pickLang(null, "tr-TR")).toBe("tr");
  expect(pickLang(null, "de-DE")).toBe("en");
  expect(pickLang("xx", "tr")).toBe("tr");
});
it("yer tutucu doldurulur", () => {
  expect(makeT("tr")("saved.done", { name: "A" })).toBe('"A" kaydedildi.');
  expect(makeT("en")("saved.done", { name: "A" })).toBe('"A" saved.');
});
it("sayı biçimi dile göre", () => {
  expect(fmtNumber("tr", 7136226, 0)).toBe("7.136.226");
  expect(fmtNumber("en", 7136226, 0)).toBe("7,136,226");
  expect(fmtNumber("tr", 64.7, 1)).toBe("64,7");
});
it("iki sözlükte aynı anahtarlar ve boş metin yok", () => {
  expect(Object.keys(dict.en).sort()).toEqual(Object.keys(dict.tr).sort());
  expect(Object.values(dict.en).every((v) => v.trim() !== "")).toBe(true);
});
```

- [ ] **Step 2: Kırmızıyı gör.** Run: `npx vitest run src/i18n.test.ts`. Expected: FAIL (modül yok).
- [ ] **Step 3: `src/i18n.ts` yaz.** Sözlüğe bugünkü `src/App.tsx`'teki bütün Türkçe arayüz metinleri girer (düğmeler, ipuçları, `aria-label`'lar, durum mesajları, yuva adları `slot.mask`…, oyun modu adları `mode.open`…, tablo başlıkları). İngilizce karşılıkları sade yazılır: cümle düzeninde büyük harf, "please" ve ünlem yok. Örnek anahtarlar: `saved.done` = `"{name}" kaydedildi.` / `"{name}" saved.`; `nav.build`, `nav.compare`, `nav.saved`, `nav.library`, `nav.settings`.
- [ ] **Step 4: Yeşili gör.** Run: `npm test`, `npm run typecheck`.
- [ ] **Step 5: Commit + push.** Mesaj: `Dil altyapısı: tr/en sözlük, pickLang, sayı biçimi`.

---

### Task 3: Arayüzü bölme (davranış aynı)

Görünüm bu görevde değişmez; amaç 826 satırlık dosyayı yeni yapıya taşımak ve metinleri sözlüğe bağlamak.

**Files:**
- Create: `src/state.tsx`, `src/labels.ts`, `src/ui.tsx`, `src/StatPanel.tsx`, `src/screens/*.tsx` (Build, Compare, Saved; Library ve Settings boş iskelet), `src/editors/*.tsx`
- Modify: `src/App.tsx` (kabuk olur), `src/main.tsx` (`AppProvider` sarar), `index.html` (`lang` çalışma anında ayarlanır)

**Interfaces:**
- Consumes: `makeT`, `fmtNumber`, `pickLang`, `LANG_STORE`, `Lang`, `Key` (Task 2).
- Produces:
  ```ts
  // src/state.tsx
  export type Screen = "build" | "compare" | "saved" | "library" | "settings";
  export type Selected = "weapon" | Gear["slot"] | "spec" | "sources" | "assumptions";
  export function AppProvider(props: { children: ReactNode }): JSX.Element;
  export function useApp(): {
    build: Build; reference: Build; baseline: Build; saved: Build[]; message: string;
    edit(fn: (b: Build) => void): void; open(b: Build): void; setReference(b: Build): void;
    save(): void; remove(name: string): void; share(): Promise<void>;
    now: Summary; nowDps: ReturnType<typeof dps>; ref: { s: Summary; d: ReturnType<typeof dps> };
    lang: Lang; setLang(l: Lang): void; t: ReturnType<typeof makeT>; fmt(n: number, digits: number): string;
    screen: Screen; setScreen(s: Screen): void; selected: Selected; setSelected(s: Selected): void;
  };
  // src/labels.ts
  export const LABEL: Record<StatKey, string>; export const FLAT: Set<StatKey>;
  export const SLOT_KEYS: [Gear["slot"], Key][]; export const RARITY: Record<Gear["rarity"], string>;
  export function effect(r: Roll, fmt: (n: number, d: number) => string): string;
  ```
- `src/ui.tsx`: `Num`, `Field`, `RollRow`, `Talent`, `Compare` bugünkü imzalarıyla taşınır; metinleri `useApp().t` ile alır.

- [ ] **Step 1: Taşı.** `App.tsx:8-35` (kayıt okuma/yazma, `#b=` açılışı) ve `App.tsx:216-250` (durum, kaydet, sil, paylaş) `state.tsx`'e; `App.tsx:41-109, 141-145` `labels.ts`'e; `App.tsx:148-213` `ui.tsx`'e; kenar paneli (`App.tsx:275-343`) `StatPanel.tsx` ve `CompareScreen.tsx`'e; kartlar ilgili `editors/` dosyalarına. Kabuk geçici olarak yalın bir menüyle (beş düğme) ekran değiştirir.
- [ ] **Step 2: Metinleri sözlüğe bağla.** `src/` altında Türkçe sabit metin kalmaz. Doğrulama: `Grep` ile `src/**/*.tsx` içinde `[çğıöşüÇĞİÖŞÜ]` araması yalnız yorum satırlarında eşleşir.
- [ ] **Step 3: Dil değişince `document.documentElement.lang` güncellenir;** seçim `LANG_STORE`'a yazılır (try/catch içinde).
- [ ] **Step 4: Doğrula.** Run: `npm test`, `npm run typecheck`. Önizleme (`planner`): build düzenlenir, DPS değişir; kaydet, aç, referans yap, sil, bağlantı kopyala çalışır; dil değişince metinler ve sayı biçimi değişir; konsolda hata yok.
- [ ] **Step 5: Commit + push.** Mesaj: `Arayüz ekranlara bölündü, metinler sözlükten`.

---

### Task 4: Görsel kimlik, kabuk ve Build ekranı

Bu görevin başında tasarım skill'leri yüklenir: `frontend-design:frontend-design`, `anthropic-skills:ui-ux-pro-max`, `anthropic-skills:design-taste-frontend`. Spec'in "Görsel yön" ve "Olmaması gerekenler" bölümleri bu skill'lerin varsayılanlarının önündedir.

**Files:**
- Create: `src/tokens.css`
- Modify: `src/app.css` (yeniden yazılır), `src/App.tsx`, `src/StatPanel.tsx`, `src/screens/BuildScreen.tsx`, `src/editors/*.tsx`, `src/ui.tsx` (`RollRow`'a recal işareti), `index.html` (Google Fonts satırları silinir), `package.json` (`@fontsource/barlow`, `@fontsource/barlow-condensed`)

**Interfaces:**
- Consumes: `useApp()` (Task 3), `recalSuggestions`, `recalEligible`, `catalogGearAttributes` (Task 1).
- Produces: `tokens.css` değişkenleri: `--bg`, `--surface`, `--line`, `--text`, `--text-2`, `--accent`, `--rarity-exotic|highEnd|gearSet|named|prototype`, `--gain`, `--loss`, `--warn`, `--font-body`, `--font-num`. Sonraki ekranlar yalnız bunları kullanır.

- [ ] **Step 1: Belirteçler ve yazı.** `tokens.css` Global Constraints'teki değerlerle; `--gain`, `--loss`, `--warn` aynı koyu zeminde AA kontrastı verecek biçimde seçilir. Fontsource'tan 400/500/600 ağırlıkları `main.tsx`'te içe aktarılır. Rakamlar `font-variant-numeric: tabular-nums`. Hareket yalnız kullanıcı eylemine cevap verir ve `prefers-reduced-motion: reduce` altında kapanır.
- [ ] **Step 2: Kabuk.** Izgara: sol menü 200 px, orta `minmax(0, 1fr)`, sağ panel 340 px; 1100 px altında sağ panel ortanın altına iner. Üst şerit: build adı (düzenlenebilir), Kaydet (ana eylem, vurgu rengi), Paylaş. Menü öğeleri gerçek `<button>`; seçili öğe `aria-current="page"`.
- [ ] **Step 3: Build ekranı.** Silah şeridi + 6 gear kutucuğu (3 sütun) + Specialization, Kaynaklar, Varsayımlar kutucukları. Kutucuk: sol kenarda nadirlik rengi, parça adı (tek satır, taşarsa üç nokta + `title`), marka/set, core türü, attribute'ların kısa özeti. Seçili kutucuk vurgu çerçevesi alır (`aria-pressed`). Altında `selected`'a göre ilgili düzenleyici; set ve marka bonusları (`SetsList`) en altta.
- [ ] **Step 4: Recal işareti.** Gear attribute satırında "recal" onay kutusu; işaretlenince aynı parçadaki diğer attribute'lardan kalkar. `fixed` attribute'ta kutu devre dışı ve "sabit" etiketi görünür.
- [ ] **Step 5: Sağ panel.** DPS (büyük, referansa göre fark), Weapon Damage, CHC (sınır çubuğu, boşa giden puan uyarısı işaret + metinle), CHD, HSD, RPM, şarjör, reload. Altında recal önerileri: `recalSuggestions(build, game, saldırı adayları)`; her satır "Eldiven: CHC 6 → CHD 12, +%2,5" ve "Uygula" düğmesi (build'e yazar). Öneri yoksa sebep: uygun parça yoksa `recal.none.ineligible`, varsa `recal.none.best`. Saldırı adayları: `catalogGearAttributes` içinden `category === "offensive"`.
- [ ] **Step 6: Doğrula.** Run: `npm test`, `npm run typecheck`. Önizlemede 1440×900 ve 1000×800: yatay kaydırma yok; "Ceska Vyroba s.r.o. Kneepads" seçilince kutucuk taşmıyor; yalnız klavyeyle menü → kutucuk → düzenleyici turu yapılabiliyor ve odak halkası görünüyor; iki dilde bak. Ağ sekmesinde `fonts.googleapis.com` isteği yok.
- [ ] **Step 7: Commit + push,** sonra **DUR: ekran görüntüsünü kullanıcıya göster, görünüm onayı al.** Onay gelmeden Task 5'e geçilmez.

---

### Task 5: Karşılaştır, Kayıtlar, Kütüphane, Ayarlar

**Files:**
- Modify: `engine/share.ts`, `engine/share.test.ts`, `src/screens/CompareScreen.tsx`, `SavedScreen.tsx`, `LibraryScreen.tsx`, `SettingsScreen.tsx`, `src/state.tsx`, `src/i18n.ts`

**Interfaces:**
- Produces:
  ```ts
  // engine/share.ts
  export function mergeBuilds(current: Build[], incoming: Build[], overwrite: boolean): { list: Build[]; added: number; replaced: number; skipped: number };
  // src/state.tsx (useApp'e eklenir)
  exportSaved(): void;                       // d2bp-builds.json indirir
  importSaved(text: string, overwrite: boolean): { added: number; replaced: number; skipped: number; invalid: boolean };
  ```

- [ ] **Step 1: Başarısız testleri yaz** (`engine/share.test.ts`)

```ts
it("mergeBuilds: yeni ad eklenir; aynı ad overwrite false ise atlanır, true ise değişir", () => {
  const a = { ...base, name: "A" }, a2 = { ...base, name: "A", assumptions: { ...base.assumptions, accuracy: 50 } }, b = { ...base, name: "B" };
  expect(mergeBuilds([a], [a2, b], false)).toMatchObject({ added: 1, replaced: 0, skipped: 1 });
  const r = mergeBuilds([a], [a2, b], true);
  expect(r).toMatchObject({ added: 1, replaced: 1, skipped: 0 });
  expect(r.list.find((x) => x.name === "A")!.assumptions.accuracy).toBe(50);
});
it("parseSavedBuilds: JSON olmayan metin, nesne ve yarısı bozuk dizi çökertmez", () => {
  expect(parseSavedBuilds("merhaba")).toEqual([]);
  expect(parseSavedBuilds('{"name":"x"}')).toEqual([]);
  expect(parseSavedBuilds(JSON.stringify([base, { name: 1 }]))).toHaveLength(1);
});
```

- [ ] **Step 2: Kırmızıyı gör.** Run: `npx vitest run engine/share.test.ts`. Expected: `mergeBuilds` FAIL; `parseSavedBuilds` satırlarından kırılan olursa işlev düzeltilir.
- [ ] **Step 3: `mergeBuilds` yaz, yeşili gör.**
- [ ] **Step 4: Karşılaştır ekranı.** Referans seçimi, "Referansa dön", tam fark tablosu (bugünkü `Compare` satırları).
- [ ] **Step 5: Kayıtlar ekranı.** Liste (ad, DPS, Aç, Referans yap, Sil), bağlantı kopyala, Dışa aktar, İçe aktar (`<input type="file" accept="application/json">`). Aynı adlı kayıt varsa üzerine yazmadan önce sorulur. Sonuç mesajı sayılarla: `saved.imported` = "{added} eklendi, {replaced} değişti, {skipped} atlandı." Dosya okunamazsa `saved.importInvalid`. Boş durum: tek cümle + "Bu build'i kaydet".
- [ ] **Step 6: Kütüphane ekranı.** Tek arama kutusu, üç bölüm: yetenekler (`catalogTalents`), marka ve set bonusları (`game.brands`, `game.gearSets`), attribute üst değerleri (`catalogGearAttributes`, `catalogWeaponAttributes`). Arama ad ve metinde, büyük-küçük harf duyarsız. Sonuç yoksa `library.empty`.
- [ ] **Step 7: Ayarlar ekranı.** Dil seçimi; veri kaynakları ve atıf (div2hub/game-data, CC BY 4.0, bağlantı; thedivision.fandom.com marka tablosu); "resmî değil, Ubisoft ile bağlantısı yok" notu; sürüm (`package.json`).
- [ ] **Step 8: Doğrula.** `npm test`, `npm run typecheck`. Önizlemede: dışa aktar → kayıtları sil → içe aktar, kayıtlar geri gelir; bozuk bir dosya içe aktarılır, uygulama çökmeden mesaj verir; tarayıcı depolaması kapalıyken (gizli pencere) uygulama açılır; 1000 px'te dört ekran taşmaz; iki dilde bak.
- [ ] **Step 9: Commit + push.** Mesaj: `Karşılaştır, Kayıtlar (dışa/içe aktarma), Kütüphane, Ayarlar ekranları`.

---

### Task 6: Kurulum, belgeler ve yayın

**Files:**
- Create: `public/icon.svg`, `public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable-512.png`, `.github/workflows/pages.yml`
- Modify: `vite.config.ts`, `package.json`, `src/main.tsx` (gerekirse SW kaydı), `CLAUDE.md`, `README.md`, `PLAN.md` (bölüm 3)

- [ ] **Step 1: Simge.** `public/icon.svg`: kendi çizimimiz (oyun amblemi değil), zemin `#20241F`, işaret `#F0701A`. PNG'ler SVG'den üretilir.
- [ ] **Step 2: `vite.config.ts`.** `defineConfig(({ command }) => ({ base: command === "build" ? "/division2-build-planner/" : "/", plugins: [react(), VitePWA({ registerType: "autoUpdate", manifest: { name: "Division 2 Build Planner", short_name: "Build Planner", lang: "tr", display: "standalone", background_color: "#20241F", theme_color: "#20241F", icons: [...] } })] }))`. Eklenti kurulamaz ya da derleme kırılırsa: elle `manifest.webmanifest` + önce-ağ stratejili küçük `sw.js`.
- [ ] **Step 3: Yerel doğrulama.** Run: `npm run build` sonra `npx vite preview`. Expected: `dist/` içinde manifest ve service worker; tarayıcıda Application sekmesinde manifest hatasız, service worker etkin; ağ kapatılıp sayfa yenilenince uygulama açılır.
- [ ] **Step 4: Belgeler.** `CLAUDE.md`: "Arayüz metni Türkçe" kuralı "Türkçe ve İngilizce; yeni metin iki sözlüğe birlikte eklenir" olur, "Yapı" bölümü yeni `src/` düzenini anlatır. `README.md`: yeni ekran görüntüsü, kurulum adımları, "resmî değil" notu. `PLAN.md` bölüm 3: durum ve yeni sürüm satırı; 3.2'ye not: maske ve göğüsteki Protection from Elites 12,0 `attributes` içinde duruyor, div2hub'da PfE yalnız gear mod'u (büyük olasılıkla mod yuvasındaki mod; oyundan doğrulanacak).
- [ ] **Step 5: Commit + push** (iş akışı dosyası hariç). `npm test`, `npm run typecheck` geçer.
- [ ] **Step 6: DUR: kullanıcıya sor.** "GitHub Pages'i açıp yayınlayayım mı?" Onay gelirse: `pages.yml` (checkout → setup-node → `npm ci` → `npm test` → `npm run typecheck` → `npm run build` → `actions/upload-pages-artifact` (`dist`) → `actions/deploy-pages`) eklenir, depo ayarında Pages kaynağı "GitHub Actions" yapılır, push edilir.
- [ ] **Step 7: Yayın doğrulaması.** İş akışı yeşil; yayın adresi açılır; Edge'de "uygulama olarak yükle" çıkar ve kurulur; ağ kapalıyken kurulu uygulama açılır; eski bir `#b=` kodu yeni adresin sonuna eklenince build açılır.
