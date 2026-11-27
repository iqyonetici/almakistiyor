# AlmakIstiyor — Tam Proje Handoff

> **almakistiyor.com** — Türkiye'nin alıcı odaklı ters ilan platformu.
> Alıcılar talep girer, satıcılar bulur. Satım ilanı YOKTUR.

---

## 1. PLATFORM KARŞILAŞTIRMASI

| Özellik | Web (Masaüstü) | Web (Mobil) | APK (Android) |
|---|---|---|---|
| Teknoloji | Next.js 15 Pages Router | Aynı kod, responsive CSS | Flutter (tek `main.dart`) |
| Deploy | Vercel CLI | Vercel CLI | APK build → elle yükleme |
| Supabase bağlantısı | Supabase JS client | Supabase JS client | Direkt REST API (http paketi) |
| Navbar | Logo + Arama + İlan Ver butonu | Logo + İlan Ver (arama gizli) | Kendi AppBar |
| Hero | NE ALMAK İSTİYORSUN + daktilo + ok akış (yatay, tek satır) | NE ALMAK İSTİYORSUN + daktilo 2 satır + ok akış (2×2 grid → tek satır) | NE ALMAK İSTİYORSUN + daktilo 2 satır + ok akış (CustomPainter ok şekli) |
| Arama | Navbar'da daima görünür | Hero altında, belirgin kenarlık | Hero içinde, yarı saydam kutu |
| İlan Ver butonu | Navbar'da turuncu | Hero altında büyük sarı buton | Hero içinde büyük sarı buton |
| Admin panel | 7 sekme (Dashboard, Onaylar, İlanlar, Kullanıcılar, Paketler, Destek, + diğerleri) | Aynı | 6 sekme (Dashboard, Onaylar, İlanlar, Kullanıcılar, Paketler, Destek) |
| Bottom nav | Yok | Ana Sayfa / Kategoriler / İlan Ver / Mesajlar / Profil | Ana Sayfa / Kategoriler / İlan Ver / Mesajlar / Profil |
| Görüntüleme sayacı | `[id].js` açılışında `goruntuleme_arttir` RPC | Aynı | `_goruntulemeArttir()` → önce RPC, fallback REST PATCH |
| Sıralama seçenekleri | En yeni / En eski / En çok görüntülenen / En az görüntülenen / En düşük bütçe / En yüksek bütçe | Aynı | En yeni / En eski / En ucuz / En pahalı / En çok görüntülenen |
| Daktilo kelimeler | İstanbul'da kiralık ev · İkinci el araba · Kelepir arsa · iPhone 17 Pro Max · Satılık daire · LGS için özel öğretmen · İkinci el beyaz eşya · Temizlik hizmeti | Aynı | Aynı (çift tırnak ile, tek tırnak yasak) |

---

## 2. DOSYA YAPISI

### Web Sitesi

