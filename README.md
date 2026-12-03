# Division 2 Build Planner

The Division 2 için tarayıcıda çalışan build hesaplayıcı. Gear, silah, mod ve augment'lerden toplam stat'ları, sınır aşımını ve yaklaşık DPS'i çıkarır. Asıl işi şu soruya anında cevap vermek: "bu attribute'u şuna recal edersem ne olur?"

Sunucu yok, hesap yok. Her şey tarayıcında çalışır.

> Hayran projesidir. Ubisoft ya da Massive Entertainment ile bağlantısı yoktur.

![Build ekranı: solda menü, ortada silah ve altı gear yuvasının kutucukları, sağda DPS, Critical Hit Chance sınır çubuğu, ana stat'lar ve recal önerisi](docs/screenshots/build-tr.jpg)

Kutucuğun sol kenarındaki renk parçanın nadirliğini söyler. Sağ panel her ekranda durur; bir değeri değiştirince etkisini orada görürsün.

## Ne yapar

- **Recal önerisi.** Recal edilebilen parçalarda en çok DPS kazandıran değişiklikleri sıralar; "Uygula" build'e yazar.
- **Stat toplama.** 6 gear yuvası, silah, mod'lar, set ve marka bonusları. Hangi sayının hangi kaynaktan geldiği motorda tek tek tutulur.
- **Sınır uyarısı.** Critical Hit Chance 60'ı geçince kaç puanın boşa gittiğini gösterir.
- **What-if.** Bir değeri değiştir; DPS ve her stat için referans build'e göre farkı anında gör.
- **DPS tahmini.** Kritik, kafa vuruşu, hedef tipi, reload ve Striker stack simülasyonu dahil. Paradox ve Echo augment'leri hesaba girer.
- **Oyun modu.** Raid, Incursion, Dark Zone ve Conflict'te augment'ler sayılmaz.
- **Kaydet ve paylaş.** Build'ler tarayıcıda saklanır. "Bağlantıyı kopyala" build'i adresin içine gömer; açan kişi aynı build'i görür.
- **Karşılaştır.** Kayıtlı herhangi bir build'i referans yap, farkı tabloda gör.
- **Dışa ve içe aktar.** Kayıtlı build'leri tek JSON dosyası olarak yedekle ya da başka tarayıcıya taşı.
- **Kütüphane.** Attribute üst değerleri, marka ve set bonusları ve yetenek metinleri tek aramayla.
- **Türkçe ve İngilizce.** Dil Ayarlar ekranından değişir. Stat, parça ve yetenek adları iki dilde de oyundaki İngilizce haliyle kalır.

## Uygulama olarak kurma

Uygulama kurulabilir bir web uygulamasıdır. Yayınlandığı adresi Edge ya da Chrome'da aç, adres çubuğundaki "Uygulamayı yükle" simgesine bas. Masaüstünde simgesi olur, kendi penceresinde açılır ve ilk açılıştan sonra internetsiz çalışır.

Kayıtlı build'ler tarayıcıda ve açıldığı adrese bağlı durur. Başka bir adresteki kayıtlarını Kayıtlar ekranındaki "Dışa aktar" ve "İçe aktar" ile taşırsın.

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
npm run build     # dağıtılabilir statik dosyalar (dist/), service worker dahil
npx vite preview  # derlenmiş hali dener: http://localhost:4173/division2-build-planner/
```

## Kendi build'ini girmek

Sayfa `builds/blizzelf-striker.json` dosyasındaki örnek build ile açılır. Kendi build'in için iki yol var:

1. **Arayüzden:** değerleri oyundaki ekranına göre değiştir, bir ad ver, "Kaydet" de.
2. **Dosyadan:** örnek dosyayı kopyalayıp düzenle ve `src/state.tsx` içindeki içe aktarmayı kendi dosyana çevir.

Build ekranında bir kutucuğa basınca altında düzenleyicisi açılır. Specialization kutucuğundan ağaç ve kademe seçilir. Gear mod'u, mod yuvası olan parçanın düzenleyicisinden listeden seçilir. Silah mod'ları silah düzenleyicisindeki Optics, Magazine, Muzzle ve Underbarrel listelerinden seçilir; listede sadece o silaha uyan mod'lar çıkar. Silahın 3. attribute'u da aynı yerden seçilir. SHD Watch gibi gear dışı bonuslar "Kaynaklar" kutucuğundan satır satır eklenir. İsabet, kafa vuruşu oranı ve oyun modu "Varsayımlar" kutucuğundadır.

Bir attribute'u recal ettiysen satırındaki "recal" kutusunu işaretle: öneri motoru o parçada yalnız o attribute'u değiştirmeyi dener (oyunda parça başına tek recal yuvası var).

## Sayılara ne kadar güvenilir

Kısa cevap: iki build'i **birbirine göre** karşılaştırmak için iyi, mutlak DPS için değil.

- Örnek build'deki bazı stat'lar oyun içi stat ekranından geriye hesaplanarak **kalibre edildi**; kaynağı bilinmeyen kısım "Kalibrasyon" satırlarında açıkça durur.
- Silah baz değerleri ve gear set bonusları [div2hub/game-data](https://github.com/div2hub/game-data) topluluk verisinden, marka bonusları [Fandom wiki tablosundan](https://thedivision.fandom.com/wiki/Brand_Sets) alındı. İkisi de oyun içinden doğrulanmadı.
- Augment yüzdeleri, isabet ve kafa vuruşu oranları **varsayımdır** ve arayüzden değiştirilebilir.
- DPS, stack'ler oturduktan sonraki sürekli ateş içindir. Çatışma başındaki tırmanış sayılmaz.
- Hasar formülü topluluk modelidir (kritik ve kafa vuruşu hasarı toplanır).
- Recal önerisinin kuralları (prototype ve exotic parçalar recal edilemez, parça başına tek yuva) Ubisoft'un yardım sayfası ve yama notlarından alındı, oyun içinden doğrulanmadı. Prototype Schematics modellenmedi.
- Oyun değerleri Aralık 2026 (Year 8) dönemine aittir; yamalarla değişir.

Neyin doğrulandığı, neyin tahmin olduğu ve modelde nelerin eksik olduğu [PLAN.md](PLAN.md) bölüm 3'te listelenir.

## Kapsam

Şu an tam modellenen: Striker's Battlegear, 37 marka, Echo ve Paradox augment'leri.

Katalogdan seçilebilen: 291 silah (baz hasar, RPM, şarjör, reload, sabit core ve mod'lar), 519 gear parçası (named ve exotic dahil; core'lar ve sabit attribute'lar üst değerinde) , 30 gear set (2 ve 3 parça bonusları) ve 6 specialization ağacı (kademeler, puan sınırı; "Increases X by N%" kademeleri stat'a eklenir). Takılı set ve markaların bonusları, set, parça ve silah yeteneklerinin oyundaki İngilizce metniyle birlikte gösterilir.

Henüz yok: Striker dışındaki setlerin 4 parça yetenekleri, gear talent'larının ve exotic yeteneklerin (Memento, Coyote's Mask, Actum Est) etkisi, specialization'ın koşullu talent'ları ve item'ları.

## Yapı

| Klasör | İçerik |
|---|---|
| `engine/` | Arayüzden bağımsız hesap motoru: şema, stat toplama, DPS, recal önerisi, paylaşım kodu. Testler aynı klasörde. |
| `data/y8/` | Sezon verisi: sınırlar, oyun modları, Striker seti ve marka bonusları. |
| `data/div2hub/` | div2hub/game-data CSV'lerinin değiştirilmemiş kopyası (CC BY 4.0). `npm run data:sync` ile güncellenir. |
| `builds/` | Örnek build. Aynı zamanda motorun golden testi. |
| `src/` | React arayüzü: kabuk, beş ekran (`screens/`), düzenleyiciler (`editors/`), sağ panel, tr/en sözlük (`i18n.ts`). Hesap yapmaz, motoru çağırır. |
| `public/` | Uygulama simgesi. `node scripts/make-icons.mjs` ile üretilir. |

TypeScript, React, Vite, Zod ve Vitest ile yazıldı.

## Katkı

Oyun içinden doğrulanmış değer en değerli katkıdır: bir bonusun gerçek sayısı, bir silahın baz hasarı, bir set yeteneğinin tam metni. Issue açarken değeri nereden okuduğunu (ekran, yama sürümü) yaz.

Kod değişikliklerinde motor için önce test yazılır. Kurallar [CLAUDE.md](CLAUDE.md) dosyasında.

## Lisans

[MIT](LICENSE). Lisans bu depodaki kodu kapsar. The Division 2, oyundaki adlar ve değerler Ubisoft'a aittir.

`data/div2hub/` klasörü MIT kapsamında değildir: [div2hub/game-data](https://github.com/div2hub/game-data) katkıcılarının derlemesidir ve [CC BY 4.0](data/div2hub/LICENSE) ile lisanslıdır.
