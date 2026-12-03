# Division 2 Build Planner

Gear, silah, mod ve augment'lerden stat toplamı, sınır uyarısı ve DPS tahmini çıkaran, "şunu recal edersem ne olur" sorusuna cevap veren tek sayfalık araç. Kapsam, veri modeli ve yol haritası: [PLAN.md](PLAN.md). Güncel durum ve bekleyen işler: PLAN.md bölüm 3.

## Komutlar

- `npm run dev` — arayüz (Vite, varsayılan port 5173)
- `npm test` — Vitest, tek seferlik
- `npm run typecheck` — `tsc --noEmit`

Önizleme için `.claude/launch.json` içinde `planner` tanımlı.

## Yapı

- `engine/` — UI'dan bağımsız saf TS. `schema.ts` (Zod şemaları ve tipler), `stats.ts` (stat toplama, sınır uyarısı, fark), `dps.ts` (stack simülasyonu, DPS), `share.ts` (bağlantı kodu, kayıt listesi okuma). Testler aynı klasörde.
- `data/y8/game.json` — sezon verisi: sınırlar, baz stat'lar, oyun modları, gear set ve marka bonusları. Kaynaklar dosyanın başındaki `notes` alanında.
- `builds/blizzelf-striker.json` — kayıtlı build; aynı zamanda golden test verisi.
- `src/` — React arayüzü. Hesap yapmaz, sadece `engine/` çağırır.

## Kurallar

- Motor değişikliği önce testle başlar: test yaz, kırmızıyı gör, sonra kod.
- Oyun değeri uydurma. Sıra: kullanıcının oyundan verdiği değer > PLAN.md > web. Web kaynakları (boost siteleri, forum) birbiriyle ve oyunla çelişiyor; kullanıcının değeriyle çelişirse kullanıcınınki kalır.
- Bilinmeyen değer ya build dosyasındaki `calibrated: true` kovasına ya da `note` alanına "TAHMİN/KALİBRE" diye yazılır ve arayüzde düzenlenebilir olur. Sessizce sabit gömülmez.
- Golden test (`engine/stats.test.ts`) PLAN.md 1.2'deki stat ekranıyla eşleşmeli. Kalibrasyon değeri değişirse toplam yine tutmalı.
- Arayüz metni Türkçe, stat adları oyundaki İngilizce haliyle (stat ekranıyla karşılaştırılabilsin). Sayılar `tr-TR` biçiminde.
- Yüzde değerler her yerde 0–100 olarak saklanır, oran (0–1) olarak değil.
- Dışarıdan gelen build (bağlantı, localStorage) her zaman Zod şemasından geçer; bozuksa hata fırlatmadan atlanır.
- `Build` şemasını değiştirmek eski paylaşım bağlantılarını ve tarayıcıdaki kayıtları geçersiz kılar. Yeni alan eklerken `.optional()` ya da varsayılan değer düşün.