> ⚠️ **GÜNCEL YOL (2026-06-30 itibariyle):** `D:\onemli_yedek\almakistiyor\`
> OneDrive senkronizasyonu CCleaner ile kapatılıp dosyalar karıştığı için
> `C:\Users\ccane\OneDrive\Desktop\almakistiyor` artık GEÇERSİZ/eksik.
> Doğrulama: Vercel build logundaki tüm dosyalar (api/bildirim-mail.js,
> guvenlik.js, satici.js, blog/, vs.) birebir aynı boyutlarda bu klasörde
> bulundu. MD5 hash karşılaştırmasıyla da doğrulandı (index.js, [id].js
> Downloads'taki en güncel dosyalarla birebir eşleşti).
>
> **2026-06-30 deploy süreci:** Bu klasörden önce `vercel` (preview) ile
> test edildi, dolandırıcılık uyarısı kutusu doğrulandı, sonra `vercel --prod`
> ile canlıya alındı. Bundan sonra her deploy öncesi bu sıra izlenmeli:
> 1) yedek al, 2) preview test et, 3) prod'a geç.

```
D:\onemli_yedek\almakistiyor\
├── src\
│   ├── pages\
│   │   ├── index.js              ← Ana sayfa (hero, ilan listesi, filtreler)
│   │   ├── kayit.js              ← Üye ol sayfası
│   │   ├── giris.js              ← Giriş sayfası
│   │   ├── panel.js              ← Kullanıcı paneli
│   │   ├── admin.js              ← Admin paneli (7 sekme)
│   │   ├── ilan\
│   │   │   └── [id].js           ← İlan detay sayfası (görüntüleme++)
│   │   ├── kategori\
│   │   │   └── [slug].js         ← Kategori sayfası
│   │   └── api\
│   │       ├── ilan-suresi-kontrol.js
│   │       └── ilan-uzat.js
│   ├── components\
│   │   ├── Navbar.js             ← Navbar (logo + arama + ilan ver)
│   │   ├── IlanForm.js           ← İlan ver formu (6 adım, hem oluşturma hem düzenleme)
│   │   └── ...
│   └── lib\
│       └── supabase.js           ← Supabase client
├── public\
│   └── almakistiyor-icon.png     ← Logo
└── .env.local                    ← Supabase key (GIT'E COMMIT ETME)
```

### APK (Flutter)
```
D:\almakistiyor2\
├── lib\
│   ├── main.dart                 ← TEK DOSYA (~7300 satır)
│   └── sehirler.dart             ← 81 il/ilçe listesi
├── android\
│   └── app\
│       └── build.gradle.kts      ← NDK: 27.0.12077973
├── assets\
│   └── icon.png                  ← Uygulama ikonu
└── pubspec.yaml                  ← Paketler: http, intl, url_launcher
```

---

## 3. YEDEK SİSTEMİ

> **Not (2026-07-30):** Aşağıdaki "Yedek Script" bloğu, script'in temel/tarihsel
> iskeletidir (kod kopyalama kısmı). Script zaman içinde genişletildi — çalışan
> güncel hâli ayrıca `db_yedek.js` çağırarak 14 Supabase tablosunun verisini
> (JSON), şemayı ve storage bucket'larını da yedekliyor, en sonunda Vercel
> ortam değişkeni **isimlerini** de kaydediyor (gerçek gizli değerlerini DEĞİL —
> bkz. aşağıdaki "TAM YEDEK" bölümü, bu boşluğu kapatan ek adımlar orada).
> Script'in tam güncel içeriğini görmek gerekirse `Get-Content D:\yedek_al.ps1`
> ile canlı dosyadan okunmalı, bu dosyadaki kod bloğuna körü körüne güvenilmemeli.

### Yedek Konumları (örnek — gerçek klasör)
```
D:\onemli_yedek\
├── 2026-07-30_11-56\            ← Son tam yedek (kod + veri + TAM SQL)
│   ├── uygulama\                ← lib/, android/, assets/, pubspec
│   ├── website\                 ← src/, public/, content/, .env.local
│   └── database\
│       ├── sema.json                        ← Kolon yapıları (JSON)
│       ├── *.json                           ← 14 tablonun verisi (adminler,
│       │                                       ilanlar, kullanicilar, vb.)
│       ├── vercel_env_GIZLI.env             ← Development env, GERÇEK değerler
│       ├── vercel_env_PRODUCTION_GIZLI.env  ← Production env, GERÇEK değerler
│       └── tam_sql_yedek.sql                ← pg_dump tam döküm (auth.users,
│                                                RLS kuralları, fonksiyonlar
│                                                dahil 49 tablo)
└── apk\
    └── almakistiyor.apk         ← Son release APK (her build üzerine yazar)
```

### Standart Yedek Alma (PowerShell)
```powershell
powershell -ExecutionPolicy Bypass -File D:\yedek_al.ps1
```
> **Not:** Doğru çağrım şekli budur. `D:\yedek_al.ps1 -ExecutionPolicy Bypass`
> YANLIŞ — parametre script'e değil `powershell.exe`'ye verilmeli, aksi halde
> "dosya dijital olarak imzalanmamış" hatası alınır. (`& D:\yedek_al.ps1`
> imzalama politikası izin veriyorsa da çalışabilir ama garanti değil.)

Bu komut kod + tablo verileri (JSON) + şema + Vercel env **isimlerini**
yedekler. **Gerçek gizli değerleri ve auth.users/RLS dahil tam SQL dökümünü
KAPSAMAZ** — "site tamamen silinirse sıfırdan ayağa kaldırabilirim" seviyesi
için aşağıdaki TAM YEDEK adımları da ayrıca çalıştırılmalı.

### Yedek Script (`D:\yedek_al.ps1`) — temel iskelet
```powershell
$tarih = Get-Date -Format "yyyy-MM-dd_HH-mm"
$hedef = "D:\onemli_yedek\$tarih"
New-Item -ItemType Directory -Path "$hedef\uygulama","$hedef\website","$hedef\database" -Force
Copy-Item "D:\almakistiyor2\lib" "$hedef\uygulama\lib" -Recurse -Force
Copy-Item "D:\almakistiyor2\android" "$hedef\uygulama\android" -Recurse -Force
Copy-Item "D:\almakistiyor2\assets" "$hedef\uygulama\assets" -Recurse -Force
Copy-Item "D:\almakistiyor2\pubspec.yaml","D:\almakistiyor2\pubspec.lock" "$hedef\uygulama\" -Force
$kaynak = "D:\onemli_yedek\almakistiyor"
foreach ($k in @("src","public","content","scratch",".vscode",".vercel")) {
    if (Test-Path "$kaynak\$k") { Copy-Item "$kaynak\$k" "$hedef\website\$k" -Recurse -Force }
}
Get-ChildItem $kaynak -File | Copy-Item -Destination "$hedef\website\" -Force
Write-Host "Yedeklendi: $hedef"
# (Güncel script ayrıca db_yedek.js ile tablo/şema/storage yedeği ve
#  Vercel env isim listesi de alıyor — bkz. yukarıdaki not.)
```

### TAM YEDEK — "Her Şey Silinse Bile Ayağa Kaldırabilirim" Seviyesi (2026-07-30 eklendi)

Standart `yedek_al.ps1` yeterli değildir çünkü şunları KAPSAMAZ: kullanıcıların
gerçek giriş bilgileri (`auth.users`), RLS güvenlik kuralları, veritabanı
fonksiyonları (örn. `goruntuleme_arttir`), ve Vercel'deki gizli anahtarların
**gerçek değerleri**. Bunları tamamlamak için standart yedekten SONRA şu iki
ek adım çalıştırılmalı:

**1) Vercel ortam değişkenlerinin GERÇEK değerlerini çek** (her iki ortam ayrı):
```powershell
cd D:\onemli_yedek\almakistiyor
vercel env pull "D:\onemli_yedek\<TARIH_KLASORU>\database\vercel_env_GIZLI.env"
vercel env pull "D:\onemli_yedek\<TARIH_KLASORU>\database\vercel_env_PRODUCTION_GIZLI.env" --environment=production
```
> `--environment=production` **verilmezse** varsayılan olarak `development`
> ortamı çekilir — canlıda kullanılan gerçek key'ler farklı olabileceği için
> ikisi de ayrı ayrı çekilmeli.

**2) Tam SQL dökümü al (auth.users + RLS + fonksiyonlar dahil)** — `pg_dump`
gerektirir, bu bilgisayarda `D:\pgtools\postgresql-18.4-2-windows-x64-binaries\
pgsql\bin\pg_dump.exe` konumunda kurulu (EnterpriseDB "binaries" zip'i,
`https://www.enterprisedb.com/download-postgresql-binaries` adresinden,
kurulum gerektirmez, sadece zip aç):
```powershell
$env:PGPASSWORD = "<DB_SIFRESI>"
```
Ayrı satırda:
```powershell
& "D:\pgtools\postgresql-18.4-2-windows-x64-binaries\pgsql\bin\pg_dump.exe" -h aws-0-eu-west-3.pooler.supabase.com -p 5432 -U postgres.weytlawfdgzxuypycuzz -d postgres -f "D:\onemli_yedek\<TARIH_KLASORU>\database\tam_sql_yedek.sql"
```
- **DB şifresi** Supabase Dashboard → proje → **Settings → Database →
  Database password → Reset password** ile alınır/sıfırlanır. Bu şifre
  sitenin çalışmasını (Vercel/`SUPABASE_SERVICE_ROLE_KEY` API key'i) ETKİLEMEZ
  — tamamen ayrı bir kimlik doğrulama sistemi, güvenle sıfırlanabilir.
- **Şifre sıfırlandıktan hemen sonra "password authentication failed" hatası
  alınırsa** panik yapma — Supabase'in yeni şifreyi altyapıya yayması 1-3
  dakika sürebiliyor, birkaç dakika bekleyip aynı komutu tekrar dene.
- Başarı doğrulaması (hata çıkmadan sessizce tamamlanır):
  ```powershell
  Get-Item "D:\onemli_yedek\<TARIH_KLASORU>\database\tam_sql_yedek.sql" | Select-Object Name, Length
  Select-String -Path "D:\onemli_yedek\<TARIH_KLASORU>\database\tam_sql_yedek.sql" -Pattern "CREATE TABLE" | Measure-Object
  ```
  `CREATE TABLE` sayısı **49** civarı çıkması beklenir (public şema + auth +
  storage/realtime sistem tabloları dahil) — sadece 14 değil.

**⚠️ Güvenlik — bu klasör asla buluta/Git'e gitmemeli:**
`vercel_env_*_GIZLI.env` ve `tam_sql_yedek.sql` dosyaları ham şifreler ve API
anahtarları içerir. `D:\onemli_yedek\` klasörü GitHub'a push edilmemeli, ve
OneDrive gibi otomatik bulut senkronizasyonuna dahil OLMAMALI (bkz. Bölüm 2 —
zaten bu yüzden `D:\`'ye taşınmıştı, ama TAM YEDEK dosyaları eklendikten sonra
bu kural artık daha da kritik).

**Referans:** Supabase Pro planı zaten günlük otomatik yedek alıyor (Dashboard
ana sayfasında "Last backup: X hours ago" ile görülebilir) — TAM YEDEK bunun
YERİNE değil, EK bir güvence olarak düşünülmeli. Kritik bir değişiklik öncesi
(büyük şema değişikliği, toplu veri silme gibi) TAM YEDEK önerilir; günlük
rutin kod değişiklikleri için standart `yedek_al.ps1` yeterlidir.

---

## 4. DEPLOY & BUILD

### Web Deploy
```powershell
cd D:\onemli_yedek\almakistiyor
vercel          # preview (test)
vercel --prod   # production (almakistiyor.com)
```
> `git push` kullanma — her zaman `vercel` CLI ile deploy et.

### APK Build
```powershell
# 1) Yedek al
& D:\yedek_al.ps1

# 2) main.dart'ı kopyala (Downloads'tan)
Copy-Item (Get-ChildItem "$env:USERPROFILE\Downloads\main*.dart" | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName "D:\almakistiyor2\lib\main.dart" -Force

# 3) Build
cd D:\almakistiyor2
flutter build apk --release

# 4) APK'yı yedek klasörüne kopyala
Copy-Item "D:\almakistiyor2\build\app\outputs\flutter-apk\app-release.apk" "D:\onemli_yedek\apk\almakistiyor.apk" -Force
```

### APK Test (Cihazda Çalıştır)
```powershell
cd D:\almakistiyor2
flutter run -d R5CX13AGY0V   # Samsung Galaxy S23 Ultra
```

### Köşeli Parantezli Dosya Kopyalama (PowerShell)
```powershell
# [id].js gibi dosyalar için -LiteralPath kullan
Copy-Item -Path "$env:USERPROFILE\Downloads\ilan_id.js" -Destination "D:\onemli_yedek\almakistiyor\src\pages\ilan\[id].js" -Force
```

---

## 5. TEKNİK KURALLAR

### Genel
- **Localhost test YOK** — web için her zaman Vercel preview
- **CSS değişikliği yapma** — açıkça istenmedikçe
- **Yedek al → değiştir → deploy** sırası

### Web (Next.js)
- Dosya düzenlemesi: Python ile CRLF korunarak (`newline=''`)
- JSX doğrulama: `esbuild` ile (`node -e "esbuild.transformSync(..., {loader:'jsx'})"`)
- BOM yok, CRLF satır sonu
- Türkçe karakter string içinde serbesttir

### APK (Flutter/Dart)
- Paketler: SADECE `http: ^1.2.0`, `intl: ^0.19.0`, `url_launcher`, `dart:io`, `flutter/services`
- `supabase_flutter` paketi **YOK** — tüm istekler direkt REST API
- **Türkçe karakter identifier'da YASAK** — `_imlec` değil `_imleç`
- **UTF-8 BOM** (`\xef\xbb\xbf`) dosya başında korunmalı
- **NDK versiyonu:** `27.0.12077973` (build.gradle.kts'de)
- Tek tırnak içinde kesme işareti YASAK: `'İstanbul'da'` → çift tırnak `"İstanbul'da"` kullan
- Her teslimde Python ile parantez dengesi kontrol et
- PowerShell: komutları **ayrı satırda** yaz, `;` ile birleştirme

### APK Key Güvenliği (2026-06-29 güncellendi)
- `main.dart` satır 11: `const String supabaseKey = 'sb_publishable_...'` — yeni format ✅
- Eski `eyJhbG...` JWT key Supabase'de **devre dışı bırakıldı** ✅
- `SUPABASE_SERVICE_ROLE_KEY` sadece `src/pages/api/` route'larında — frontend'e **asla girmiyor** ✅

---

## 6. VERİTABANI (Supabase)

```
URL: https://weytlawfdgzxuypycuzz.supabase.co
Admin: caner.demiral@gmail.com
Plan: PRO (2026-06-29'dan itibaren) — günlük otomatik yedek aktif
```

### Önemli Tablolar
| Tablo | Açıklama |
|---|---|
| `ilanlar` | Tüm ilanlar (`onay_durumu`, `durum`, `goruntuleme`, `bekleyen_degisiklik`) |
| `kullanicilar` | Profiller (`paket`, `sehir`, `engelli`, `silindi`) |
| `paketler` | `gunluk_mesaj`, `gunluk_telefon`, `telefon_goster`, `gunluk_ilan` |
| `kategoriler` | 7391 kayıt, `parent_id` ile ağaç yapısı |
| `konusmalar` | Mesajlaşma konuşmaları |
| `konusma_mesajlari` | Mesajlar (`okundu` flag) |
| `adminler` | Admin listesi |
| `destek_talepleri` | Yardım talepleri |
| `sikayetler` | İlan şikayetleri |

### DB Index'leri (2026-06-29 eklendi)
```sql
-- ilanlar
idx_ilanlar_onay_durum (onay_durumu, durum)
idx_ilanlar_kullanici (kullanici_id)
idx_ilanlar_created (created_at DESC)
idx_ilanlar_sehir (sehir)
idx_ilanlar_kategori (kategori)
-- konusmalar
idx_konusmalar_alici (alici_email)
idx_konusmalar_satici (satici_email)
idx_konusmalar_ilan (ilan_id)
idx_konusmalar_okunmamis_alici (okunmamis_alici)
```

### Kritik RPC Fonksiyonu
```sql
-- Görüntüleme sayacı (SECURITY DEFINER — RLS'yi bypass eder)
CREATE OR REPLACE FUNCTION goruntuleme_arttir(ilan_id UUID)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE ilanlar SET goruntuleme = COALESCE(goruntuleme, 0) + 1 WHERE id = ilan_id;
END;
$$;
```

---

## 7. MİMARİ — APK

### Oturum Sistemi
- `Oturum` singleton + ChangeNotifier
- `accessToken`, `kullanici` (Map), `isAdmin` (bool)
- Kalıcı oturum: `Directory.systemTemp/almakistiyor_session.json`
- Admin kontrolü: `adminler` tablosundan (fallback: email)
- SuperAdmin: `caner.demiral@gmail.com` → AppBar'da **SUPER** rozeti

### Ana Sayfalar (APK)
| Sayfa | Sınıf |
|---|---|
| Ana Sayfa | `_AnaSayfaState` + `_HeroAlani` |
| İlan Ver | `IlanVerSayfasi` (6 adım) |
| İlan Detay | `IlanDetaySayfasi` |
| İlanlarım | `IlanlarimSayfasi` |
| Mesajlarım | `MesajlarimSayfasi` |
| Admin Panel | `AdminPanelSayfasi` (6 sekme) |
| Pro Üyelik | `ProUyelikSayfasi` |
| Yardım | `YardimSayfasi` |
| Hesap Ayarları | `HesapAyarlariSayfasi` |
| Şifre Sıfırlama | `SifreSifirlamaSayfasi` |

### Admin Panel Sekmeleri (APK)
1. **Dashboard** — 6 istatistik kartı (aktif ilan, bekleyen, toplam, kullanıcı, bugün ilan, bugün üye)
2. **Onaylar** — Yeni ilanlar + düzenleme onayları (`bekleyen_degisiklik`)
3. **İlanlar** — Arama + durdur/yayınla/sil
4. **Kullanıcılar** — Paket değiştir, engelle, admin yap, detay modal
5. **Paketler** — Fiyat ve hak düzenleme
6. **Destek** — Yanıtla, durum değiştir

---

## 8. MİMARİ — WEB

### Önemli Bileşenler
| Dosya | Görev |
|---|---|
| `index.js` | Ana sayfa, hero, filtreler, ilan listesi, sıralama |
| `Navbar.js` | Logo + arama (masaüstü) + İlan Ver butonu + profil |
| `IlanForm.js` | İlan ver formu (6 adım) + düzenleme modu (`duzenlenecekIlan` prop) |
| `[id].js` | İlan detay + görüntüleme sayacı |
| `admin.js` | Admin paneli (7 sekme) |
| `kayit.js` | Kayıt formu (shake validasyon) |

### Hero Yapısı (Web Masaüstü)
```
NE ALMAK İSTİYORSUN?  (turuncu, 28px, bold)
[daktilo yazısı]| almakistiyor.com  (tek satır)
[Ne istediğini yaz] → [İlanın yayına girer] → [Satıcılar seni bulur] → [En iyisini seç]
                    (ok şekli, yatay tek satır)
```

### Hero Yapısı (Web Mobil ≤768px)
```
NE ALMAK İSTİYORSUN?  (turuncu, küçük caps)
[daktilo yazısı]|     (sarı, ayrı satır)
almakistiyor.com      (beyaz + turuncu .com)
[Ne istediğini yaz] [İlanın yayına girer]   ← ok şekli, tek satır
[Satıcılar seni bulur] [En iyisini seç]
[+ Ücretsiz Alım İlanı Ver]  (büyük sarı buton)
[İlan ara: kategori, şehir...]
```

### Validasyon (Shake Animasyonu)
- `kayit.js` ve `IlanForm.js`'te zorunlu alanlar boş bırakılırsa ilk hatalı alana kaydırıp **titretiyor**
- CSS: `@keyframes akSallan` + `.ak-sallan` class
- Web: `scrollIntoView` + class ekle/kaldır
- APK: `_TitresenAlan` widget + `HapticFeedback.mediumImpact()`

---

## 9. SIFIRDAN BAŞLAMA (Yeni Oturum İçin Kontrol Listesi)

```
□ Son yedeği kontrol et: D:\onemli_yedek\
□ APK için main.dart'ı oku (7300 satır, tek dosya)
□ Web için değiştirilecek dosyayı lokale çek
□ Python ile CRLF koruyarak düzenle
□ esbuild ile JSX doğrula (web) / parantez kontrolü (APK)
□ Web: vercel (preview) → test → vercel --prod
□ APK: yedek al → main.dart kopyala → flutter build apk → apk'yı yedekle
```

---

## 10. BİLİNEN KISITLAMALAR

| Kısıtlama | Açıklama |
|---|---|
| APK tek dosya | `main.dart` ~7300 satır — token maliyeti yüksek |
| Localhost yok | Web her zaman Vercel preview'da test edilmeli |
| PowerShell `&&` yasak | Komutları ayrı satırda yaz |
| Türkçe identifier | Dart'ta identifier'da Türkçe karakter derleme hatası verir |
| Tek tırnak içi kesme | `'İstanbul'da'` → `"İstanbul'da"` kullan |
| RLS + görüntüleme | `goruntuleme_arttir` RPC `SECURITY DEFINER` olmalı, yoksa RLS engeller |
| Köşeli parantez | PowerShell'de `[id].js` için `-LiteralPath` kullan |

---

## 11. YAYIN ÖNCESİ KONTROL LİSTESİ

> **Sıralama Caner'in önceliğine göre:** önce GÜVENLİK, sonra KESİNTİSİZ ÇALIŞMA.
> Banka/ödeme sistemi, yasal kısım, marka tescili ve reklam **EN SONA** bırakıldı.
> Son güncelleme: 2026-06-29

---

### ÖNCELİK 1 — GÜVENLİK (en kritik)

#### 1A. API Key / Secret Yönetimi ✅ TAMAMLANDI (2026-06-29)
- [x] APK'da eski `eyJhbG...` JWT key → yeni `sb_publishable_...` ile değiştirildi
- [x] Eski JWT legacy key'ler Supabase'de **devre dışı bırakıldı**
- [x] `SUPABASE_SERVICE_ROLE_KEY` sadece `api/` route'larında — frontend'e asla girmiyor
- [x] Vercel Environment Variables'da tüm key'ler tanımlı
- [ ] Periyodik key rotation hatırlatıcısı (6 ayda bir kontrol et)

#### 1B. RLS (Row Level Security) ✅ TAMAMLANDI (2026-06-29)
- [x] Tüm tablolarda RLS açık
- [x] `mesajlar` tablosu düzeltildi — artık sadece gönderen/alıcı/admin okuyup değiştirebilir
- [x] `ilanlar` tablosu zaten doğruydu — sahip + admin kontrolü var
- [x] `kullanicilar` tablosu zaten doğruydu — sahip + admin kontrolü var

#### 1C. Kod & Girdi Güvenliği ✅ TAMAMLANDI (2026-06-29)
- [x] HTTP güvenlik başlıkları eklendi (`next.config.js`) — securityheaders.com **A notu**
- [x] HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy aktif
- [x] **Giriş sayfası captcha açığı düzeltildi (2026-07-01)** — yanlış cevapta doğru cevap ekranda gösteriliyordu, artık gösterilmiyor ve soru otomatik yenileniyor
- [ ] Content-Security-Policy (CSP) — sonraya bırakıldı (yanlış yapılırsa site bozulur)

#### 1D. Auth & Hesap ✅ TAMAMLANDI (2026-06-29)
- [x] Supabase Auth rate limit aktif (30 istek/5dk per IP)
- [x] IP Address Forwarding açıldı — gerçek kullanıcı IP'sine göre çalışıyor
- [ ] APK'da token saklama: `systemTemp` yerine güvenli depolama değerlendir (sonraya)

---

### ÖNCELİK 2 — KESİNTİSİZ ÇALIŞMA

#### 2A. Hosting Pro üyelikleri ✅ TAMAMLANDI (2026-06-29)
- [x] **Supabase Pro** aktif — duraklama yok, günlük otomatik yedek çalışıyor
- [x] **Vercel Pro** aktif — ticari kullanım izinli, $50 spend cap tanımlandı
- [ ] **Cloudflare** Vercel önünde cache + DDoS koruması (sonraya)

#### 2B. Yedek ✅ TAMAMLANDI (2026-06-29)
- [x] Supabase günlük otomatik yedek aktif (her gece 03:13)
- [x] `& D:\yedek_al.ps1` manuel yedek sistemi mevcut
- [x] Vercel $50 spend cap tanımlandı

#### 2C. İzleme & uyarı — KISMİ (2026-06-29)
- [x] **UptimeRobot** aktif — site düşünce `iqyonetici@gmail.com`'a mail
- [x] **DB index'leri** eklendi (ilanlar + konusmalar tabloları)
- [x] **Mail deliverability sorunu çözüldü (2026-07-01)** — Outlook kullanıcısı hiç mail almadığını bildirdi; Resend log'ları maillerin "Delivered" olduğunu gösterdi ama mail-tester.com testinde DMARC eksik çıktı. Cloudflare'de `almakistiyor.net` için `_dmarc` TXT kaydı eklendi (`v=DMARC1; p=none; rua=mailto:iqyonetici@gmail.com`). Doğrulama sonrası mail-tester skoru 9.4/10, kimlik doğrulaması artık geçiyor.
- [ ] Sentry (web hata izleme) — sonraya
- [ ] Firebase Crashlytics (APK hata izleme) — sonraya

---

### ÖNCELİK 3 — SPAM, BİLDİRİM, PERFORMANS, MODERASYON

#### 3A. Spam / kötüye kullanım koruması — VAZGEÇİLDİ (2026-07-01)
> ❌ **CAPTCHA İSTENMİYOR** — Caner'in açık kararı (2026-06-30): kayıt
> deneyimini zorlaştırmasın diye CAPTCHA hiç eklenmeyecek. Bir daha önerilmeyecek.
> ❌ **RATE LIMIT DE VAZGEÇİLDİ** — Caner'in kararı (2026-07-01): ilan/mesaj
> rate limit'i de kayıt/kullanım akışına sürtünme kattığı için istenmiyor.
> Bir daha önerilmeyecek.
- [x] ~~Rate limit: ilan oluşturma, mesaj gönderme, telefon gösterme~~ — vazgeçildi
- [x] ~~Resim yükleme: EXIF (GPS) temizleme~~ — sitede resim yükleme özelliği yok, madde geçersiz

#### 3B. Bildirimler ✅ TAMAMLANDI (2026-06-29)
- [x] **Resend mail sistemi aktif** — API key Vercel'e eklendi, test maili gönderildi
- [x] 6 mail şablonu hazır: ilan oluşturma, onay, red, yeni mesaj, hoşgeldin, süre doldu
- [ ] **APK push (FCM)** — sonraya bırakıldı
- [x] mail-tester.com ile spam testi — yapıldı (2026-07-01), skor 9.4/10, DMARC eklendi sonrası kimlik doğrulaması geçiyor

#### 3C. Performans — BEKLEMEDE
- [ ] Görsel optimizasyonu: `next/image`, WebP, lazy-load
- [ ] Core Web Vitals mobilde kontrol
- [ ] Cloudflare cache

#### 3D. İçerik moderasyonu — KISMİ (2026-06-30)
- [x] İlan detay sayfasına dolandırıcılık güvenlik uyarısı eklendi (web, responsive — masaüstü+mobil otomatik)
- [ ] Yasaklı içerik filtresi
- [ ] Şikayet işleme süreci

---

### ÖNCELİK 4 — APK & UX CİLASI — KISMİ

- [x] **APK güncelleme mekanizması TAMAMLANDI (2026-06-30)** — bkz. Bölüm 12
- [ ] Deep link (paylaşılan ilan linki uygulamada açılsın)
- [ ] Onboarding (ters pazar yeri kavramı net mi?)
- [x] ~~Arama kalitesi (Türkçe karakter toleransı)~~ — VAZGEÇİLDİ (2026-07-01): sitede zaten free-text arama kutusu yok (ne web'de ne APK'da), bu bilinçli bir ürün kararı — trust bar'da "Aramakla vakit kaybetmeyin" yazıyor, ters pazar yerinde alıcı aramaz, talep girer. Arama kutusu eklemek ürün felsefesine ters, bir daha önerilmeyecek.
- [ ] Boş durumlar (boş kategori / sonuç yok ekranları)

---

### EN SON — GELİR & BÜYÜME AŞAMASI (Caner'in isteğiyle sona bırakıldı)

> ⚠️ Bu blok yukarıdaki 4 öncelik tamamlanmadan başlatılmayacak.

#### Banka & ödeme sistemi
- [ ] Sanal POS / ödeme sağlayıcı (iyzico / PayTR) entegrasyonu
- [ ] Webhook ile ödeme başarı/başarısızlık + abonelik yenileme
- [ ] Pro üyelik için e-arşiv fatura akışı

#### Yasal
- [ ] ETBİS: Pro üyelik satışı gri bölge → Ticaret Bakanlığı'na doğrulat
- [ ] KVKK: aydınlatma metni + açık rıza onayı + çerez izni + veri envanteri
- [ ] Mesafeli satış sözleşmesi (Pro üyelik için)

#### Marka tescili (TÜRKPATENT) — reklamdan ÖNCE
- [ ] Ücretsiz marka sorgulaması ("almakistiyor" alınmış mı)
- [ ] 35. sınıf başvurusu — tek sınıf ~9.830 TL, 2 sınıf ~12.600 TL
- [ ] Reklamdan önce yap

#### Reklam (en son)
- [ ] GA4 + Search Console + Google Ads dönüşüm takibi
- [ ] Faz 1: satıcı tarafını seed et
- [ ] Faz 2: dar hedef (tek şehir + 1-2 kategori) → ölç → büyüt

---

## 12. APK GÜNCELLEME MEKANİZMASI (2026-06-30 eklendi)

Sideload APK otomatik güncellenmez. Bu yüzden Supabase tabanlı basit bir
versiyon kontrol sistemi kuruldu — uygulama her açıldığında kontrol eder.

### Supabase Tablosu
```sql
CREATE TABLE uygulama_versiyon (
  id INTEGER PRIMARY KEY DEFAULT 1,
  guncel_versiyon TEXT NOT NULL,
  zorunlu_guncelleme BOOLEAN DEFAULT false,
  indirme_linki TEXT NOT NULL,
  mesaj TEXT,
  CONSTRAINT tek_satir CHECK (id = 1)
);
-- RLS: herkes okuyabilir, sadece admin panelden (Supabase Dashboard) değiştirilir
```

### APK Tarafı (`main.dart`)
- `_AnaSayfaState.initState()` içinde `_versiyonKontrolEt()` çağrılıyor
- `_mevcutVersiyon = '1.0.0'` sabiti uygulamanın kendi versiyonu — **her yeni
  build öncesi elle artırılmalı** (örn. '1.0.1')
- Supabase'deki `guncel_versiyon` ile `_mevcutVersiyon` farklıysa kullanıcıya
  "Güncelleme Mevcut" diyaloğu çıkar, `indirme_linki`'ne yönlendirir
- `zorunlu_guncelleme = true` ise kullanıcı diyaloğu kapatamaz (kritik hata
  durumunda kullanılır)

### APK Dosyasının Barındırılması
- Build edilen `app-release.apk`, web projesinin `public/apk/almakistiyor.apk`
  konumuna kopyalanıyor → `https://almakistiyor.com/apk/almakistiyor.apk`
  üzerinden herkese açık indirilebiliyor

### Yeni Sürüm Yayınlama Adımları
```
1. main.dart'ta _mevcutVersiyon değerini artır (örn. '1.0.0' → '1.0.1')
2. flutter build apk --release
3. Yeni APK'yı şuraya kopyala:
   D:\onemli_yedek\almakistiyor\public\apk\almakistiyor.apk
4. Web'i deploy et: vercel --prod (yeni APK dosyası siteye yüklensin diye)
5. Supabase SQL Editor'da:
   UPDATE uygulama_versiyon SET guncel_versiyon = '1.0.1',
     mesaj = 'Açıklama buraya' WHERE id = 1;
6. Eski APK'yı D:\onemli_yedek\apk\almakistiyor.apk olarak da yedekle
```

### Bilinen Kısıtlama
- **BOM (UTF-8 byte order mark) main.dart'a asla eklenmemeli** — Dart derleyicisi
  `U+FEFF` karakterini dosya başında hata olarak görüyor ("non-ASCII space
  character" hatası). Python ile dosya kaydederken `open(..., 'wb')` ve
  manuel BOM ekleme YAPILMAMALI, sadece UTF-8 encode yeterli.

---

## 13. IYZICO ÖDEME ENTEGRASYONU (2026-07-17 TAMAMLANDI)

### Eksik Belge Süreci
- iyzico'dan "eksik belge" maili geldi: Vergi Levhası (maskesiz) + iyzico ile
  Öde/Visa/MasterCard logoları isteniyordu.
- `public/odeme-logolari/logo_band_white.svg` eklendi (iyzico'nun resmi footer
  logo paketinden — bu tek bant zaten iyzico+Mastercard+Visa+Amex+Troy
  ikonlarının hepsini içeriyor, ayrı logo aramaya gerek kalmadı).
- `Footer.js`'in en alt satırına (`.bottom` bölümü) bu logo eklendi.
- Vergi levhası iyzico Kontrol Paneli'nden ayrıca maskesiz yüklendi.
- Panelde "Başvurumu Güncelledim" yapıldı → **başvuru ONAYLANDI**.

### Ödeme Akışı Mimarisi
- `src/lib/iyzico.js` — iyzipay npm paketi client kurulumu (`IYZICO_API_KEY`,
  `IYZICO_SECRET_KEY`, `IYZICO_BASE_URL` env değişkenlerini kullanır).
- `src/pages/api/pro/checkout.js` — Checkout Form Initialize başlatır.
  **Fiyat HER ZAMAN sunucuda `paketler` tablosundan okunur**, istemciden gelen
  fiyata asla güvenilmez (güvenlik).
- `src/pages/api/pro/callback.js` — Ödeme sonucunu iyzico'dan sunucu-sunucu
  (secretKey ile) `checkoutForm.retrieve` çağrısıyla doğrular.
- **ÖNEMLİ MİMARİ NOT:** iyzico'nun `checkoutForm.retrieve` cevabı
  `conversationId`'yi dönmüyor (sandbox'ta da canlıda da gözlemlendi) — bu
  yüzden kullanıcı/paket eşleştirmesi conversationId yerine ayrı bir
  **`odeme_istekleri`** tablosu (token bazlı) üzerinden yapılıyor:
  ```sql
  create table if not exists odeme_istekleri (
    id uuid primary key default gen_random_uuid(),
    token text unique not null,
    kullanici_id uuid not null,
    paket_kod text not null,
    periyot text not null,
    durum text not null default 'beklemede',
    olusturulma_tarihi timestamptz not null default now()
  );
  ```
  `checkout.js` bu tabloya `{token, kullanici_id, paket_kod, periyot}` kaydeder,
  `callback.js` iyzico'dan gelen `token` ile bu tabloyu sorgulayıp kullanıcı/
  paket bilgisini bulur, sonra `durum='basarili'` yapar.
- Ödeme başarılı olunca `kullanicilar` tablosunda `paket`, `paket_bitis`
  (+30 gün aylık / +365 gün yıllık), `gunluk_ilan_hakki`, `gunluk_mesaj_hakki`
  güncellenir.
- `pro.js`'teki "Pro'ya Yükselt" butonu artık `handleOdeme()` fonksiyonuyla
  `/api/pro/checkout`'u çağırıp dönen `paymentPageUrl`'e yönlendiriyor (eski
  `alert('Ödeme sistemi yakında!')` kaldırıldı).

### Test Süreci
- Önce **sandbox** ortamında (`sandbox-merchant.iyzipay.com` hesabı,
  `IYZICO_BASE_URL=https://sandbox-api.iyzipay.com`) uçtan uca test edildi:
  başarılı ödeme (test kartı `5528790000000008`, `12/30`, `123`) ve başarısız
  senaryo ikisi de doğrulandı.
- Sonra **canlı** anahtarlara geçildi (`merchant.iyzipay.com` panelinden gerçek
  API/Güvenlik Anahtarı, `IYZICO_BASE_URL=https://api.iyzipay.com`).
- Canlıda gerçek kartla test edildi, başarılı oldu, iyzico panelinden iade edildi.
- Vercel'de tüm 4 env değişkeni (`IYZICO_API_KEY`, `IYZICO_SECRET_KEY`,
  `IYZICO_BASE_URL`, `NEXT_PUBLIC_SITE_URL`) production/preview/development
  ortamlarının **hepsine ayrı ayrı** eklenmesi gerekti (`vercel env add <isim>
  <ortam>` — üç ortamı tek komutta kabul etmiyor).

### Bilinen Risk / Sonraki Adım
- Ödeme Google Play Billing değil, WebView + iyzico akışı üzerinden — APK'nın
  Google Play incelemesinde bu konuda geri bildirim gelebilir (bkz. Bölüm 15).

---

## 14. YEDEK SİSTEMİ v2 — VERİTABANI + STORAGE + ENV DAHİL (2026-07-17)

Eski yedek script'i sadece kodu (uygulama+website) yedekliyordu, `database\`
klasörü hep boş kalıyordu. Artık `D:\yedek_al.ps1` şunları da otomatik yapıyor:

```powershell
$tarih = Get-Date -Format "yyyy-MM-dd_HH-mm"
$hedef = "D:\onemli_yedek\$tarih"
New-Item -ItemType Directory -Path "$hedef\uygulama","$hedef\website","$hedef\database" -Force
Copy-Item "D:\almakistiyor2\lib" "$hedef\uygulama\lib" -Recurse -Force
Copy-Item "D:\almakistiyor2\android" "$hedef\uygulama\android" -Recurse -Force
Copy-Item "D:\almakistiyor2\assets" "$hedef\uygulama\assets" -Recurse -Force
Copy-Item "D:\almakistiyor2\pubspec.yaml","D:\almakistiyor2\pubspec.lock" "$hedef\uygulama\" -Force
$kaynak = "D:\onemli_yedek\almakistiyor"
foreach ($k in @("src","public","content","scratch",".vscode",".vercel")) {
    if (Test-Path "$kaynak\$k") { Copy-Item "$kaynak\$k" "$hedef\website\$k" -Recurse -Force }
}
Get-ChildItem $kaynak -File | Copy-Item -Destination "$hedef\website\" -Force
Write-Host "Kod yedeklendi: $hedef\uygulama, $hedef\website"

Write-Host "Veritabani yedekleniyor..."
Push-Location $kaynak
node db_yedek.js "$hedef\database"
Pop-Location

Write-Host "Vercel env listesi kaydediliyor..."
Push-Location $kaynak
vercel env ls > "$hedef\vercel_env_listesi.txt" 2>&1
Pop-Location

Write-Host "Tum yedek tamamlandi: $hedef"
```

### `db_yedek.js` (`D:\onemli_yedek\almakistiyor\db_yedek.js`)
Supabase JS client + `SUPABASE_SERVICE_ROLE_KEY` kullanır (DB şifresi/pooler
bağlantısı **denendi ama auth sorunu çıktı**, servis anahtarı yaklaşımı daha
güvenilir oldu — DB şifresine gerek yok). Üç aşamalı çalışır:
1. **Veri**: 14 tablonun tamamını (`kategoriler` 7391 satır dahil) sayfalama
   ile (1000'er 1000'er) çekip `database\veri\<tablo>.json` olarak yazar.
2. **Şema**: Supabase'de önceden oluşturulmuş `yedek_sema_bilgisi()` SQL
   fonksiyonunu çağırıp kolon yapılarını `database\sema.json`'a yazar:
   ```sql
   create or replace function yedek_sema_bilgisi()
   returns jsonb language sql security definer as $$
     select jsonb_agg(jsonb_build_object(
       'tablo', t.table_name,
       'kolonlar', (select jsonb_agg(jsonb_build_object(
         'kolon', c.column_name, 'tip', c.data_type,
         'zorunlu', c.is_nullable = 'NO', 'varsayilan', c.column_default
       ) order by c.ordinal_position)
       from information_schema.columns c
       where c.table_schema='public' and c.table_name=t.table_name)
     )) from information_schema.tables t
     where t.table_schema='public' and t.table_type='BASE TABLE';
   $$;
   ```
3. **Storage**: `supabase.storage.listBuckets()` ile bucket'ları bulup tüm
   dosyaları indirir (şu an hiç bucket yok, platform dosya/fotoğraf
   tutmuyor — bu normal, eksik değil).

### Kapsam Değerlendirmesi
"Site+DB tamamen silinse yeterli mi?" sorusuna cevap: **evet**, artık:
- Kod (`.env.local` dahil) → website\
- Veri (tüm satırlar) → database\veri\
- Şema (tablo yapıları) → database\sema.json
- Storage (dosya yoksa zaten kayıp riski yok)
- Vercel env değişken **isimleri** → vercel_env_listesi.txt (gerçek gizli
  değerler `.env.local`'den zaten kod yedeğinde var)

Kapsam DIŞINDA kalanlar: Supabase Auth kullanıcıları (proje kendi
`kullanicilar` tablosunu kullanıyor, ayrı Auth sistemi yok — bu yüzden risk
değil), Vercel proje ayarları (domain bağlantısı vb., elle yeniden
kurulmalı).

---

## 15. MOBİL WEB DÜZELTMELERİ (2026-07-17)

### 15A. Yüzen "KATEGORİLER" sekmesi
`src/pages/index.js` + `index.module.css`, `.kenarSerit` class'ı. Sorun: sabit
`top: 50%`, sürüklenemiyor, footer linklerinin üzerine biniyordu (görsel
çakışma, ayrı bir bug — footer'ın kendi yapısıyla ilgisi yok, sadece z-index/
pozisyon çakışması).
- Küçültüldü: `width: 42px → 36px`, ikon/yazı/ok font-size'ları da küçültüldü.
- Sürüklenebilir yapıldı: `useState` (`seritTop`) + `useRef`
  (`seritSurukleRef`) ile pointer event'leri (`onPointerDown`,
  `onPointerMove`) eklendi. Tek dokunuşla panel açılır, sürükleyince
  `seritSurukleRef.current.suruklendi` bayrağı `onClick`'i iptal eder.

### 15B. Footer'ın son satırı mobil alt menünün arkasında kalıyordu
`Navbar.module.css`'teki `.bottomNav` (sabit, `height: 64px`, `z-index: 200`)
footer'ın en alt satırını (iyzico logosu + "Alıcıyı koru" yazısı) kapatıyordu.
`Footer.module.css`'e mobilde ekstra alt boşluk eklendi:
```css
@media (max-width: 768px) {
  .footer {
    padding-bottom: calc(64px + 24px + env(safe-area-inset-bottom, 0px));
  }
}
```

---

## 16. ZORUNLU ALAN RENK DOĞRULAMASI — KIRMIZI/YEŞİL (2026-07-17)

Kayıt formu (`kayit.js`) ve ilan verme formu (`IlanForm.js`) daha önce boş
zorunlu alanları **sarı** (`#F5A623`) gösteriyordu. Artık:
- **Boş/geçersiz** → kırmızı (`border: #F87171`, `background: #FECACA`)
- **Dolu/geçerli** → yeşil (`border: #86efac`, `background: #f0fdf4`, önceki
  gibi, değişmedi)

### `IlanForm.js`
Tüm `#FFFBEB`/`#FCD34D`/`#FEF3C7` (sarı arka plan/çerçeve çiftleri, ~38 yerde)
global olarak kırmızıya çevrildi. Ayrıca "Açıklama" (`<textarea>`) kutusu da
aynı mantığa alındı — `yeterli` (10+ karakter) değişkenine göre kırmızı/yeşil.

### `kayit.js`
`SARI` sabitinin yanına `KIRMIZI = '#F87171'` eklendi. `zorunluStil()`
fonksiyonu, telefon input'u, captcha kutusu/input'u güncellendi. **Zorunlu
alan yıldızları (`*`) bilerek SARI bırakıldı** — kullanıcı isteği sadece
alan/kutu renkleriyle ilgiliydi, asteriks rengine dokunulmadı.

---

## 17. GOOGLE PLAY YAYIN SÜRECİ (2026-07-17 — DEVAM EDİYOR)

### Hesap
- Play Console'da **"Kendiniz" (Individual/bireysel)** hesap türü seçildi —
  "Bir kuruluş" türü DUNS numarası istiyor (Dun & Bradstreet, günler/haftalar
  sürebilir), bireysel çok daha hızlı ve DUNS gerektirmiyor.
- Geliştirici adı: **Almakistiyor**. İletişim e-postası: `iqyonetici@gmail.com`.
- 25$ ödeme profili bağlandı, kimlik belgesi (T.C. kimlik) yüklendi.
- **Durum: Google'ın kimlik onayı bekleniyor** (birkaç gün sürebilir). Telefon
  doğrulama adımı kimlik onayından SONRA açılıyor (önce kilitli görünür,
  normal).

### Kritik APK Hazırlıkları (TAMAMLANDI)
1. **`applicationId` değiştirildi** — eski `com.example.almakistiyor2`
   (Google Play kabul etmez) → yeni **`com.almakistiyor.app`**. Bu ID Play
   Store'a ilk yüklemeden sonra **bir daha asla değiştirilemez**.
   - `android/app/build.gradle.kts`: `namespace` + `applicationId` güncellendi.
   - `MainActivity.kt` yeni klasöre taşındı:
     `android/app/src/main/kotlin/com/almakistiyor/app/MainActivity.kt`
     (eski `com/example/almakistiyor2/` klasörü silindi).
2. **Release keystore oluşturuldu** (daha önce release build **debug**
   anahtarıyla imzalanıyordu — Play Store bunu kabul etmez):
   ```powershell
   keytool -genkey -v -keystore almakistiyor-release.jks -storetype JKS ^
     -keyalg RSA -keysize 2048 -validity 10000 -alias almakistiyor
   ```
   - Dosya: `D:\almakistiyor2\android\app\almakistiyor-release.jks`
   - **Yedek: `D:\onemli_yedek\almakistiyor-release.jks`** — ⚠️ BU DOSYA HAYATİ
     ÖNEMDE. Kaybedilirse uygulama bir daha güncellenemez, Play Store'da yeni
     bir uygulama gibi sıfırdan başlamak gerekir.
   - `D:\almakistiyor2\android\key.properties` oluşturuldu
     (`storePassword`, `keyPassword`, `keyAlias`, `storeFile`), `.gitignore`'a
     eklendi.
3. **`build.gradle.kts`** güncellendi — `key.properties`'i okuyup
   `signingConfigs.release` tanımlıyor:
   ```kotlin
   signingConfigs {
       create("release") {
           keyAlias = keystoreProperties["keyAlias"] as String?
           keyPassword = keystoreProperties["keyPassword"] as String?
           storeFile = keystoreProperties["storeFile"]?.let { file(it) }
           storePassword = keystoreProperties["storePassword"] as String?
           storeType = "JKS"
           enableV1Signing = true
           enableV2Signing = true
           enableV3Signing = true
           enableV4Signing = false
       }
   }
   buildTypes { release { signingConfig = signingConfigs.getByName("release") } }
   ```

### Karşılaşılan Hatalar ve Çözümleri (ÖNEMLİ — tekrar karşılaşılırsa buraya bak)
1. **`signReleaseBundle` NullPointerException** (bundletool) — keystore ilk
   önce varsayılan olarak **PKCS12** formatında oluşturulmuştu (yeni
   `keytool` sürümleri varsayılan olarak PKCS12 üretiyor). Bu format, AGP'nin
   bundle imzalama task'ında bilinen bir NPE hatasına yol açıyor. **Çözüm:**
   keystore'u `-storetype JKS` ile yeniden oluşturmak.
2. **Aynı NPE, JKS'e geçtikten sonra da devam etti** → `flutter build apk
   --release` (AAB değil, düz APK) denenince daha açıklayıcı bir hata çıktı:
   `SigningConfig "release" is missing required property "storePassword"`.
   **Kök neden:** `key.properties` dosyası **UTF-8 BOM** ile kaydedilmişti,
   Java'nın `Properties` okuyucusu ilk satırı (`storePassword`) bozuk
   okuyordu. **Çözüm:**
   ```powershell
   $icerik = Get-Content "...\key.properties" -Raw
   [System.IO.File]::WriteAllText("...\key.properties", $icerik, (New-Object System.Text.UTF8Encoding $false))
   ```
   (BOM'suz UTF-8 olarak yeniden yazmak). **Bu dosyaya ileride her dokunulduğunda
   BOM'suz kaydedildiğinden emin olunmalı** — `main.dart` için zaten bilinen
   aynı kısıtlama (bkz. Bölüm 12) burada da geçerli.
3. `enableV4Signing = false` de ayrıca denenen bir workaround'du (bilinen bir
   AGP/bundletool sorunu için), kalıcı olarak bırakıldı.

### Sonuç
`flutter build appbundle --release` **BAŞARILI**:
`D:\almakistiyor2\build\app\outputs\bundle\release\app-release.aab` (40.5MB)
— Play Console'a yüklenecek dosya bu (APK değil, AAB formatı Play Store'un
standart formatı).

### Sonraki Adımlar (kimlik onayı gelince)
1. Google'dan onay e-postasını bekle → telefon doğrulamayı SMS ile tamamla.
2. Play Console'da yeni uygulama oluştur: ad "Almakistiyor", varsayılan dil
   Türkçe, Uygulama, Ücretsiz.
3. Mağaza listesi: açıklama, ekran görüntüleri (en az 2, telefon için), ikon,
   feature graphic, gizlilik politikası linki (`almakistiyor.com/gizlilik`
   zaten var), içerik derecelendirme anketi.
4. Para kazanma sorusunda **"Evet" → "Abonelikler"** seçildi (Pro üyelik
   gerçek bir abonelik olduğu için doğru/dürüst cevap).
5. `app-release.aab`'ı önce **Internal testing**'e yükle, kendi cihazında
   dene, sorun yoksa production'a geç.
6. **RİSK NOTU:** Pro üyelik ödemesi Google Play Billing değil, kendi WebView
   + iyzico akışı üzerinden çalışıyor. Google'ın Haziran 2026'da açıkladığı
   harici ödeme izni sadece ABD/İngiltere/AB için geçerli, Türkiye kapsamda
   DEĞİL — incelemede "dijital içerik/abonelik Play Billing kullanmalı" geri
   bildirimi gelebilir. Gelirse o zaman Play Billing entegrasyonu ya da
   alternatif bir yaklaşım değerlendirilecek.

### App Store (iOS) — henüz başlanmadı
- Flutter projesi teorik olarak iOS'a da derlenebilir ama **Xcode sadece
  macOS'ta çalışıyor**, Windows'ta iOS derlemesi mümkün değil.
- Caner'in Mac'i yok (sadece eşinin iPhone'u var — telefon derleme makinesi
  yerine geçmez).
- Seçenekler (henüz karar verilmedi): bulut Mac kiralama (MacinCloud vb.) ya
  da Codemagic/Bitrise gibi CI servisleriyle Mac olmadan bulutta iOS derleme.
- Apple Developer hesabı 99$/yıl (Google Play'in tek seferlik 25$'ından
  farklı olarak yıllık tekrarlayan ücret).

---

## 18. ANA SAYFA CRO + FORM CAPTCHA KALDIRMA + SEO/ANALYTICS KURULUMU (2026-07-26)

### Bağlam
Reklam (Facebook/Instagram) 71-83 tıklama, ₺0,94-0,99/tıklama, %5,53 CTR
getiriyordu ama **0 yeni üye/ilan** dönüşümü vardı. Gemini ile birlikte ana
sayfa ve form akışı adım adım incelendi, ekran görüntüleriyle kayıp noktaları
tespit edildi.

### 18A. Çalışma Yöntemi — Python Script Kalıbı (KALICI KURAL)
Notepad ile elle bul-değiştir yerine, her değişiklik için küçük tek-seferlik
Python scriptleri kullanıldı: `duzelt.py`, `duzelt2.py` ... `duzelt11.py`.
Sebep: PowerShell konsolu Türkçe karakterleri (İ, ı, ş, ğ, ü, ö, ç) `-c`
parametresiyle geçirirken bozuyor. Kalıp:
```python
# -*- coding: utf-8 -*-
import io
def degistir(dosya, degisiklikler):
    with io.open(dosya, 'r', encoding='utf-8') as f:
        icerik = f.read()
    for eski, yeni in degisiklikler:
        if eski not in icerik:
            print('UYARI: bulunamadi -> %r in %s' % (eski, dosya))
        else:
            icerik = icerik.replace(eski, yeni, 1)
    with io.open(dosya, 'w', encoding='utf-8') as f:
        f.write(icerik)
    print('Tamamlandi: %s' % dosya)
```
Türkçe karakterler script içinde `\uXXXX` unicode kaçış dizileriyle yazılır
(örn. `\u0130lan` = `İlan`), böylece dosya ASCII kalır ve PowerShell'den
geçerken bozulmaz. Notepad'e yapıştırılıp kaydedilir, `python duzelt.py` ile
çalıştırılır, her değişiklik için ayrı "Tamamlandı"/"UYARI" mesajı basılır,
onay alındıktan sonra script silinir (`Remove-Item duzeltN.py`). **Bu yöntem
Caner tarafından kalıcı tercih olarak onaylandı, sonraki oturumlarda da
kullanılmalı.**

Yedekleme komutunun doğru çağrım şekli (yanlış kullanım script'i "imzasız"
hatasıyla reddediyor):
```powershell
powershell -ExecutionPolicy Bypass -File D:\yedek_al.ps1
```
(`D:\yedek_al.ps1 -ExecutionPolicy Bypass` YANLIŞ — parametre script'e değil
powershell.exe'ye verilmeli.)

### 18B. "İlan" → "Talep/Teklif" Dil Birliği
Alıcı odaklı platformda "ilan" kelimesi satıcı çağrışımı yaptığı için
temizlendi:
- `Navbar.js`: `İlan ara: ...` → `Talep ara: ...`; `İlan Ver` → `Teklif Al`;
  ayrıca `+ Ücretsiz Alım İlanı Ver` → `+ Ücretsiz Teklif Al`
- `index.js`: `İlanın yayına girer` → `Talebin yayına girer`; mobil arama
  placeholder aynı şekilde; `Ücretsiz ilan oluştur...` → `Ücretsiz talep
  oluştur...`; `+ İlan Oluştur` → sonradan `+ Ücretsiz Teklif Al` (dil
  birliği için iki CTA'nın metni eşitlendi); `🔎 İlan Ara` → `🔎 Talep Ara`
- `index.module.css` + `index.js`: yeşil bar'daki `📋 İlanlarım` →
  `📋 Taleplerim`

### 18C. Telefon İkonu Emoji → SVG (Renk Kontrolü İçin)
`TelefonGosterButon.js`'de `📞` emojisinin rengi CSS ile değiştirilemiyordu
(emoji glifleri OS/tarayıcı paletiyle çizilir, `color:` sadece bitişik metne
uygulanır). Çözüm: `lucide-react` kütüphanesi kuruldu (`npm install
lucide-react`), emoji yerine `<Phone size={15} color="..." />` kullanıldı:
- "gizli" (varsayılan) durum: `color="#0D7A6B"` (yeşil)
- "açık" (numara gösterilmiş) durum: `color="#fff"` (zaten yeşil zemin
  üzerinde)
Önceki pembe/kırmızı görünüm satıcılarda "uyarı/ücret" hissi yaratıyordu.

### 18D. Hero'ya Tek Büyük CTA + Gereksiz İkinci Arama Kutusu Kaldırma
`index.js`'te mobil için zaten var olan büyük turuncu buton + arama kutusu
bloğu (`.ak-mobil-btn`, `.ak-mobil-arama`), `display:none` masaüstü kısıtı
kaldırılarak **her ekran boyutunda** gösterilecek hale getirildi (4'lü akış
şeridinin hemen altına). Ardından, ayrı bir Gemini analizinde bu CTA'nın
hemen altındaki ikinci arama kutusunun (`Talep ara: kategori, şehir...`)
kafa karıştırdığı tespit edildi — üstte zaten bir arama çubuğu var, alttaki
"arama" değil "talep oluşturma" bekleniyordu. **Karar: ikinci arama kutusu
tamamen kaldırıldı**, sadece tek turuncu buton kaldı.

### 18E. 4'lü Akış Şeridi — Kısa Metin + Renk Paleti Yenileme
Eski metinler mobilde satırlara düzensiz bölünüyordu (uzun cümleler:
"Ne istediğini yaz", "Talebin yayına girer" vb.). Yeni kısa 2 kelimelik
metinler, bilinçli `<br/>` ile ikiye bölünmüş:
- ✏️ Aradığını **Yaz**
- ⚡ Satıcılar **Görsün**
- 📞 Teklifler **Gelsin**
- 🏆 En İyisini **Seç**

Renk paleti (`.ak-a1/a2/a3` eskiden farklı yeşil tonlarıydı, artık tek ton):
- İlk 3 ok: `#0E6B56` (zümrüt yeşili, tek ton)
- 4. ok (final): `#F97316` (turuncu aksan), yazı rengi `#fff`
- Oklar arası 2px boşluk, zemin rengiyle (`#064E3B`) ayrılıyor
- Mobil CSS: `font-size:11.5px`, `font-weight:700`, `line-height:1.1`,
  `text-wrap:balance`, `padding:8px 4px` (önceki `10px 4px 10px 12px`'den
  daraltıldı, alttaki CTA'yı aşağı itmesin diye)

### 18F. Sol Kenar "KATEGORİLER" Şeridi Konumu
`index.module.css`, `.kenarSerit` mobil media query'sinde `top: 50%` →
`top: 28%` (ekranın üst 1/3'üne yakın, hero başlığı hizasında; alttaki
turuncu CTA ve ilan kartlarıyla çakışmasın diye).

### 18G. "Taleplerim/Mesajlarım" Bar'ı — Mobilde Gizleme
`welcomeBar` (giriş yapmış kullanıcıya gösterilen üst bar) masaüstünde
faydalı ama mobilde alt sabit menüde zaten Mesajlar/Profil olduğu için
gereksiz yer kaplıyor ve ilan listesini aşağı itiyordu. `index.module.css`,
`@media (max-width:768px)` içinde `.welcomeBar { display:none; }` eklendi —
**sadece mobilde gizli, masaüstünde hâlâ görünür** (metni "Taleplerim" oldu,
bkz. 18B).

### 18H. KRİTİK: Formdaki CAPTCHA Tamamen Kaldırıldı
`IlanForm.js`, Adım 6 (misafir/kayıt adımı) içinde matematik captcha
(`Robot doğrulaması — a+b=?`) vardı. **Bu, Caner'in "CAPTCHA'yı kesinlikle
istemiyorum" kalıcı kararına aykırıydı** (bkz. Bölüm "Other instructions" /
memory) ve muhtemelen 0-dönüşüm sorununun ana kaynağıydı. İki parça halinde
kaldırıldı:
1. **Mantık kontrolü** (`case 6` validasyon fonksiyonu, ~satır 205-215):
   `data.kodDogrulandi` şartı kaldırıldı. **Telefon zorunluluğu bilerek
   KORUNDU** (Caner: "telefon numarası kesinlikle olmalı") — sadece captcha
   şartı gitti, `data.telefon && ...length>=10` şartı kaldı.
2. **Görsel JSX bloğu** (~47 satır, "Robot doğrulama" `<div>` bloğu, soru
   üretme state'i `robotOnaylandi`/`soru`/`girilenKod` dahil) satır bazlı
   silindi (`{/* Robot dogrulama kaldirildi */}` yorumuyla değiştirildi).

Uçtan uca test edildi: Adım 6/7'de captcha kutusu artık görünmüyor, form
Adım 7/7 Onay ekranına sorunsuz ilerliyor, "İlanı Yayınla" ile gerçek bir
test talebi oluşturulup silindi — form akışı baştan sona çalışıyor.

**Ayrıca fark edilen (henüz aksiyon alınmadı, ileride bakılabilir):** Adım
7/7 Onay ekranında daha önce "Yönetici 1 — caner.demiral@gmail.com" gibi
kişisel bir e-posta göründüğü bir örnek görülmüştü; en son testte bu artık
görünmüyordu ama kaynağı netleşmedi, tekrar görülürse araştırılmalı.

### 18I. Ölü Kod Temizliği
`IlanForm.js` gerçek kullanılan tek versiyon olduğu doğrulandıktan sonra
(hiçbir yerden import edilmeyen) şu dosyalar silindi:
`2IlanForm.js`, `3IlanForm.js`, `4IlanForm.js`, `IlanForm.backup.js`.
Doğrulama yöntemi: `Select-String -Pattern "2IlanForm","3IlanForm",...`
tüm projede sıfır sonuç döndü (sadece kendi tanımları vardı, import yoktu).

### 18J. Google Search Console — Domain Doğrulama ve Durum
Alan adı Wix'te yönetiliyor (Vercel sadece mail için kullanılıyor). Search
Console DNS TXT doğrulaması Wix panelinden yapıldı:
- Wix DNS Kayıtları → TXT (Metin) → **"Sunucu adı" alanına `@` YAZILAMAZ**
  (Wix hata verir: "İzin verilen karakterler 0-9, a-z, A-Z, -, ."). Bunun
  yerine tam domain adı yazılmalı: `almakistiyor.com`.
- Değer: `google-site-verification=LTVlC44f6B5DeNuUqXkH5PIDf9xArX7UmsuEyFFYC1g`
- Doğrulama birkaç dakika içinde başarılı oldu.

**Durum tespiti (2026-07-26):**
- Sitemap (`sitemap.xml`, hem www'lu hem www'suz) "Başarılı", ~1.046 sayfa
  keşfedildi. Hatalı üçüncü kayıt (`/api/sitemap.xml`, "Getirilemedi") Search
  Console'dan kaldırıldı (kozmetik temizlik, SEO'ya etkisi yoktu).
- Index durumu: 77 sayfa indexlenmiş, ~988 sayfa "Keşfedildi ama şu anda
  dizine eklenmedi" (Google'ın crawl-budget kuyruğu — 1000+ otomatik üretilen
  şehir×kategori sayfası olan sitelerde normal, haftalar içinde kendiliğinden
  artması beklenir, acil bir müdahale gerektirmiyor).
