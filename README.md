# Eğitim Akademisi — Kurs, Sınav ve Sertifika Yönetim Paneli

Kurum içi eğitimlerin, kurs içeriklerinin, katılımcı kayıtlarının, sınavların, başarı
durumlarının ve sertifika süreçlerinin yönetildiği Angular tabanlı bir yönetim paneli.
Gerçek bir backend yoktur; tüm veri `localStorage` üzerinde çalışan sahte (mock),
asenkron bir API katmanı ile yönetilir.

## Teknoloji Yığını

- **Angular 17+** — standalone component'ler (NgModule kullanılmaz)
- **Signals** — state yönetimi (`signal`, `computed`)
- **RxJS** — asenkron veri akışları
- **Reactive Forms** — tüm formlar (`FormBuilder.nonNullable`)
- **SCSS** — ortak tasarım token'ları ve mixin'lerle

## Kurulum

```bash
npm install
```

## Çalıştırma

```bash
npm start
```

Uygulama varsayılan olarak `http://localhost:4200` adresinde açılır. Kaynak dosyalarda
yapılan değişiklikler otomatik olarak yeniden yüklenir.

> Not: 4200 portu doluysa `ng serve` size farklı bir port önerir; ya da doğrudan
> `npx ng serve --port 4300` gibi bir komutla istediğiniz portu belirtebilirsiniz.

## Test

```bash
npm test
```

Kritik servisler, validator'lar ve hesaplama fonksiyonları (`exam-result-calculator`,
`coursePublishValidator`, `uniqueOptionsValidator`, `EnrollmentDataService`) için
Karma/Jasmine ile yazılmış unit testler çalıştırılır.

## Build

```bash
npm run build
```

Derleme çıktısı `dist/` klasörüne yazılır.

## Demo Kullanıcılar

