# Masaüstü uygulama tasarımı

Tarih: 4 Aralık 2026. Durum: kullanıcı onayı bekliyor.

## Niyet

Build Planner şu an tarayıcıda açılan tek uzun sayfa. Kullanıcı bunu bilgisayarda, oyunun yanında kullandığı gerçek bir uygulama gibi istiyor: masaüstünde simgesi olan, kendi penceresinde açılan, ekranlara ayrılmış, tasarımı özenli bir araç. Hesap motoru (`engine/`) ve veriler değişmiyor; değişen arayüz.

## Hedefler

1. Uygulama kabuğu: solda menü, ortada çalışma alanı, sağda hep görünen stat ve DPS paneli.
2. Beş ekran: Build, Karşılaştır, Kayıtlar, Kütüphane, Ayarlar.
3. Türkçe ve İngilizce arayüz, uygulama içinden değiştirilebilir.
4. Kurulabilir web uygulaması: Edge ya da Chrome'dan "uygulama olarak yükle", ilk açılıştan sonra internetsiz çalışır.
5. Otomatik recal önerisi: en çok DPS kazandıran ilk üç değişiklik sağ panelde görünür.
6. Kendine ait bir görsel kimlik (aşağıda).

## Kapsam dışı (şimdilik)

- Telefon düzeni. Dar pencerede bozulmaması yeter; telefon için tasarım yapılmaz.
- Açık tema. Tek tema: koyu.
- Yapay zekâ ile build önerisi. Ayrı proje, bu uygulama bittikten sonra (bkz. "Sonraki projeler").
- Remotion tanıtım videosu. Ayrı proje.
- Gerçek .exe (Electron, Tauri).
- Yeni hesap özellikleri (yetenek etkileri, tank metrikleri vb.). Recal önerisi dışında motor aynı kalır.

## Olmaması gerekenler

- "Yapay zekâ işi" görünüm: mor ya da lacivert geçişler, neon mavi ve camgöbeği parıltı, cam efekti (blur), simsiyah zemin üstünde tek asit yeşili ya da kırmızı vurgu, krem zemin üstünde kiremit rengi, her şeyin aynı yuvarlak gölgeli kart olması.
- Oyunun logosu, SHD amblemi, ekran görüntüsü ya da oyundan alınmış görsel. Bu bir hayran aracı; Ayarlar ekranında ve README'de "resmî değil, Ubisoft ile bağlantısı yok" yazar.
- Eski paylaşım bağlantılarının ve tarayıcıdaki kayıtların bozulması. `Build` şemasına yalnız isteğe bağlı alan eklenir (`Roll.fixed`); `#b=` bağlantıları açılmaya devam eder.
- Arayüzün hesap yapması. Arayüz yalnız `engine/` çağırır (CLAUDE.md kuralı).

## Kısıtlar

- Mevcut yığın: TypeScript, React 19, Vite 8, Zod, Vitest. Yeni bağımlılık ancak birkaç satırla yazılamayacak iş için.
- 71 motor testi ve golden test yeşil kalır. Motor değişikliği önce testle başlar.
- Stat adları iki dilde de oyundaki İngilizce haliyle kalır (stat ekranıyla karşılaştırılabilsin).
- Depo public. Sır, anahtar, kişisel e-posta girmez. Yayın adımı ve depo ayarı değişikliği kullanıcıya sorulur.
- div2hub verisi CC BY 4.0: atıf uygulamanın içinde de görünür (Ayarlar > Veri kaynakları).

## Yaklaşımlar

| Yol | Ne | Bedeli | Sonuç |
|---|---|---|---|
| 1. Kurulabilir web uygulaması | GitHub Pages'te yayın, tarayıcıdan uygulama olarak yüklenir | Site herkese açık (kod zaten açık; build'ler tarayıcıda kalır) | **Seçildi** (kullanıcı, 4 Aralık 2026) |
| 2. Gerçek masaüstü programı | Electron ya da Tauri ile .exe | Ağır araç, her güncellemede yeniden paketleme; uygulama dosya ya da sistem erişimi istemediği için kazancı yok | Elendi |
| 3. Sadece yeni görünüm | `npm run dev` ile tarayıcıdan açılır | Her kullanımda terminal gerekir | Elendi |

## Ekranlar

Kabuk: sol menü (yaklaşık 200 px), orta alan, sağ panel (yaklaşık 340 px). Sağ panel her ekranda durur ve kendi içinde kayar. Pencere 1100 px'ten darsa sağ panel orta alanın altına iner. Üst şeritte build adı, Kaydet ve Paylaş.