- Organik trafik: son ~6 haftada toplam 71 arama tıklaması kaydedilmiş.

### 18K. Vercel Web Analytics Kurulumu
Vercel Dashboard → proje → Analytics → "Enable" (ücretsiz "Web Analytics"
seçeneği, Pro plana dahil — "Web Analytics Plus" $10/ay seçilmedi, gerek
yok). Kod tarafı:
```powershell
npm install @vercel/analytics
```
`src/pages/_app.js`'e eklendi (proje **Pages Router** kullandığı için import
yolu `@vercel/analytics/react`, App Router'ın `@vercel/analytics/next`'i
DEĞİL):
```jsx
import { Analytics } from '@vercel/analytics/react'
// ...
<Component {...pageProps} />
<Analytics />
```
Deploy sonrası veri toplamaya başlar (birkaç dakika gecikmeli görünür,
reklam engelleyiciler bazı ziyaretçilerde scripti engelleyebilir — normal).

### 18L. Sonraki Takip Maddeleri (Caner'in yapması gereken)
- Captcha kaldırıldıktan sonraki reklam tıklamalarında Supabase
  `kullanicilar`/`ilanlar` tablolarında gerçek dönüşüm oluşuyor mu (birkaç
  gün içinde kontrol edilmeli — bu bölümdeki en kritik takip maddesi).
