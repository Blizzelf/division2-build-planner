# Division 2 Build Planner

The Division 2 için tarayıcıda çalışan build hesaplayıcı. Gear, silah, mod ve augment'lerden toplam stat'ları, sınır aşımını ve yaklaşık DPS'i çıkarır. Asıl işi şu soruya anında cevap vermek: "bu attribute'u şuna recal edersem ne olur?"

Sunucu yok, hesap yok. Her şey tarayıcında çalışır.

> Hayran projesidir. Ubisoft ya da Massive Entertainment ile bağlantısı yoktur.

![Sol panelde referans build ile düzenlenen build arasındaki DPS ve stat farkları, sağda silah, varsayımlar ve gear kartları](docs/screenshot.png)

Görüntüde göğüsteki Critical Hit Chance, Critical Hit Damage'a çevrildi ve dizliğe %5 Echo takıldı: DPS +500.065.

## Ne yapar

- **Stat toplama.** 6 gear yuvası, silah, mod'lar, set ve marka bonusları. Hangi sayının hangi kaynaktan geldiği motorda tek tek tutulur.
- **Sınır uyarısı.** Critical Hit Chance 60'ı geçince kaç puanın boşa gittiğini gösterir.
- **What-if.** Bir değeri değiştir; DPS ve her stat için referans build'e göre farkı anında gör.
- **DPS tahmini.** Kritik, kafa vuruşu, hedef tipi, reload ve Striker stack simülasyonu dahil. Paradox ve Echo augment'leri hesaba girer.
- **Oyun modu.** Raid, Incursion, Dark Zone ve Conflict'te augment'ler sayılmaz.
- **Kaydet ve paylaş.** Build'ler tarayıcıda saklanır. "Bağlantıyı kopyala" build'i adresin içine gömer; açan kişi aynı build'i görür.
- **Karşılaştır.** Kayıtlı herhangi bir build'i referans yap, farkı tabloda gör.

## Çalıştırma

Node.js 20.19+ ya da 22.12+ gerekir.

```bash
npm install
npm run dev
```

Sonra tarayıcıda `http://localhost:5173` adresini aç.

```bash
npm test          # motor testleri
npm run typecheck # tip kontrolü
npm run build     # dağıtılabilir statik dosyalar (dist/)
```

## Kendi build'ini girmek

Sayfa `builds/blizzelf-striker.json` dosyasındaki örnek build ile açılır. Kendi build'in için iki yol var:

1. **Arayüzden:** değerleri oyundaki ekranına göre değiştir, bir ad ver, "Kaydet" de.
2. **Dosyadan:** örnek dosyayı kopyalayıp düzenle ve `src/App.tsx` içindeki içe aktarmayı kendi dosyana çevir.

Specialization, SHD Watch ve gear mod'ları gibi gear dışı bonuslar "Gear ve silah dışı kaynaklar" kartından satır satır eklenir.

## Sayılara ne kadar güvenilir

Kısa cevap: iki build'i **birbirine göre** karşılaştırmak için iyi, mutlak DPS için değil.

- Örnek build'de silahın baz hasarı ve bazı stat'lar oyun içi stat ekranından geriye hesaplanarak **kalibre edildi**; kaynağı bilinmeyen kısım "Kalibrasyon" satırlarında açıkça durur.
- Marka bonusları [Fandom wiki tablosundan](https://thedivision.fandom.com/wiki/Brand_Sets) alındı, oyun içinden doğrulanmadı.
- Reload süresi, augment yüzdeleri, isabet ve kafa vuruşu oranları **varsayımdır** ve arayüzden değiştirilebilir.
- DPS, stack'ler oturduktan sonraki sürekli ateş içindir. Çatışma başındaki tırmanış sayılmaz.
- Hasar formülü topluluk modelidir (kritik ve kafa vuruşu hasarı toplanır).
- Oyun değerleri Aralık 2026 (Year 8) dönemine aittir; yamalarla değişir.

Neyin doğrulandığı, neyin tahmin olduğu ve modelde nelerin eksik olduğu [PLAN.md](PLAN.md) bölüm 3'te listelenir.

## Kapsam

Şu an tam modellenen: Striker's Battlegear, 37 marka, St. Elmo's Engine, Echo ve Paradox augment'leri.

Henüz yok: diğer gear setlerin 4 parça yetenekleri, named ve exotic parça kataloğu, specialization için hazır veri, exotic yeteneklerin (Memento, Actum Est) etkisi.

## Yapı

| Klasör | İçerik |
|---|---|
| `engine/` | Arayüzden bağımsız hesap motoru: şema, stat toplama, DPS, paylaşım kodu. Testler aynı klasörde. |
| `data/y8/` | Sezon verisi: sınırlar, oyun modları, set ve marka bonusları. |
| `builds/` | Örnek build. Aynı zamanda motorun golden testi. |
| `src/` | React arayüzü. Hesap yapmaz, motoru çağırır. |

TypeScript, React, Vite, Zod ve Vitest ile yazıldı.

## Katkı

Oyun içinden doğrulanmış değer en değerli katkıdır: bir bonusun gerçek sayısı, bir silahın baz hasarı, bir set yeteneğinin tam metni. Issue açarken değeri nereden okuduğunu (ekran, yama sürümü) yaz.

Kod değişikliklerinde motor için önce test yazılır. Kurallar [CLAUDE.md](CLAUDE.md) dosyasında.

## Lisans

[MIT](LICENSE). Lisans bu depodaki kodu kapsar. The Division 2, oyundaki adlar ve değerler Ubisoft'a aittir.