```
+--------+-------------------------------+--------------+
| Build  | Silah şeridi                  | DPS          |
| Karşı. | [Maske] [Göğüs] [Çanta]       | Ana stat'lar |
| Kayıt  | [Eldiven] [Holster] [Dizlik]  | CHC çubuğu   |
| Kütüp. | [Special.] [Kaynak] [Varsayım]| Uyarılar     |
| Ayarlar| Seçili parçanın düzenleyicisi | Recal önerisi|
+--------+-------------------------------+--------------+
```

**Build.** Silah ve 6 gear yuvası kutucuk olarak tek bakışta görünür: parça adı, nadirlik rengi, marka ya da set, core türü, öne çıkan attribute'lar. Specialization, "Diğer kaynaklar" (SHD Watch, kalibrasyon) ve "Varsayımlar" (isabet, kafa vuruşu oranı, cana giden pay, oyun modu) da birer kutucuk; varsayımlar build'in parçası olduğu için (kaydedilir, paylaşılır, karşılaştırılır) burada durur. Bir kutucuk seçilince altında o şeyin düzenleyicisi açılır. Bugünkü bütün düzenleme imkânları korunur: katalogdan seçme, core, attribute, gear mod'u, silah mod yuvaları, elle mod, 3. attribute, augment, expertise, specialization kademeleri, kaynak satırları. Aktif set ve marka bonusları yetenek metinleriyle bu ekranda kutucukların altında listelenir.