- Search Console'da indexlenen sayfa sayısının (77) zamanla artıp
  artmadığı, haftalık kabaca izlenebilir.
- Vercel Analytics verisi birkaç gün sonra anlamlı hale gelince, hangi
  sayfaların/kaynakların en çok trafik getirdiği incelenebilir.

---

## 19. META PIXEL LEAD TAKİBİ + BAŞLIK BUG'I + ŞİFRE AUTOCOMPLETE + TAM SQL YEDEK (2026-07-30)

### 19A. Meta Pixel — Lead Dönüşüm Olayı Tanımsızdı
Facebook Ads Yöneticisi'nde "Talep Kampanyası" reklam seti dönüşüm hedefi
olarak "Potansiyel Müşteri" (Lead) seçiliydi, ama Events Manager'da bağlı
pikselde (`Caner DI - Piksel`, kod `1895453417775628`) hiçbir "Lead" olayı
**tanımlı değildi** — sadece `PageView` vardı. Bu yüzden reklam harcaması
oluyordu ama Meta'nın optimize edeceği hiçbir dönüşüm sinyali yoktu (Reklam
Yöneticisi raporlarında "Sonuçlar: —" görünüyordu).

**Kod tarafında iyi haber:** `IlanForm.js`'te `handleSubmit()` içinde
misafir kaydı+ilan oluşturma API'si (`/api/misafir-kayit`) başarılı
döndüğünde (`sonuc.basarili === true`) zaten `window.fbq('track', 'Lead')`
çağrısı **mevcuttu** (önceki bir oturumda eklenmiş). Eksik olan, bu "Lead"
olayının Events Manager'da standart olay olarak **piksele resmen
tanımlanmamış** olmasıydı.

