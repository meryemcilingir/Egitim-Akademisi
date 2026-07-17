/**
 * Uygulama genelinde kullanılan ortak enum tanımları.
 * Tüm durum (status) alanları burada tanımlanır; component veya service
 * içinde asla ham string ('AKTIF' gibi) kullanılmaz.
 */

export enum UserRole {
  EgitimYoneticisi = 'EGITIM_YONETICISI',
  Egitmen = 'EGITMEN',
  Katilimci = 'KATILIMCI',
}

export enum CourseStatus {
  Taslak = 'TASLAK',
  Yayinda = 'YAYINDA',
  Arsivlendi = 'ARSIVLENDI',
}

export enum EnrollmentStatus {
  Beklemede = 'BEKLEMEDE',
  Aktif = 'AKTIF',
  Tamamlandi = 'TAMAMLANDI',
  IptalEdildi = 'IPTAL_EDILDI',
}
export enum ModuleStatus {
  Taslak = 'TASLAK',
  Yayinda = 'YAYINDA',
  Pasif = 'PASIF',
}

export enum ExamStatus {
  Taslak = 'TASLAK',
  Yayinda = 'YAYINDA',
  Kapandi = 'KAPANDI',
}

export enum QuestionStatus {
  Aktif = 'AKTIF',
  Pasif = 'PASIF',
}

export enum AttendanceStatus {
  Katildi = 'KATILDI',
  Katilmadi = 'KATILMADI',
  Mazeretli = 'MAZERETLI',
}

export enum CertificateStatus {
  Uygun = 'UYGUN',
  UygunDegil = 'UYGUN_DEGIL',
  Uretildi = 'URETILDI',
}

export enum AuditActionType {
  Olusturma = 'OLUSTURMA',
  Guncelleme = 'GUNCELLEME',
  DurumDegisikligi = 'DURUM_DEGISIKLIGI',
  Iptal = 'IPTAL',
  PasifeAlma = 'PASIFE_ALMA',
}

export enum AuditEntityType {
  Course = 'COURSE',
  CourseModule = 'COURSE_MODULE',
  Enrollment = 'ENROLLMENT',
  Exam = 'EXAM',
  Question = 'QUESTION',
  ExamResult = 'EXAM_RESULT',
  AttendanceRecord = 'ATTENDANCE_RECORD',
  CertificateEligibility = 'CERTIFICATE_ELIGIBILITY',
}
export enum QuestionType {
  CoktanSecmeli = 'COKTAN_SECMELI',
  DogruYanlis = 'DOGRU_YANLIS',
}

/** Eğitmenin bir modül üzerinde talep ettiği değişikliğin türü — modül onay iş akışı için. */
export enum ModuleChangeType {
  Olusturma = 'OLUSTURMA',
  Guncelleme = 'GUNCELLEME',
  Silme = 'SILME',
}

export enum ModuleChangeRequestStatus {
  Beklemede = 'BEKLEMEDE',
  Onaylandi = 'ONAYLANDI',
  Reddedildi = 'REDDEDILDI',
}