# 00-ONCE-BUNU-OKU.md  (CLAUDE İÇİN — yeni sohbete devir notu)

**MAG AMBALAJ Fabrika Stok & Sevkiyat** programı (PWA). Kullanıcı firma sahibi, **kod bilmez, Türkçe yazar**.
Bütün işi sen yaparsın: kodu değiştirir, sınar, GitHub'a gönderir, Firebase kurallarını yayınlarsın.
Kullanıcıdan dosya yüklemesini ya da kopyala-yapıştır yapmasını **isteme**. Projeyi anlatmasını da isteme; her şey burada ve `PROJE-NOTLARI.md`'de.

## Hemen yap
1. Repoyu ekle ve klonla: **xfranerx53/fabrika-sevkiyat** (push erişimi). Gerekirse özel repo **xfranerx53/mag-yonetim** (Mikro verisi, aktar.py, günlük teşhis kopyası `fabrika-sevkiyat/veri.json`).
2. `PROJE-NOTLARI.md`'yi oku: Bölüm 0 (kurallar), 8.5 (DERSLER) ve en alttaki günlüğün son ~30 satırı (en yeni sürümler).
3. `node kontrol.js` çalıştır. Kullanıcıya tek cümleyle sürümü söyle, sonra isteğini yap.

## Yayın akışı (kullanıcı hiçbir şey yapmaz)
- Kod değiştiyse: `node kontrol.js --artir` → `PROJE-NOTLARI.md`'de «**GÜNCEL SÜRÜM: vNNN**» satırını güncelle + günlüğe bir satır ekle → `node kontrol.js` («SONUÇ: Sorun yok» olmalı) → commit + `git push origin main`.
- Push'tan sonra «Siteyi yayınla» iş akışı Firebase Hosting'e (**magambalaj.web.app** = herkese verilen adres; sevkiyat-fc22b.web.app = eski kurulumlar) ve GitHub Pages'e (xfranerx53.github.io/fabrika-sevkiyat) kendisi yayınlar. `gh run list -L 3` ile kontrol et.
- **rules.json** değiştiyse PUSH'TAN SONRA kuralları yayınla:
  `gh api -X POST repos/xfranerx53/fabrika-sevkiyat/actions/workflows/yonetim.yml/dispatches -f ref=main -f "inputs[islem]=kural-yayinla"`
  (Push'tan ÖNCE tetiklersen eski kurallar yayınlanır.) Diğer işler: `teshis`, `cari-aktar`, `mikro-maliyet` (.github/yonetim.mjs).
- Commit mesajı sonuna sistemin verdiği Co-Authored-By satırlarını ekle.

## Sınama (telefon yok — dürüstçe «canlıda denenmedi» de)
- Playwright + sahte Firebase ile: repoyu bir klasöre kopyala, `python3 -m http.server 8765` ile sun, `firebase-app.js` isteğini sahte Firebase'e yönlendir (window.__DB / window.__UID). Sahte Firebase repoda: `test-fakefb.js` (sitede yüklenmez, sadece sınama için) (auth + database: ref/child/once/on/off/set/update/remove/push/transaction, sorgular, Reference.prototype + toString/root, ServerValue.TIMESTAMP).
- Ekran görüntüsü al, bak, sonra yayınla.
- Kurallara karşı gerçek sınama: özel depo `mag-yonetim/araclar/kural-sina` (Firebase emülatörü, GitHub Actions «Kural sınama»; canlı veriye yazmaz).
- **Canlı sınama** (v199): Actions › «Canlı sınama» (gerçek siteye test hesaplarıyla girer, akışları dener, kendi kayıtlarını siler; bildirim gitmez). Yalnız temizlik için `mod=temizle`. Yeni özellik eklenince `.github/canli-sina.mjs`'ye adım ekle. Sabah kontrolü ajanı günlük rapor verir (mag-yonetim/fabrika-sevkiyat/OZET.md); bulduğu yamalar `mag-yonetim/bekleyen/` altında sahip onayı bekler.

## Kullanıcının kalıcı istekleri
- Her şeyi Claude yapsın; kullanıcıya yükleme/yapıştırma işi bırakma.
- Mikro muhasebe programında **yalnız okuma/rapor**; hiçbir kayıt/ayar değiştirme. Mikro çıktıları ofis PC'sinde masaüstündeki «Atılacaklar» klasörüne. Mikro açıksa yeniden açma.
- Cevaplar kısa, Türkçe, maddeli; telefon ekranına sığsın.

## Şu anki durum (31.12.2026, v310)
- **SADE EKRAN DENENDİ, OLMADI (sahip, 28.12.2026):** v271'deki tek işlik operatör ekranını sahip «bu olmadı, tamamen herkesten kaldır» dedi, v274'te kaldırıldı. YENİDEN YAPMA; operatör ekranı v270'teki hâlidir. Yöneticinin Üretim listesine operatör düğmesi koyma. İşi değiştiren her tek dokunuş `yazGeri` / `geriCubuk` (geri.js) ile geri alınabilir olmalı.
- **📘 KILAVUZ HER DEĞİŞİKLİKTE GÜNCELLENİR (sahibin KALICI isteği, 29.12.2026: «her eklemede burası da güncellensin»):** ekranda bir şey eklenir, değişir ya da kalkarsa AYNI sürümde `kilavuz.js` (📖 Nasıl? › 📘 Kılavuz: bölüm bölüm neyi, nasıl, NEDEN; yalnız ilgili görevlerin konusu) VE `yardim-kilavuz.txt` (❓ asistan) güncellenir. Yayından önce `kilavuz.js`'teki `gozden` yeni sürüme, `tarih` bugüne çekilir; `kontrol.js` sürüm tutmazsa ya da kılavuzda «…» içinde yazan düğme programda yoksa yayını durdurur. Yalnız görünmeyen bir düzeltme yaptıysan da bakıp `gozden`i çek. Düğme adı olmayan alıntıyı “…” ile yaz. Kişi/müşteri adı yazma.
- **v288 (29.12.2026):** satış tutarı raporda `isFiyat`'tan (kg ya da koli fiyatı × teslim); pencereler iş listesine (`isE`) güveniyorsa önce `isYukle()` + yüklenmeyi bekle (menüden açılınca boş liste yanlış bilgi yazdırır; sınama `yerel/ayni.mjs`). «Vardiyaya geldim» hatırlatması sunucuda `gelZaman` (kapatma `vardiya/ayar/gelHat`), resmî tatilde gitmez.
- **👷 TAKİP TEK EKRANDA (v286, sahibin isteği 29.12.2026):** kişi takibi gerektiren her yeni şey `takip.js` (`TKP`) dökümüne satır olarak eklenir; ayrı takip ekranı açma, çalışana fazladan düğme koyma. Geliş saati `vardiya/gelis/{gün}/{uid}` (ilk basış kalır).
- **SEÇİM KURALI (sahip, 28.12.2026):** tik / seçim konan her düğmeye ikinci dokunuş seçimi kaldırır (zorunluysa göndermeden önce sorulur).
- **📋 SİZDEN BEKLENENLER (v281, sahibin isteği 28.12.2026):** yöneticiden cevap bekleyen her yeni şey `beklenen.js` listesine girer (tek dokunuşla cevap + ↩ Geri al); ana menüye ya da panele AYRI şerit/kart ekleme. Yöneticinin verdiği her karar `BKL.yaz(...)` ile kaydedilir (öteki yöneticiler kimin cevapladığını görür).
- **MAKİNE SEÇİMİ OTOMATİKLEŞTİRİLMEYECEK (sahip, 28.12.2026):** makineyi operatör seçer, iş emrindeki seçim de olduğu gibi kalır; aynı ürün farklı makinede kesilebiliyor (torba kulplu makinede, el geçme Esmak'ta…). İleride genel kayıttan hangi ürünün nereye gittiği doğrulandıktan sonra konuşulacak.
- **OPERATÖRE İNİSİYATİF (sahip, 28.12.2026; 29.12.2026'da YALNIZ EKSTRUDER ve MATBAA'ya indirildi):** kesimde sırayı yalnız yönetici değiştirir, kesimciye «Öne al» / «Aynı en» kutusu gösterme (`isplan.js` SIRAOP + `rules.json` plan/$a). Ekstruder ve matbaada yöneticinin iş sırası öneridir; operatör kendi makinesinde değiştirebilir (⬆ Öne al) ve makine bir kazana ayarlıyken aynı ölçüdeki işleri birlikte ya da peş peşe yapabilir. Operatörü sıraya kilitleyen bir şey ekleme; mutlaka önce yapılacak iş için «🔴 Önce bu» var.
- **EKSTRUDER BOYASI (Masterbatch) KG sayılır**, paket değil (sahip, 28.12.2026).
- **MİKRO VERİSİ YOK (sahip, 28.12.2026):** program yalnız kendi içindekileri baz alır. Mikro'dan gelen alacak / ödeme / bakiye / çek / satış özeti gösterilmez (mikroozet.js silindi; geri istenirse git geçmişi v270). Cari listesi (ad, adres, telefon) duruyor. `mikroOzet` ve `cariBakiye` verisi silinmedi ama hiçbir ekran okumaz.
Son eklenenler (ayrıntı PROJE-NOTLARI sonunda):
- v231–235 (23.12, «program herkese açılıyor» turu) ▶ Başladım, 🔑 Şifremi unuttum, 👋 ilk giriş anlatımı (rehber.js), 🌙 gün özeti, internetsiz kayıt saklama (kalici.js), iki sunucu adresi (sunucuIste), bildirim kayıtları RTDB `pushAbone`, «aynı kaydı iki kişi işledi» koruması (taze/isTaze/durBak), onay bekleyen teslimler. **Menünün şekli ve sırası sahibin beğendiği hâl: DOKUNMA.**
- v222–228 (22.12) **Stok sayımı günü hatırlatması** (sayim.js + bildirim sunucusu «scheduled», ayar ⚙️ Ayarlar › Stok sayımı) ve **her rolün ekranı sadeleşti** (kolay.js; menü kutucukları + bekleyen iş sayısı, operatörde işler önde, depo girişi tek adım, BİTEN'de kısa kart, BASKILI uyarısı, 📲 Davet et). Sahibi bu iş için tam yetki vermişti.
- 21.12 Günlük yedek: mag-yonetim sürüm ekleri (yedek-YYYY-AA: tam yedek .json.gz + Dosyalar .xlsx), ofis PC masaüstü «fabrika stok sevkiyat yedek dosyaları» klasörüne Windows görevi «MAG Fabrika Yedek» indirir (sunucu /yedek-liste, /yedek-indir; anahtar PC'de _program/anahtar.txt). Zamanlama (v230): 10 dakikalık turda son tam yedek 10 saatten eskiyse teşhis+yedek+PDF alınır.
- v229 **PDF yedeği**: Dosyalar'daki her kaydın PDF'i (fotoğraflarıyla) teşhis işinde yapılır → `yedek-YYYY-AA/pdf-*.zip`; durum `ayarlar/yedekDurum {pdf, pc}` (Yönetici Paneli › Yedek durumu). Ofis PC betiğinin aslı `mag-yonetim/araclar/pc-yedek/yedek-indir.ps1`; değişince önce `pc-yedek-sina.yml` (gerçek Windows) geçmeli, sonra PC'deki `_program` klasörüne kopyalanır. Silinen PDF kendiliğinden geri iner.
- v208 Gemini model adları Google'dan dinamik seçiliyor (sunucu + gemini-model.js); yardım asistanı canlıda çalışıyor.
- v207 **❓ Yardım asistanı** (yardim.js, yardim-kilavuz.txt, bildirim sunucusu /yardim). Çalışan ekranında bir şey değişince **yardim-kilavuz.txt** de güncellenir.
- v306 dil seçeneği (30.12.2026, sahip istedi): YALNIZ üç operatör rolü; arayüz Arapça/Darice/İngilizce (`dil-cekirdek.js` + `dil.js` + `dil-sozluk.txt`). Fiş, sahibin yazdıkları, müşteri, ölçü, mesaj çevrilmez (`data-ham`); veritabanına çeviri yazılmaz. Operatör ekranına yeni yazı → sözlüğe satır; sınama `mag-yonetim/test-duzenegi/yerel/dilgez.mjs`, `dilakis.mjs`, `v306.mjs`. (v206'daki eski dil modülü 22.12.2026'da kaldırılmıştı.)
- v205 **Fabrika işleyişi** (fabrika.js): makine planı, vardiya teslimi, 🏭 MAKİNELER (verim, bakım, fire hedefi, hammadde, vardiya notları, kalite), depo girişinde kalite kontrol.
- v204 **Mesajlar herkese + cevap + 🔧 makine arızası (fotoğraftan seçilir)**; fire.js'te artık yalnız fire. Makine listesi mesaj.js MAK, fotoğraflar makine/.
- v203 **✉️ Yönetici mesajları** (mesaj.js): kişiye/herkese mesaj, program içi bağlantı (sekme, rota, iş emri, web), gönderilenlerde kim okudu.
- v202 **Sevkiyatta araç yükü + rota**: araç başına toplam kg ve renkli doluluk çubuğu (Isuzu 5.500, Ford 3.000 kg — app.js ARAC_KAP), araç başına rota (otomatik en kısa + elle ↑↓, kaydedilen sıra şoförde de görünür, Google Haritalar'da açılır). rules.json: urunler/$id/rotaSira.
- **21.12.2026 Pazartesi: program tüm fabrikada yürürlüğe girdi.** Bundan sonra çalışanların göreceği her değişiklik önce sahibe sorulur; hata düzeltmeleri bekleyen/ altına yama. Veri tüketimi canlı sınamada ölçülür (18.12: açılışta yönetici ~0,9 MB, depo ~0,4 MB, ekstruder ~0,1 MB → aylık tahmin 10 GB ücretsiz sınırın çok altında). Google Monitoring kota ölçümü faturalandırma istediği için çalışmıyor (zararsız uyarı).
- v201 **Deneme öncesi sağlamlaştırma**: güncelleme sonrası bağlantı kopunca uygulamanın açılmaması (sw.js) düzeldi; zararsız ResizeObserver kaydı yok; **günlük tam veritabanı yedeği** özel depoda `yedek/fabrika/` (son 30 gün, teşhisle birlikte alınır).
- v200 **İş emri formunda KLİŞE alanı**; form sırası fişteki gibi (Boy yukarı, Baskı rengi aşağı). rules.json değişti → kural-yayinla.
- v199 **13 senaryo (teslim.js)**: kısmi teslim, bekleyen mal günü, iptal/stoğa al, eksik-fazla teslim, iade, numune/hediye/iç kullanım, toplu elden, kesimsiz iş, fason, teslim alan+foto, depo düzeltme, ödeme bekleyen. rules.json değişti → push sonrası kural-yayinla.
- v174–175 oturum yönetimi + çevrimiçi durumu · v176 sütunlar yerinde kalır + ölçüye ayrı fiyat · v177–178 formda TERMİN / SP. NO (kalın)
- v179 «⤴ Başka aşamaya gönder» + Tüm fişler tüm aşamalar · v180 fişler en yeni en üstte · v181 «Form» yerine «Fişler» ızgarası
- v182 tek **⚙️ Ayarlar** penceresi (ayarlar.js) · v183 telefonda tek sütun fiş + telefonun GERİ tuşu menüye döner
- v185 çalışanlara vermeden önce tam kontrol: 7 rol tarandı, emülatörde kural sınaması 39/39 (mag-yonetim/araclar/kural-sina). Operatörlere Üretim ekranında «⚠️ Fire / Arıza kaydet».
- v186 etiket işin adı çok satırlı büyük yazı · v187 **🖨️ direkt etiket basımı** · v188 etikette ADET (sipariş÷koli kg, elle değişir) · v189 sade etiket penceresi: Getir/Kaydet, küçük etikette QR yok · v190 Getir'de her etiket silinebilir (etiketGizli) + küçük önizleme + GoLabel etiketleri aktarıldı (etkyazici.js + yazici/ yardımcı; ayrıntı PROJE-NOTLARI günlüğünde, canlıda denenmeyen kısımlar orada yazılı). · v191 **ana yönetici kilidi (ÖMER BOSTAN @mag), «Üyeliği kaldır», ikinci onaylar, günde 3 hesap sınırı (worker), depolama izleme** — ANA_UID app.js+rules.json+worker'da aynı · v192 yalnız bildirim sunucusu sürüm etiketi · v193 **etiket: Logolu/Logosuz düğmeleri, kayıtlar kendi tasarımıyla (tip/mag/qr/rot), Getir'de 4 bölüm (Baskılı/Baskısız × büyük/küçük), küçük etikette logo+QR geri**; v194 yazım yönü (rot/krot) ortak ayarda, baskısız küçükler yatay; dışarıdan hesap açma KAPALI (v191 canlı sınama geçti). · v195 **🕘 vardiya / çalışma saatleri (DENEME, sistem KAPALI gelir)**: vardiya.js, kişi başına plan (sabit ya da haftalık dönüşüm), esneklik 60 dk, vardiya bitince boşta kalınca otomatik çıkış (çıkış saati = son kullanım), giriş/çıkış raporu — Ayarlar › Vardiya; ayrıntı PROJE-NOTLARI günlüğünde. · v196 **etiket yazıcı kurulumu kök hata düzeltmesi** (Türkçe harfli Windows kullanıcı adında yardımcı hiç başlamıyordu → «Uzak sunucuya bağlanılamıyor»; artık yol vbs'ye yazılmıyor, 25 sn bekleme, hata nedeni Türkçe yazılıyor; Windows'ta GitHub'da 5 senaryo sınandı). · v197 **Yeni etiket'te QR üretilmiyordu → düzeltildi** (iş emri yoksa QR = etiket yazısı, yazı değişince güncellenir). · v198 **🤝 Elden (sevkiyatsız) teslim: depodan doğrudan Dosyalar'a** (depo penceresinde kutu + BİTEN kartında düğme; yönetici doğrudan Dosyalar, diğerleri yönetici onayına).
- v184 **🕘 İşlem geçmişi ve geri al** (islem.js; Ayarlar › Yönetici). Bütün yazmalar sarılır, `islemler/` altına eski/yeni değer yazılır.

Bekleyen / ertelenen konular (14.12.2026: patron «Mikro tam oturduktan sonra, ileride bakarız» dedi; kendisi istemeden açma):
- Mikro: X (faturasız) tarafı dosyaları gelmedi (hesap planı, 100–999 mizanlar, X personel muavini, kasa/banka) → gerçek maaş gideri eksik. Ekim bordrosu Mikro'ya işlenmemiş. ERTELENDİ.
- Gider hesabı düzeltmeleri: «kira»ya karışan finansal kiralama faizi (780.02), 770.04 alt hesaplarının hepsinin «nakliye» sayılması, satış = resmi + X ayrımı, Ekim kg kaynağı. ERTELENDİ.
- «Mikro günlük aktarım» zamanlanmış görevi (trig_01L3grhpVPdCxyj7XCY5SHRy) 14.12.2026'da patronun isteğiyle KAPATILDI (enabled=false, silinmedi). İleride yeniden açılacaksa update_trigger enabled=true.
- v239 **Yetki kuralı**: bir rolün bölüme izni varsa istemcide rol adı yazma (`rol==="Depo Görevlisi"`), `modGor(...)` / `asamaYap(...)` kullan; muhasebe = depo görevlisi + fazlası. Liste sorgularına `limitToLast` koyarken açık (bitmemiş) kayıtların hepsi gelmeli.
- v239 **Rol tarama**: büyük değişiklikten önce `dene` dalına gönder → mag-yonetim `rol-tara.yml` (`dal=dene`) → bulgular temizse main.
- Ofis PC'si (desktop-cg13dmn, TPM yok) oturum kopunca yeniden bağlanamıyor; yeni sohbet gerekebiliyor.
- Önerilmiş, seçilmemiş: kişi kartı / bugün ne yaptı, hareketsiz hesap uyarısı, duyuru + okundu, işi kişiye atama, iş emri ↔ fatura eşleşmesi, kârlılık raporu, teklif, granül dengesi, şifre sıfırlama, Gemini anahtar kısıtı, foto yedeği.

`ARSIV-GUNLUK.md` eski geçmiştir; gerekmedikçe okuma.