**Çözüm:** Events Manager → Veri setleri → Piksel → "Olaylar Ekle" →
"Piksel Kodunu Yükleme" sihirbazından **Standart Olaylarla Dönüşümleri
Takip Edin** → "Diğer" kategorisinden **Potansiyel Müşteri (Lead)** seçilip
tanımlandı. Kod zaten sitede olduğu için ekstra bir satır eklemeye gerek
kalmadı, sadece Meta tarafında resmi tanım eksikti. Test ilanı verilerek
doğrulandı: Events Manager'da "Potansiyel Müşteri — 1 — Aktif — 1 Reklam
Seti" olarak göründü, dönüşüm artık doğru işleniyor.

**Not — henüz çözülmemiş, izlenmeli:** İki gerçek kampanya kullanıcısı
(`nezihaakcay2715@gmail.com`, `verimemlak35@gmail.com`) `kullanicilar`
tablosuna kaydoldu ama `ilanlar` tablosunda hiç kaydı yok, mesaj da
atmamışlar. Vercel loglarında `POST /api/misafir-kayit` çağrıları **200**
döndü (hata değil). Araştırma sonucu: bu iki kişi aslında **doğrudan
`/kayit` (üyelik) sayfasından** kayıt olmuş, anasayfadaki "+ Ücretsiz
Teklif Al" akışını hiç kullanmamış — yani teknik bir hata değil, kullanıcı
`/kayit`'te üye olduktan sonra "şimdi ne yapmalıyım" konusunda
yönlendirilmiyor. **Aksiyon maddesi:** `kayit.js`'e, başarılı kayıt
sonrası "+ Ücretsiz Teklif Al" akışına yönlendiren net bir CTA/mesaj
eklenmesi düşünülmeli (henüz yapılmadı).