Uygulamanın gerçek bir kimlik doğrulaması yoktur; giriş ekranı (`/giris`) bir hesap
seçicidir (Gmail'in hesap değiştirme ekranına benzer). Şifre girilmez, sadece bir rol
ve — eğitmen/katılımcı içinse — bir hesap seçilir. Aşağıdaki demo hesaplar seed veride
hazır gelir:

| Rol | Hesap | Not |
| --- | --- | --- |
| **Eğitim Yöneticisi** | Tek hesap, isim seçimi yok | Sistemin tamamına erişir |
| **Eğitmen** | Elif Demirtaş, Kaan Yıldırım, Selin Aydoğan | Her biri farklı kursların eğitmenidir |
| **Katılımcı** | Ahmet Kaya, Zeynep Şahin, Mehmet Çelik, Ayşe Yılmaz, Burak Öztürk, Deniz Aksoy, Ece Turan, Onur Polat, Gizem Arslan, Tolga Er | Farklı kurs/sınav/sertifika durumlarını temsil eder (aktif kayıt, tamamlanmış kurs, sertifika sahibi vb.) |

En zengin senaryoyu görmek için:
- **Eğitim Yöneticisi** → tüm kurs/katılımcı/sınav yönetimi, Bekleyen Onaylar, Audit Log.
- **Elif Demirtaş** (Eğitmen) → "Angular ile Modern Frontend Geliştirme" kursunun eğitmeni; modül/sınav değişiklik taleplerini deneyebilirsiniz.
- **Mehmet Çelik** (Katılımcı) → tamamlanmış bir kurs + üretilmiş sertifikası olan hesap.

## Mimari

Proje **feature-based** bir klasör yapısı kullanır; component içinde iş kuralı yazılmaz,
veri erişimi ve iş mantığı servis katmanında tutulur.

```
src/app/
  core/
    guards/        → authGuard, roleGuard, unsavedChangesGuard
    models/        → enum'lar, BaseEntity, PageRequest/PagedResult
    services/      → StorageService, MockApiService<T> (soyut CRUD taban sınıfı),
                      AuditService, seed-data.ts (tüm demo veri)
  shared/
    components/    → data-table, layout (sidebar + topbar), toast, confirm-dialog
    directives/    → *appHasRole (rol bazlı görünürlük)
    validators/    → coursePublishValidator, uniqueOptionsValidator
  features/
    auth/           → hesap seçici giriş ekranı
    academy/
      models/       → Course, CourseModule, Lesson, Instructor, Participant,
                      Enrollment, Exam, Question, ExamResult, AttendanceRecord,
                      CertificateEligibility, ModuleChangeRequest, AuditLogEntry
      services/     → her model için *-data.service.ts (MockApiService'ten türer);
                      özel iş kuralı taşıyan servisler (Enrollment, Exam, Module
                      onay akışları) kendi metodlarını ekler ve AuditService.log() çağırır
      pages/        → courses, modules, participants, exams, results, certificates,
                      approvals, dashboard, audit-log
```

### Mock API katmanı

`MockApiService<T>` soyut sınıfı `getAll/getById/getPage/create/update/delete`'i hazır
sağlar; gerçekçi bir gecikme (300–700 ms) simüle eder. Filtreleme/arama/sıralama
`getPage()` içinde genel bir mekanizma ile yapılır.

### Rol bazlı görünürlük

- Route seviyesinde `roleGuard` + `data: { roles: [...] }`.
- Sayfa içi eleman seviyesinde `*appHasRole="[...]"` directive'i.
- Eğitmen sadece kendi kurslarını/sınavlarını/sertifikalarını görür
  (`AuthService.currentInstructorId()`), katılımcı sadece kendi kayıt/sonuç/sertifika
  bilgisini görür (`currentParticipantId()`).

### Onay iş akışları (workflow)

Uygulamanın en kritik iş kuralı: **eğitmen ve katılımcı hiçbir değişikliği doğrudan
uygulayamaz** — her şey Eğitim Yöneticisi onayından geçer:

- **Kursa katılma talebi** — Katılımcı "Kursa Katıl" dediğinde kayıt `Beklemede`
  durumunda oluşur (`EnrollmentDataService.requestEnrollment`). Yönetici onaylarsa
  otomatik `Aktif` olur (kontenjan doluysa onay reddedilir), reddederse `İptal Edildi`.
  Katılımcı, yönetici karar vermeden önce talebini `withdraw()` ile geri çekebilir.
- **Modül değişikliği** — Eğitmenin bir modülde yaptığı oluşturma/güncelleme/silme,
  `ModuleChangeRequest` olarak Beklemede kaydedilir; onaylanınca gerçek modül kaydına
  yansır. Eğitmen de kendi talebini karar beklerken geri çekebilir.
- **Sınav yayınlama** — Eğitmenin oluşturduğu sınav her zaman Taslak kalır; sadece
  Eğitim Yöneticisi "Yayınla" ile Yayında durumuna geçirebilir.

Tüm bekleyen talepler tek bir ekranda toplanır: **Bekleyen Onaylar** (`/bekleyen-onaylar`,
sadece Eğitim Yöneticisi), sidebar'da karara bağlanmamış talep sayısını gösteren bir
rozetle birlikte. İlgili bildirimler bildirim ziline ve bu sayfaya yönlendirir.

### Diğer kritik iş kuralları

1. Yayında olan bir kursun zorunlu alanları boş bırakılamaz.
2. Bir katılımcı aynı kursta ikinci kez aktif kayıt oluşturamaz.
3. Sınav geçme notu kurs bazında tanımlanır, sonuç soru puanlarına göre otomatik hesaplanır.
4. Sertifika için katılım oranı **ve** sınav başarısı birlikte sağlanmalı
   (`CertificateEligibilityFacade`).
5. Yayındaki bir sınavın aktif sorusu silinemez, sadece pasife alınabilir.
6. Eğitmen sadece kendi kurslarının sonuçlarını/sertifikalarını görür ve düzenler.
7. Kayıt, sonuç değişikliği, sertifika üretimi ve onay/red işlemleri audit log üretir
   (`/audit-log`, sadece Eğitim Yöneticisi).
8. Kurs kontenjanı, aktif kayıt sayısını aşamaz.

## Bilinen Eksikler / Notlar

- Uygulamada gerçek bir kimlik doğrulama/şifre akışı yoktur (staj projesi kapsamı
  gereği hesap seçici ile simüle edilir).
- Sınav "girme" (soru cevaplama) akışı yoktur; `ExamResult` kayıtları eğitmen tarafından
  elle girilir, otomatik puanlama sadece bu girilen cevaplar üzerinden hesaplanır.
- Veriler tarayıcının `localStorage`'ında tutulur; tarayıcı verisi temizlenirse demo
  veriler seed'den yeniden oluşturulur.
