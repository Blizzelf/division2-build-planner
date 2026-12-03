# Division 2 Build Planner

Gear, silah, mod ve augment'lerden stat toplamı, sınır uyarısı ve DPS tahmini çıkaran, "şunu recal edersem ne olur" sorusuna cevap veren, kurulabilir (PWA) masaüstü web uygulaması. Kapsam, veri modeli ve yol haritası: [PLAN.md](PLAN.md). Güncel durum ve bekleyen işler: PLAN.md bölüm 3.

## Komutlar

- `npm run dev` — arayüz (Vite, varsayılan port 5173)
- `npm test` — Vitest, tek seferlik
- `npm run typecheck` — `tsc --noEmit`
- `npm run data:sync` — div2hub CSV'lerini `scripts/sync-div2hub.mjs` içindeki commit'ten yeniden indirir
- `npm run build` — `dist/` (manifest ve service worker dahil); `npx vite preview` derlenmiş hali `/division2-build-planner/` altında sunar
- `node scripts/make-icons.mjs` — `public/` içindeki uygulama simgelerini yeniden üretir

Önizleme için `.claude/launch.json` içinde `planner` tanımlı. Uygulama içi önizleme tarayıcısı service worker kaydedemiyor; kurulum ve çevrimdışı kontrolü gerçek Chromium'da (Playwright ya da Edge) yapılır.

## Yapı

- `engine/` — UI'dan bağımsız saf TS. `schema.ts` (Zod şemaları ve tipler), `stats.ts` (stat toplama, sınır uyarısı, fark), `dps.ts` (stack simülasyonu, DPS), `recal.ts` (recal önerisi), `share.ts` (bağlantı kodu, kayıt listesi okuma ve birleştirme). Testler aynı klasörde.
- `data/y8/game.json` — sezon verisi: sınırlar, baz stat'lar, oyun modları, Striker seti (stacking ile) ve marka bonusları. Kaynaklar dosyanın başındaki `notes` alanında.
- `data/div2hub/` — div2hub/game-data CSV'lerinin değiştirilmemiş kopyası (CC BY 4.0, MIT değil). Elle düzenlenmez; `npm run data:sync` ile güncellenir. `engine/catalog.ts` çevirir, `engine/div2hub.ts` yükler.
- `builds/blizzelf-striker.json` — kayıtlı build; aynı zamanda golden test verisi.
- `src/` — React arayüzü. Hesap yapmaz, sadece `engine/` çağırır. `state.tsx` (bütün durum tek bağlamda: build, referans, kayıtlar, dil, seçili ekran), `App.tsx` (kabuk), `screens/` (Build, Karşılaştır, Kayıtlar, Kütüphane, Ayarlar), `editors/` (silah, gear, specialization, kaynaklar, varsayımlar), `StatPanel.tsx` (sağ panel), `i18n.ts` (tr/en sözlük), `labels.ts` (stat adları), `tokens.css` (renk ve yazı değişkenleri), `app.css`.
- `docs/superpowers/` — tasarım belgesi (`specs/`) ve uygulama planı (`plans/`). Görsel kimliğin gerekçesi specs'te.

## Kurallar

- Motor değişikliği önce testle başlar: test yaz, kırmızıyı gör, sonra kod.
- Oyun değeri uydurma. Sıra: kullanıcının oyundan verdiği değer > PLAN.md > div2hub kataloğu > diğer web. Web kaynakları (boost siteleri, forum) birbiriyle ve oyunla çelişiyor; kullanıcının değeriyle çelişirse kullanıcınınki kalır.
- Bilinmeyen değer ya build dosyasındaki `calibrated: true` kovasına ya da `note` alanına "TAHMİN/KALİBRE" diye yazılır ve arayüzde düzenlenebilir olur. Sessizce sabit gömülmez.
- Golden test (`engine/stats.test.ts`) PLAN.md 1.2'deki stat ekranıyla eşleşmeli. Kalibrasyon değeri değişirse toplam yine tutmalı.
- Arayüz Türkçe ve İngilizce. Bileşene düz metin yazılmaz: yeni metin `src/i18n.ts` içinde `tr` ve `en` sözlüğüne birlikte eklenir (eksik anahtar derlenmez). Stat, parça, marka, set ve yetenek adları ile oyun metinleri iki dilde de oyundaki İngilizce haliyle kalır (stat ekranıyla karşılaştırılabilsin). Sayılar `useApp().fmt` ile dile göre biçimlenir (`tr-TR` / `en-US`).
- Renk `src/tokens.css` değişkenlerinden gelir; bileşende ham renk kodu yazılmaz. Vurgu rengi yalnız seçili öğe ve ana eylemde. Gradyan, gölge, blur ve oyunun logosu ya da görseli yok.
- Yayın (GitHub Pages) ve depo ayarı değişikliği kullanıcıya sorulur.
- Yüzde değerler her yerde 0–100 olarak saklanır, oran (0–1) olarak değil.
- Dışarıdan gelen build (bağlantı, localStorage) her zaman Zod şemasından geçer; bozuksa hata fırlatmadan atlanır.
- `Build` şemasını değiştirmek eski paylaşım bağlantılarını ve tarayıcıdaki kayıtları geçersiz kılar. Yeni alan eklerken `.optional()` ya da varsayılan değer düşün.