### 19B. İlan Detay Sayfası Başlığı Kartla Tutarsızdı
**Belirti:** Anasayfadaki ilan kartında doğru, detaylı başlık görünüyordu
(örn. "Zeytinburnu'da Kiralık Daire arıyorum"), ama aynı ilanın detay
sayfasına (`/ilan/[id]`) girildiğinde çok daha genel bir başlık çıkıyordu
(örn. "İstanbul — Emlak arıyorum").

**Kök neden:** `ilanlar` tablosunda kalıcı bir `baslik` kolonu YOK — kart,
`index.js`'in 200. satırı civarındaki kapsamlı, kategoriye özel bir
fonksiyonla **anlık hesaplanan** başlığı kullanıyor (vasıta için marka+model
birleştirme, emlak için kiralık/satılık öneki + `emlak_tip`, iş makineleri/
iş ilanları/hizmetler/yedek parça için özel şablonlar, `lokEk()` ile doğru
Türkçe konum eki). `src/pages/ilan/[id].js` ise bu mantığı kullanmıyordu,
kendi başına çok basit bir `${sehirIlce} ${kat} arıyorum` formülü
kullanıyordu (sadece ana kategori etiketi, `islem_turu`/`emlak_tip`/marka
gibi detayları hiç hesaba katmıyordu).

**Çözüm:** `index.js`'teki tam başlık hesaplama mantığı (ve `lokEk()`
yardımcı fonksiyonu) `[id].js`'e taşındı — artık ikisi de birebir aynı
formülü kullanıyor. Python script (`duzelt_baslik.py`, iş bitince silindi)
ile uygulandı, yedek: `[id].js.backup_baslik_duzelt_20260730_115136`.
Uçtan uca test edildi (Zeytinburnu kiralık daire ilanı), başlık artık
kartla birebir tutarlı. `metaTitle` (tarayıcı sekme başlığı, SEO) de aynı
`baslik` değişkenini kullandığı için otomatik düzeldi.

