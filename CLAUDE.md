# CLAUDE.md — önce bunu oku (kısa tutuldu; ayrıntı ilgili dosyada, burada TEKRAR YOK)

MAG AMBALAJ fabrika stok ve sevkiyat programı. Sahibi kod bilmez, Türkçe yazar; işi sen yaparsın, ondan yükleme/yapıştırma isteme. Cevaplar kısa, Türkçe, maddeli.

**Önce oku:** `00-ONCE-BUNU-OKU.md` (yayın akışı, sınama, kalıcı istekler). Ayrıntı gerekirse `PROJE-NOTLARI.md` (Bölüm 0, 8.5 ve en alttaki son ~30 günlük satırı). `ARSIV-GUNLUK.md` eski geçmiş: gerekmedikçe okuma.

**Kullanım tasarrufu (Claude Pro sınırı):** yeni iş = yeni sohbet. Büyük dosya/log/JSON'u sohbete dökme: `grep`, `head`, `tail`, `| cut -c1-200` ile yalnız gereken kısmı oku. Teşhis için `yonetim` iş akışı (teshis/komut). Canlı sınamayı yalnız canlıyı etkileyen değişiklikten sonra çalıştır. Günlük kayıtlar arşivde kalır, okunmaz.

**Değişmez kurallar**
1. Mikro muhasebe: yalnız okuma/rapor. Mikro'ya kayıt, ayar veya veri yazma; yazma gerekirse önce sahibinin açık izni, yedek ve test şirketi.
2. Canlı veriyi silme/yazma işinde: önce kaç kayıt olduğunu say ve göster → yap → sonra yine say. Kendi açtığın deneme kayıtlarını kendin temizle.
3. Müşteri/kişi bilgisini genel depoya veya genel günlüğe yazma (özel depo `mag-yonetim` var). Günlükte yalnız sayılar.
4. Bildirim sunucusu kodunda (`cloudflare/` klasörü) sahibinin iletişim bilgisi var: o dosyayı shell ile okuma/arama, Read ve Edit araçlarını kullan; bu bilgiyi komuta veya adrese yazma.
5. Engellenen eylemi başka yoldan deneme; sahibine söyle.

**Çalışan ekranı değiştiyse:** yardım asistanının kılavuzu `yardim-kilavuz.txt` de güncellenir. 
**Dil (v306):** program Türkçe; yalnız üç operatör rolü 🌐 ile Arapça/Darice/İngilizce arayüz seçebilir. Operatörün gördüğü yeni yazı → `dil-sozluk.txt`'ye satır (`Türkçe|English|العربية|دری`); veri/isim gösteren yeni yer → `data-ham`. Fiş, sahibin yazdıkları, mesajlar ve veritabanı hep Türkçe kalır.

**İş bitti sayılır:** `node kontrol.js` → «Sorun yok» + (varsa) emülatör kural sınaması geçti + sınama yapıldıysa söyle, yapılmadıysa «canlıda denenmedi» de.

**Büyük/belirsiz işte** (ör. Mikro'ya yazma, yeni modül): koda girmeden önce sahibine en fazla 3 kısa soru sor; tasarımda tek çıktı yerine 2-3 seçenek göster.