**Karşılaştır.** Referans build seçimi ("dosyadaki build" ya da kayıtlı biri), "Referansa dön", ve bugünkü tam fark tablosu (DPS, mermi hasarı, silah satırları, bütün stat'lar).

**Kayıtlar.** Kayıtlı build'lerin listesi DPS'leriyle; Aç, Referans yap, Sil; bağlantı kopyalama. Boşsa ne işe yaradığını anlatan tek cümle ve "Bu build'i kaydet" düğmesi. Yeni: "Dışa aktar" (bütün kayıtlar tek JSON dosyası) ve "İçe aktar" (dosya `parseSavedBuilds` ile Zod'dan geçer, bozuk kayıt atlanır, aynı adlı kayıt üzerine yazılmadan önce sorulur). Sebep: kayıtlar tarayıcıda adrese bağlı; `localhost`'taki kayıtlar yayınlanan adreste görünmez. Dışa/içe aktarma hem bu taşımayı hem yedeği çözer.

**Kütüphane.** Aranabilir üç liste, hepsi eldeki veriden: yetenek metinleri (`catalogTalents`, 98'i oyun metni), marka ve set bonusları, attribute üst değerleri (div2hub `attributes.csv`). `data/y8/library.md` ayrıştırılmaz.

**Ayarlar.** Dil (Türkçe / English), veri kaynakları ve atıf, "resmî değil" notu, sürüm. Yalnız uygulamaya ait ayarlar; build'e ait hiçbir şey burada durmaz.

**Sağ panel.** En üstte DPS (referansa göre farkıyla), sonra Weapon Damage, CHC (sınır çubuğu ve boşa giden puan uyarısı), CHD, HSD, RPM, şarjör, reload. Altında recal önerileri. "Bütün stat'lar" Karşılaştır ekranına götürür.

## Görsel yön

Konu: yazın yeşile boğulmuş Washington, saha teçhizatı, teçhizat nadirlik renkleri. Renk tek vurgu olarak değil, anlam taşıyıcı olarak kullanılır: bir parçanın rengi nadirliğini söyler.

- Zemin koyu haki gri (siyah değil): `#20241F`; yüzey `#2A2F28`; çizgi `#3D443A`.
- Metin kemik rengi `#ECE7DA`; ikincil `#A3A894`.
- Seçili öğe ve ana eylem: saha turuncusu `#F0701A`. Başka yerde kullanılmaz.
- Nadirlik: Exotic kızıl turuncu `#E4572E`, High-End altın `#E0B13A`, Gear Set yeşil `#6FAF5E`, Named koyu altın `#C9972E`, Prototype soğuk çelik mavisi `#8FB3C9` (bugünkü build'in dört parçası prototype; parlak camgöbeği değil, mat). Oyundaki alışkanlığa yakın, birebir değil.
- Anlam renkleri: kazanç yeşil, kayıp kırmızı, sınır aşımı kehribar. Her zaman işaret ya da metinle birlikte (renk tek başına bilgi taşımaz).
- Yazı: tek aile, iki genişlik. Sayılar ve başlıklar Barlow Condensed (sabit genişlikli rakamlar), gövde Barlow. Bugünkü arayüz Barlow Semi Condensed'i Google Fonts'tan yüklüyor; yeni arayüzde yazı dosyaları depoda barınır (internetsiz çalışması için), dış adrese istek kalmaz.
- Biçim: düz yüzeyler, ince çizgiler, köşeler az yuvarlak. Gölge ve geçiş yok. Yoğun ama hizalı; sayılar sağa yaslı.
- Hareket yalnız kullanıcının eylemine cevap verir (kutucuk seçimi, değer değişince farkın belirmesi). `prefers-reduced-motion` gözetilir.
- Klavyeyle gezilebilir, odak halkası görünür, kontrast AA.

Ayrıntı (aralıklar, bileşen halleri, simgeler) kodlama sırasında ui-ux-pro-max, design-taste-frontend ve frontend-design skill'leriyle kurulur. İlk ekran bitince kullanıcıya ekran görüntüsü gösterilir; görünüm onayı orada alınır.

## Dil

- Sözlük: `src/i18n.ts` içinde `tr` ve `en` nesneleri. `en`, `tr`'nin tipini taşır; eksik anahtar derlemede yakalanır. Kütüphane eklenmez.
- İlk açılışta tarayıcı dili Türkçe ise Türkçe, değilse İngilizce. Seçim `localStorage`'da saklanır.
- Sayılar dile göre biçimlenir: `tr-TR` ya da `en-US`.
- Çevrilmeyenler: stat adları, parça, marka, set ve yetenek adları, oyundan gelen yetenek metinleri (hepsi oyundaki İngilizce haliyle). Build dosyasındaki `note` alanları yazıldığı dilde kalır.
- CLAUDE.md'deki "Arayüz metni Türkçe" kuralı "Türkçe ve İngilizce; yeni metin iki sözlüğe birlikte eklenir" diye güncellenir.

## Recal önerisi

Motorda yeni saf işlev (`engine/`, önce test): recal edilebilen her gear parçasında tek bir attribute'u saldırı attribute'larıyla değiştirmeyi dener, DPS'e göre sıralar, kazanç getiren ilk üçü döndürür. Kurallar (kaynak: Ubisoft yardım sayfası ve Y8 yama notları, web; oyundan doğrulanmadı, bkz. "Doğrulama notları"):

- **Hangi parça:** yalnız `highEnd`, `named` ve `gearSet`. `prototype` parçalar recal edilemez (Y8S4'ten beri yerine Prototype Schematics var; kapsam dışı). `exotic` parçalar recal edilemez.
- **Parça başına tek yuva:** parçada `recalibrated: true` işaretli attribute varsa yalnız o değişebilir. Yoksa attribute'lar tek tek denenir.
- **Sabit attribute denenmez:** `Roll`'a isteğe bağlı `fixed` alanı eklenir; katalog, named parçanın sabit attribute'unu bununla işaretler.
- **Aynı stat iki kez olmaz:** parçada zaten bulunan stat önerilmez.
- **Değer:** kataloğun `range_max` değeri (CHC 6, CHD 12, HSD 10, Weapon Handling 8).
- **Core ve talent recal'ı** önerilmez (şemada karşılığı yok).
- Değiştirilen attribute'un türü fark etmez: savunma ya da skill attribute'u da saldırı attribute'una çevrilebilir. Parçanın `mod` alanı recal değildir, denenmez.

Bugünkü build'de bu kurallarla tek aday parça eldiven (High-End, recal yuvası CHC'de): beklenen ilk sonuç "eldiven CHC 6 → CHD 12, yaklaşık +%2,5", ikincisi "CHC → Weapon Handling 8". Test bunları doğrular. Diğer dört parça prototype, çanta exotic olduğu için öneri çıkmaz; panel bunu tek cümleyle söyler ("Prototype parçalar recal edilemez").

Arayüzde attribute satırına "recal" işareti eklenir (bugün yalnız dosyadan okunuyor, arayüzden konulamıyor).

## Kurulum ve yayın

- `manifest.webmanifest`, uygulama simgesi (kendi çizimimiz, oyun amblemi değil), çevrimdışı çalışma için service worker. `vite-plugin-pwa` 2.0.0 kullanılır (npm kaydına göre Vite 8'i destekliyor; `workbox-build` ve `workbox-window` ile birlikte kurulur). Kurulumda ya da derlemede sorun çıkarsa elle yazılmış küçük bir service worker'a dönülür.
- GitHub Pages, GitHub Actions ile `main`'e her gönderimde yayınlar. Vite `base` `/division2-build-planner/` olur; manifest'in `start_url` ve `scope` değerleri ile service worker kapsamı aynı yolu kullanır. Paylaşım bağlantısı `location.pathname` kullandığı için alt yolda değişiklik gerektirmez.
- Yayını açmak depo ayarı değişikliğidir: o adımda kullanıcıya ayrıca sorulur. Görünüm bitmeden yayın yapılmaz.

## Kod yapısı

`src/App.tsx` (yaklaşık 830 satır, tek dosya) ekranlara ve ortak parçalara bölünür: kabuk, beş ekran, sağ panel, düzenleyiciler, `i18n.ts`. Build durumu, kayıt ve paylaşım mantığı tek yerde kalır ve ekranlara aktarılır. Yönlendirme kütüphanesi eklenmez; seçili ekran basit durumdur.

## Sıra

1. Motor: recal önerisi (test, sonra kod).
2. Bölme: `App.tsx` ekranlara ayrılır, sözlük gelir. Davranış aynı kalır.
3. Görsel kimlik: renkler, yazı, kabuk ve Build ekranı. Ekran görüntüsüyle kullanıcı onayı.
4. Kalan ekranlar: Karşılaştır, Kayıtlar, Kütüphane, Ayarlar.
5. Kurulum dosyaları ve yayın (kullanıcı onayıyla).

Her adımın sonunda testler ve typecheck geçer, değişiklik gönderilir.

## Doğrulama

- Motor: Vitest (mevcut 71 test + recal önerisi testleri).
- Arayüz: önizlemede elle ve ekran görüntüsüyle; iki dilde; 1100 px altı ve üstü; yalnız klavyeyle bir tur.
- Eski bir `#b=` bağlantısı ve eski bir tarayıcı kaydı yeni arayüzde açılır.
- Kurulum: Edge'de yüklenir, ağ kapalıyken açılır.

## Doğrulama notları (4 Aralık 2026)

Belge yazıldıktan sonra bağımsız bir kontrol ve beş ayrı doğrulama yapıldı (veri, motor sayıları, oyun kuralları araştırması ve çürütme denemesi, uygulama durumu). Sonuçlar:

- **Prototype parçalar recal edilemez.** Ubisoft'un Y8S1 "Rise Up" notları: prototype olan parça "can no longer be optimized or recalibrated". Y8S4 "Spearfall" (26 Kasım 2026) notları: yerine Prototype Schematics geldi. Kaynaklar: ubisoft.com/en-us/game/the-division/the-division-2/news-updates/3PTrbamgqs4rzoxSJ3bKQd/the-division-2-spearfall ve .../15OjYSjEhS2rUfiDINkRxD/the-division-2-rise-up. Bu yüzden PLAN 1.3'teki "dizlik HSD → CHD" alternatifi geri çekildi (dizlik prototype). Oyundan doğrulanmadı; kullanıcı Recalibration Station'da dizliği deneyerek bakabilir.
- **Motor sayıları:** eldiven CHC 6 → CHD 12 yaklaşık +%2,5 (gerçek motorla yeniden hesaplandı). Eldivende HSD 8,2 → CHD 12 sayıca biraz daha iyi (+%2,7) ama eldivenin recal yuvası CHC'de olduğu için oyunda yapılamaz.
- **Veri notu:** build dosyasında maske ve göğüsteki Protection from Elites 12,0 `attributes` içinde duruyor; div2hub'da PfE yalnız gear mod'u (üst değer 13). Büyük olasılıkla mod yuvasındaki mod attribute olarak yazılmış. Toplamı ve golden testi değiştirmez; bu işte dokunulmaz, PLAN 3.2'ye not düşülür.
- **Prototype üst değerleri** (CHC 9, CHD 18, HSD 15, WH 12; div2hub `proto_max`) motorda kullanılmıyor; recal önerisi prototype'ı kapsamadığı için bu işte gerekmez.
- **Şema:** `Roll`'da sabit attribute işareti yoktu, `recalibrated` arayüzden konulamıyordu; ikisi bu işte eklenir.

## Yapana bırakılanlar

Bileşen sınırlarının tam yeri, CSS'in düzeni (tek dosya ya da ekran başına), simge kaynağı, seçili ekranın adreste tutulup tutulmayacağı, service worker'ın önbellek stratejisi, kutucukların tam içeriği ve aralıklar.

## Sonraki projeler

**Yapay zekâ build danışmanı** (kullanıcının isteği, bu uygulama bitince): kullanıcı "DPS build'i", "tank build'i" gibi bir hedef yazar; model katalogdan parça seçip motorla hesaplayarak öneri verir. Bugünden bilinenler: motor saf işlevler olduğu için modelin çağıracağı araçlar hazır (`aggregate`, `dps`, katalog araması, recal önerisi). Site statik olduğundan API anahtarı siteye gömülemez; o zaman karar verilecek iki yol var: kullanıcının kendi anahtarını girip tarayıcısında saklaması ya da küçük bir sunucu. Tank önerisi için motorun savunma tarafını (armor, direnç, etkin can) hesaplaması gerekir; bugün bunlar yalnız toplanıyor.

**Prototype Schematics** (Y8S4): prototype parçalarda recal'ın yerini alan sistem. Şema listesi ve değerleri Ubisoft'un yayınladığı tabloda; veri girilirse öneri motoru prototype parçaları da kapsayabilir. Kullanıcının build'inin dört parçası prototype olduğu için danışmandan önce yapılması anlamlı.

**Tanıtım videosu** (Remotion): uygulama bitince ekran kayıtlarından.