### 19C. IlanForm.js — Şifre Alanı Chrome'da Otomatik Doluyordu
2026-07-28'de `kayit.js`'teki şifre alanına `autoComplete="new-password"`
eklenmişti (bkz. Bölüm 18'in çevresindeki notlar / önceki oturum), ama
**`IlanForm.js`'in Adım 6/7 (misafir kaydı) içindeki iki ayrı şifre
alanına** (Şifre + Tekrar, satır ~431 ve ~437) aynı düzeltme hiç
uygulanmamıştı — bu yüzden ilan verirken açılan üyelik formunda Chrome
şifreyi otomatik dolduruyordu, `/kayit` sayfasında ise doldurmuyordu
(kullanıcı tarafından tutarsızlık olarak fark edildi ve bildirildi).

**Çözüm:** Python script (`duzelt_sifre.py`, iş bitince silindi) ile
`IlanForm.js`'teki her iki `type="password"` girdisine de
`autoComplete="new-password"` eklendi (dosyada tam 2 eşleşme olduğu
doğrulanıp uygulandı). Yedek: `IlanForm.js.backup_sifre_autocomplete_
20260729_...`. Preview'de test edilip prod'a alındı.

### 19D. TAM SQL Yedek Prosedürü Kuruldu (bkz. Bölüm 3)
Standart `yedek_al.ps1`'in kapsamadığı üç şey (auth.users, RLS kuralları,
Vercel env'in GERÇEK değerleri) için ek bir prosedür oluşturuldu ve ilk kez
başarıyla çalıştırıldı — tam detay ve komutlar **Bölüm 3 → "TAM YEDEK"**
altında. Özet: `vercel env pull` (development + production ayrı ayrı) +
`pg_dump` (DB şifresi Supabase Dashboard'dan sıfırlanarak alındı, araç
`D:\pgtools\...\pg_dump.exe` konumuna EnterpriseDB "binaries" zip'i olarak
kuruldu, kurulum gerektirmeden). Sonuç: `2026-07-30_11-56` klasöründe
49 tablolu (~1.5MB) tam SQL dökümü + iki ayrı Vercel env dosyası mevcut.
DB şifresi iş bitince tekrar sıfırlanabilir (Caner tarafından zaten
sıfırlandı) — bu, sitenin API bağlantısını etkilemez.

### 19E. Ölü Script Temizliği
Tek seferlik kullanılıp işi biten dört `duzelt*.py` scripti (`duzelt18.py`,
`duzelt20.py`, `duzelt_baslik.py`, `duzelt_sifre.py`) proje kök dizininden
silindi. İlgili `.backup*` dosyaları (geri dönüş için) bilerek silinmedi,
klasörde kalmaya devam ediyor.


---

## 20. PUSH BİLDİRİM SİSTEMİ (FCM) — 2026-08-15, YARIM KALDI

> ⚠️ **Bu bölümdeki iş TAMAMLANMADI.** Mesajlaşma bildirimi çalışıyor,
> "yeni ilan → admin'e bildirim" akışı hâlâ çalışmıyor ve sebebi
> netleştirilemedi. Yeni bir oturumda buradan devam edilmeli.

### 20A. Genel Mimari
Firebase Cloud Messaging (FCM) kuruldu. Akış:
1. **APK (main.dart)** → uygulama açılışında/girişte Firebase token'ı alır,
   `kullanicilar.fcm_token` kolonuna (Supabase) kaydeder.
2. **Web veya APK** → bir olay olunca (mesaj, ilan onayı vb.)
   `https://almakistiyor.com/api/bildirim-gonder` adresine POST atar
   (`email`, `baslik`, `govde`, `tur` alanlarıyla).
3. **`/api/bildirim-gonder`** (yeni, bağımsız dosya) → Supabase'den o
   email'in `fcm_token`'ını çeker, Firebase Admin SDK ile push gönderir.

### 20B. Firebase Kurulumu (TAMAMLANDI)
- Firebase projesi: **almakistiyor** (proje ID: `almakistiyor-269a6`)
- Android app eklendi, paket adı: `com.almakistiyor.app`
- `google-services.json` → `D:\almakistiyor2\android\app\google-services.json`
- Servis hesabı anahtarı indirildi (`firebase-adminsdk-fbsvc@...`), Vercel'e
  3 ortam değişkeni olarak eklendi (Production + Preview):
  - `FIREBASE_PROJECT_ID` = `almakistiyor-269a6`
  - `FIREBASE_CLIENT_EMAIL` = `firebase-adminsdk-fbsvc@almakistiyor-269a6.iam.gserviceaccount.com`
  - `FIREBASE_PRIVATE_KEY` = (JSON dosyasındaki private_key, `\n` dahil)
- ⚠️ Servis hesabı JSON dosyasının kendisi bir Claude sohbetine yüklendi —
  hassas bir dosya, ileride rotasyonu düşünülebilir ama acil değil.

### 20C. APK Tarafı (main.dart) — TAMAMLANDI, ÇALIŞIYOR
- `pubspec.yaml`'a eklendi: `firebase_core: ^3.8.0`, `firebase_messaging: ^15.1.6`
- `android/app/build.gradle.kts`: `ndkVersion` çift tanımlıydı (ikincisi
  birinciyi eziyordu) → tekilleştirildi, `minSdk` 22 → 23'e çıkarıldı
  (firebase_messaging 25.1.1 minSdk 23 istiyor)
- `main()` içinde `Firebase.initializeApp()` + `Bildirim.baslat()` çağrılıyor
- `Bildirim` sınıfı: izin isteme, ön planda banner gösterme, bildirime
  dokununca ilgili sayfaya yönlendirme (`tur` alanına göre), ve
  `tokenKaydet(email)` fonksiyonu — bu, her başarılı girişte (`_profilGetir`
  içinden) otomatik çağrılıyor.
- **Bilinen ve düzeltilen bir bug:** `_KategoriSerit` widget'ında
  `top.clamp(minTop, maxTop)` küçük ekranlarda `maxTop < minTop` durumunda
  çöküyordu (`ArgumentError: Invalid argument(s): 90.0`). `max(ekranY - 220,
  minTop)` ile düzeltildi — bu APK'nın **her açılışında** olası bir çökme
  riskiydi, bildirimle ilgisi yoktu ama test sırasında bulundu.
- ✅ Doğrulandı: `fcm_token` başarıyla Supabase'e yazılıyor
  (`kullanicilar` tablosu, **almakistiyor projesinde**, `Aura Testi`
  projesinde DEĞİL — bir ara yanlışlıkla Aura Testi projesine kolon
  eklenmişti, düzeltildi).

### 20D. `/api/bildirim-gonder` (YENİ dosya) — TAMAMLANDI, ÇALIŞIYOR
Konum: `D:\onemli_yedek\almakistiyor\src\pages\api\bildirim-gonder.js`
- İlk sürüm `import admin from 'firebase-admin'` kullanıyordu →
  `TypeError: Cannot read properties of undefined (reading 'apps')` hatası
  verdi (Next.js ile firebase-admin'in CommonJS/ESM uyumsuzluğu, bilinen
  bir sorun). **Çözüm:** modüler import'a geçildi:
  `import { initializeApp, getApps, cert } from 'firebase-admin/app'` ve
  `import { getMessaging } from 'firebase-admin/messaging'`. Bu düzeltmeden
  sonra çalıştı.
- `npm install firebase-admin` ile pakete eklendi (`^14.2.0`).
- Supabase env değişkenleri: `NEXT_PUBLIC_SUPABASE_URL` ve
  `SUPABASE_SERVICE_ROLE_KEY` (projede zaten mevcut olan isimler).

### 20E. ÇALIŞAN Bildirimler (uçtan uca doğrulandı)
- ✅ **Yeni mesaj geldi** — hem `index.js` (ana sayfa ilan kartı → mesaj
  gönder), hem `panel.js` (Mesajlarım → yanıtla) içine eklendi. Gerçek
  cihazda test edildi, bildirim geldi.

### 20F. EKLENDİ AMA ÇALIŞMADIĞI DOĞRULANAMADI / ÇALIŞMIYOR
Kod her ikisinde de (web VE APK) mevcut, deploy da yapıldı, ama test
edilince bildirim gelmedi:

- ❌ **İlan onaylandı/reddedildi** (kullanıcıya) — `admin.js`'e eklendi
  (4 yer: yeni ilan onay/red, düzenleme onay/red). Web admin panelinden
  test edilmedi henüz (Caner admin işlemini APK'nın kendi Admin Panel'inden
  yapıyor).
- ❌ **Yeni ilan → admin'e bildirim** — `index.js`'in `handleSubmit`
  fonksiyonuna eklendi (`/api/admin-bildirim` çağrısının hemen yanına).
  **Kod dosyada var, deploy edilmiş, ama tarayıcıda (Network sekmesinde
  JS dosyası içinde arandığında) "admin_ilan" metni HİÇ bulunamadı** —
  yani derlenen/tarayıcıya giden JS bundle'ında kod yokmuş gibi davranıyor.
  Doğrudan Vercel deploy linkinden de (almakistiyor.com değil) test
  edilmedi henüz — **bir sonraki oturumda ilk yapılacak iş bu**.
- ⚠️ **APK admin panelinden onaylama** (`main.dart`, `_AdminOnaylar`
  sınıfı, `_onayla`/`_reddet` fonksiyonları) → `_bildirimGonder()` yardımcı
  fonksiyonu eklendi, ama gerçek cihazda hiç test edilmedi (üstteki index.js
  sorunu çözülmeden mantıklı bir test yapılamadı çünkü ilan hiç admin'e
  düşen bir bildirim üretmedi).
- ⚠️ **APK'dan (üye/misafir) ilan verme → admin'e bildirim**
  (`IlanVerSayfasi._yayinla`, `main.dart`) → kod eklendi, test edilmedi.
- ⚠️ **Misafir kayıt → misafire "hesabınız hazır" bildirimi**
  (`IlanForm.js` web tarafı VE `main.dart` APK tarafı, ikisine de eklendi)
  → hiç test edilmedi.

### 20G. ŞÜPHELENİLEN AMA DOĞRULANAMAYAN SEBEP
`index.js`'e eklenen "admin'e yeni ilan" kodu tarayıcıda bulunamadığı için
olası sebepler (öncelik sırasıyla, bir sonraki oturumda kontrol edilmeli):

1. **CDN/Cloudflare önbelleği** — proje Cloudflare üzerinden geçiyor
   (bkz. Bölüm 2C). `vercel --prod` yeni bir deploy oluşturur ama
   Cloudflare eski JS bundle'ını önbellekten sunmaya devam ediyor olabilir.
   **Test edilmedi:** Vercel'in verdiği ham deploy linkini
   (`https://almakistiyor-xxxxx.vercel.app`, almakistiyor.com DEĞİL)
   doğrudan açıp aynı testi yapmak. Eğer o linkte çalışıyorsa kesin
   sebep budur → Cloudflare cache purge gerekir.
2. **Yanlış dosya/branch'e yazılmış olabilir** — script'ler doğru path'e
   (`D:\onemli_yedek\almakistiyor\src\pages\index.js`) yazdığını
   `Select-String` ile teyit etti, ama `vercel --prod`'un GERÇEKTEN o
   klasörden mi deploy ettiği ayrıca teyit edilmedi (örn. başka bir git
   remote/branch karışıklığı olabilir mi?).
3. Session boyunca **birden fazla kez "zaten var" yanlış pozitifi** yaşandı
   (script'in `bildirim-gonder` string'ini ararken, mesajlaşma özelliğinin
   ZATEN eklediği aynı string'i "admin bildirimi de eklenmiş" sanması).
   Bu, kafa karışıklığına ve gereksiz tekrar denemelere sebep oldu — ileride
   her özellik için ayrı, spesifik bir işaret metni (örn. `'admin_ilan'`)
   ile kontrol edilmeli, asla genel `bildirim-gonder` ile değil.

### 20H. SONRAKİ OTURUMDA YAPILACAKLAR (öncelik sırasıyla)
1. Vercel'in verdiği ham deploy linkini doğrudan açıp "admin_ilan" testini
   tekrarla → Cloudflare önbellek teorisini doğrula/çürüt.
2. Doğrulanırsa: Cloudflare Dashboard'dan ilgili sayfa/asset için
   "Purge Cache" yap, tekrar test et.
3. `index.js`, `admin.js` üzerindeki TÜM bildirim eklerini tek tek,
   gerçek kullanıcı senaryosuyla test et (ilan ver → admin bildirimi,
   admin onayla → kullanıcı bildirimi, misafir ilan ver → misafir+admin
   bildirimi).
4. main.dart'taki APK-içi admin onaylama ve APK-içi ilan verme
   bildirimlerini gerçek cihazda test et.
5. Henüz hiç başlanmayanlar:
   - Yeni destek talebi → admin'e bildirim (`yardim.js` dosyası hiç
     görülmedi, gerekiyor)
   - Yeni cihazdan giriş / şifre değiştirildi → **web'de bu özellik henüz
     hiç yazılmamış** (panel.js'teki "Şifre Değiştir" butonu işlevsiz,
     tıklanınca hiçbir şey olmuyor). Önce özelliğin kendisi yapılmalı.
   - İlan süresi doldu / Paket süresi bitiyor (5-1 gün kala) / Haftalık
     görüntülenme özeti (Pazar 20:00) → bunlar olay-tetiklemeli değil,
     **zamanlanmış (cron)** bildirimler. Ayrı bir Vercel Cron Job
     kurulması gerekiyor (yeni `pages/api/cron/...js` + `vercel.json`
     cron tanımı) — bugünkü işten tamamen farklı bir altyapı gerektirir.

### 20İ. Yardımcı Script'ler (iş bitince silinmeli, henüz silinmedi)
- `duzelt_bildirim.py`, `duzelt_bildirim2.py` (mesajlaşma — TAMAMLANDI, silinebilir)
- `duzelt_bildirim_admin.py` (admin.js + index.js + IlanForm.js — kısmen çalıştı)
- `duzelt_index_admin.py`, `duzelt_index_admin2.py`, `duzelt_index_admin3.py`
  (index.js'in tekrar tekrar düzeltilme denemeleri — sonuncusu `.py`3
  başarıyla kod ekledi ama tarayıcıda hâlâ görünmüyor, bkz. 20G)

## 21. WEB CRO GÖRSEL DÜZENLEMELERİ + APK API 36 GÜNCELLEMESİ (2026-08-25)

### 21A. KRİTİK: DOĞRU PROJE YOLU KARIŞIKLIĞI ÇÖZÜLDÜ
Bu oturumda ciddi bir kafa karışıklığı yaşandı: sitede rastgele iki farklı
klasör (`D:\almakistiyor` ve `D:\onemli_yedek\almakistiyor`) aynı anda var
olduğu için hangisinin gerçek/canlı proje olduğu belirsizleşti.

**KESİN SONUÇ — GÜNCEL DOĞRU YOL:** `D:\onemli_yedek\almakistiyor\`
(bu doküman zaten Bölüm 3'te bunu söylüyordu — sorun, oturum başında bu
notun atlanıp yanlış klasörde çalışılmasıydı.)

**Ders:** Yeni oturuma başlarken MUTLAKA bu dosyanın en güncel yol notunu
oku ve `cd D:\onemli_yedek\almakistiyor` ile başla. Şüphede kalırsan
`vercel ls` ile en son "Production" deploy'un hangi klasörden yapıldığını
doğrula, ya da doğrudan `web_fetch` ile canlı siteyi çekip kod
değişikliklerinin orada görünüp görünmediğini kontrol et — bu en güvenilir
teyit yöntemi (tarayıcı önbelleği yanıltıcı olabilir, sunucudan çekilen
veri her zaman gerçek durumu yansıtır).

### 21B. POWERSHELL + TÜRKÇE KARAKTER SORUNU
`findstr` komutu Türkçe karakterli (ı, ş, ğ, ç, ö, ü) aramalarda sık sık
sonuç bulamıyor (encoding uyuşmazlığı). Çözüm: aramaları HER ZAMAN
Türkçe karaktersiz kelimelerle yap:
```powershell
findstr /n "Olustur" index.js      # "Oluştur" DEĞİL
findstr /n "gonder" index.js       # "gönder" DEĞİL
```
Satır aralığı görmek için daha güvenilir yöntem:
```powershell
powershell -Command "(Get-Content src\pages\index.js)[578..589]"
```

### 21C. JSX MANUEL DÜZENLEME — SIK YAŞANAN HATA VE ÇÖZÜM YOLU
Kullanıcı teknik bilgisi az olduğu için Not Defteri ile JSX kodu elle
kopyala-yapıştır ederken **`<div>`/`</div>` sayısı sık sık bozuluyor**
(fazladan veya eksik kapanış etiketi). Bu, her seferinde aynı hata
formatında Vercel/webpack tarafından yakalanıyor:
```
Error: x Expected '</', got 'jsx text (...)'
```
**Standart çözüm prosedürü:**
1. `vercel --prod` hata verirse ASLA panikleme — canlı site (`almakistiyor.com`)
   otomatik olarak ETKİLENMEZ, eski çalışan sürüm yayında kalmaya devam eder.
2. Önce hızlı yerel test: `npm run build` (canlıya dokunmadan, saniyeler
   içinde aynı hatayı gösterir, `vercel --prod`'dan çok daha hızlı).
3. Hata satırının birkaç satır öncesini/sonrasını `Get-Content` ile
   görüntüle, `<div>` ve `</div>` sayısını elle eşleştir.
4. **En güvenilir yöntem:** Kullanıcıdan sorunlu bloğun MEVCUT tam halini
   kopyalatıp yapıştırmasını iste, tahmin etmeden tam düzeltilmiş halini
   tek parça halinde geri ver ("aynen kopyala, olduğu gibi yapıştır" talimatıyla).
5. Karmaşık/çok satırlı değişikliklerde mümkünse tüm dosyayı (`create_file`
   ile) indirilebilir tam dosya halinde ver — Not Defteri'nde elle
   kopyalama hatasını tamamen ortadan kaldırır (bkz. 21D).
6. `npm run build` "Compiled successfully" derse ANCAK O ZAMAN
   `vercel --prod` çalıştır.

### 21D. TAM DOSYA İNDİRME YÖNTEMİ (önerilir, hataya kapalı)
Manuel Not Defteri düzenlemesi tekrar tekrar hataya yol açtığında,
Claude'un yapması gereken: değiştirilecek dosyanın TAMAMINI (kullanıcının
gönderdiği güncel içerik üzerinden) düzelt, `create_file` ile
`/mnt/user-data/outputs/` altına indirilebilir dosya olarak oluştur,
`present_files` ile sun. Kullanıcı sadece indirip ilgili klasördeki
dosyanın üzerine kopyalar — hiç elle satır arama/silme gerekmez.

### 21E. WEB ANA SAYFA — BUGÜN EKLENEN/DEĞİŞTİRİLEN ELEMANLAR (index.js)
- Arama kutusu placeholder'ı: "Örn: Esenyurt'ta 2+1 kiralık ev arıyorum..."
  (✏️ ikonlu, `styles.heroAramaPlaceholder` class'ı, italik gri renk)
- Ana CTA metni: "+ Ücretsiz Teklif Al" (eski: "+ Talep Oluştur" / "+ Hemen
  Teklif Al" — birkaç iterasyon sonra bu isimde sabitlendi)
- "ak-flow" 4 adımlı akış kutusu (Aradığını Yaz → Satıcılar Görsün →
  Teklifler Gelsin → En İyisini Seç) — CSS class'ları `.ak-yazi` font-size
  büyütüldü (mobilde 11px→14px, masaüstünde 11px→15px) yaşlı kullanıcı
  okunabilirliği için.
- Akış kutusunun altına tek satırlık bilgi şeridi eklendi:
  "ⓘ Klasik ilan sitesi değildir - Sen yazıyorsun, satıcılar teklif
  gönderiyor" (`background:#0D5C46, border:1px solid #F5A623`).
  **ÖNEMLİ:** Bu satır bilgi kutusu ile CTA butonu arasında `maxWidth`
  değerleri (900 vs 1100) tutarsızdı, ikisi de 1100/padding:16px'e
  eşitlendi — yeni benzer eklemede bu tutarlılığa dikkat et.
- "Talep ver, satıcılar seni bulsun" kutusundaki buton metni
  "+ İlan Oluştur" olarak kaldı (kullanıcı "Bana Satıcılar Ulaşsın"a
  çevirmeyi denedi, sonra eski haline geri döndü — bu alanda kararsızlık
  yaşandı, yeni oturumda mevcut canlı hali baz alınmalı, varsayım
  yapılmamalı).
- "50 talep ilanı" / "{filtered.length} talep ilanı" sayacı `listHeader`
  div'inden kaldırıldı (kullanıcı istemedi).

### 21F. META PIXEL (tekrar teyit, Bölüm 19'a ek)
Piksel ID: `1895453417775628`, `_app.js` içinde zaten kurulu ve çalışıyor
(Events Manager'da PageView olayları doğrulandı). Yeni oturumda tekrar
kurulum YAPILMASIN, sadece mevcut kod korunsun.

### 21G. ANDROID APK İNDİRME BANNER'I (_app.js, YENİ EKLENDİ)
`_app.js` içine `AppBanner` component'i eklendi: `navigator.userAgent`
ile Android tespit edip sticky bir şerit gösteriyor ("📲 Uygulamamızı
indir, teklifleri anında al!" + "İndir" butonu → Play Store linki +
"×" ile kapatma, `localStorage.setItem('app_banner_kapatildi','1')`
ile kalıcı kapatma). `_app.js`'in mevcut GA4 + Facebook Pixel +
Vercel Analytics kodu KORUNDU, banner sadece `<Component>` üstüne
eklendi. Dosyanın güncel TAM hali için gerekirse önceki konuşma
geçmişinden `create_file` çıktısı referans alınabilir.

### 21H. APK — API 36 (ANDROID 16) HEDEFLEME GÜNCELLEMESİ TAMAMLANDI
Google Play, 31 Ağustos 2026'dan itibaren hedef API'nin en güncel
Android sürümünden en fazla 1 yıl geride olmasını zorunlu tuttuğu için
güncelleme yapıldı:

1. `D:\almakistiyor2\android\app\build.gradle.kts` içinde:
   ```kotlin
   compileSdk = 36        // eskiden: flutter.compileSdkVersion
   ...
   targetSdk = 36          // eskiden: flutter.targetSdkVersion
   ```
   (`minSdk = 23` değişmedi)
2. `flutter build apk --release` çalıştırıldığında Android SDK Platform 36
   otomatik indirildi/kuruldu (lisans onayı otomatik geçti) — bu normal,
   ilk seferde birkaç dakika ekstra sürebilir.
3. **KRİTİK — versionCode artırma zorunluluğu:** Play Console'a yeni bir
   AAB yüklerken `pubspec.yaml`'daki `version:` satırının `+N` kısmı
   (versionCode) MUTLAKA bir önceki yüklemeden BÜYÜK olmalı, yoksa
   "X sürüm kodu daha önce kullanıldı" hatası alınır. Bu oturumda
   `1.0.0+3` → `1.0.1+4` yapıldı. **Her yeni Play Console yüklemesinden
   önce bu satırı kontrol et ve versionCode'u +1 artır.**
4. `main.dart` içindeki `static const String _mevcutVersiyon = '1.0.0';`
   sabiti de senkron güncellenmeli (aşağıdaki 21I'daki mekanizma bu
   sabiti kullanıyor) — bu sefer `'1.0.1'` yapıldı.
5. Yeniden derleme: `flutter build appbundle --release` (APK değil AAB —
   Play Store üretim sürümleri AAB istiyor, APK'yı kabul etmiyor/hata
   veriyor: "Geçerli bir uygulama paketi yükleyin").
6. Play Console → Üretim → Yeni sürüm oluştur → AAB'yi yükle → Hedef
   SDK'nın "36" göründüğünü doğrula → Sürüm adı/notu gir → İncelemeye
   gönder. Gönderim öncesi ~14 dakikalık otomatik "sık karşılaşılan
   sorunlar" ön-kontrolü var (Bölüm 17'deki webde de görülen aynı
   mekanizma), buton o süre boyunca pasif kalır.

### 21İ. UYGULAMA İÇİ GÜNCELLEME UYARI MEKANİZMASI (ZATEN VARDI, KEŞFEDİLDİ)
`main.dart` içinde `_AnaSayfaState.initState()` çağırdığı
`_versiyonKontrolEt()` fonksiyonu ile **Supabase tabanlı, kendi yazılmış
bir "yeni sürüm var" bildirim sistemi zaten mevcut** — yeni paket
(`in_app_update` vb.) eklemeye GEREK YOK:
- Supabase tablosu: `uygulama_versiyon` (kolonlar: `id`, `guncel_versiyon`
  text, `zorunlu_guncelleme` bool, `indirme_linki` text, `mesaj` text)
- Uygulama açılışta bu tabloyu çekip `guncel_versiyon` ile `main.dart`
  içindeki `_mevcutVersiyon` sabitini karşılaştırıyor, farklıysa
  `AlertDialog` gösteriyor ("Güncelleme Mevcut" başlığı + `mesaj` içeriği).
- `zorunlu_guncelleme = false` ise "Daha Sonra" butonu da çıkıyor
  (kullanıcı erteleyebilir, eski sürümü kullanmaya devam edebilir).
- "Güncelle" butonu `indirme_linki`'ni `launchUrl(..., mode:
  LaunchMode.externalApplication)` ile tarayıcıda açıyor.
- **Yeni sürüm yayınlarken yapılacaklar sırası:**
  1. `main.dart`'taki `_mevcutVersiyon` sabitini yeni sürüme çevir
  2. `pubspec.yaml`'daki `version:` (+N dahil) artır
  3. `flutter build appbundle --release`
  4. Play Console'a yükle, incelemeye gönder
  5. Supabase `uygulama_versiyon` tablosunda `guncel_versiyon`, `mesaj`,
     (gerekirse `zorunlu_guncelleme`) alanlarını güncelle — Table
     Editor'de hücreye tıklayıp yazıp dışına tıklamak yeterli, otomatik
     kaydediliyor, ayrı "Kaydet" butonu yok.
  6. Not: `indirme_linki` şu an APK dosyasına değil web sitesindeki
     bir yola işaret ediyor gibi görünüyor (`almakistiyor.com/apk/...`) —
     bu Play Store linkine çevrilip çevrilmeyeceği netleştirilmedi,
     ileride kontrol edilmeli.

### 21J. SONRAKİ OTURUMDA YAPILACAKLAR / AÇIK KONULAR
1. Meta'da ayrı bir "Uygulama Yüklemeleri" (App Install) hedefli reklam
   kampanyası henüz kurulmadı — kullanıcı önce web trafiği reklamını
   test etmeyi, APK güncellemesini bitirmeyi tercih etti. Bu konu
   bekliyor, istenirse başlanabilir (Play Store paket adı:
   `com.almakistiyor.app`).
2. Push bildirim sistemi (FCM) Bölüm 20'de zaten "YARIM KALDI" olarak
   işaretli, bu oturumda dokunulmadı, hâlâ açık.
3. `_app.js`'in AppBanner eklenmiş güncel tam içeriği bu dokümana ayrıca
   eklenmedi (uzunluk nedeniyle) — gerekirse önceki konuşma geçmişinden
   veya doğrudan `D:\onemli_yedek\almakistiyor\src\pages\_app.js`
   dosyasından okunmalı.
4. `indirme_linki` alanının gerçekten güncel/doğru Play Store veya APK
   linkine işaret edip etmediği doğrulanmadı.
