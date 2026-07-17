import { AuditActionType, AuditEntityType, UserRole } from '../models/enums';
import type { AuditLogEntry } from '../models/audit-log-entry.model';
import {
  AttendanceStatus,
  CertificateStatus,
  CourseStatus,
  EnrollmentStatus,
  ExamStatus,
  ModuleChangeRequestStatus,
  ModuleChangeType,
  ModuleStatus,
  QuestionStatus,
  QuestionType,
} from '../models/enums';
import type {
  AttendanceRecord,
  CertificateEligibility,
  Course,
  CourseModule,
  Enrollment,
  Exam,
  ExamResult,
  Instructor,
  Lesson,
  ModuleChangeRequest,
  Participant,
  Question,
} from '../../features/academy/models';

/**
 * Demo veri seti. Tek kayıtla teslim kabul edilmediği için (kabul kriteri),
 * her ana modelde birden fazla, birbiriyle ilişkili ve gerçekçi kayıt üretilir.
 * Tarihler sabittir (Date.now() kullanılmaz) — tekrar üretilebilirlik içindir.
 */

const iso = (d: string) => new Date(d).toISOString();

export const SEED_INSTRUCTORS: Instructor[] = [
  { id: 'ins-1', userId: 'user-ins-1', fullName: 'Elif Demirtaş', email: 'elif.demirtas@akademi.com', phone: '5321112233', expertiseAreas: ['Frontend', 'Angular'], active: true, createdAt: iso('2026-05-01'), updatedAt: iso('2026-05-01') },
  { id: 'ins-2', userId: 'user-ins-2', fullName: 'Kaan Yıldırım', email: 'kaan.yildirim@akademi.com', phone: '5321112234', expertiseAreas: ['Backend', 'Veritabanı'], active: true, createdAt: iso('2026-05-01'), updatedAt: iso('2026-05-01') },
  { id: 'ins-3', userId: 'user-ins-3', fullName: 'Selin Aydoğan', email: 'selin.aydogan@akademi.com', phone: '5321112235', expertiseAreas: ['Proje Yönetimi'], active: true, createdAt: iso('2026-05-01'), updatedAt: iso('2026-05-01') },
];

export const SEED_PARTICIPANTS: Participant[] = [
  { id: 'p-1', fullName: 'Ahmet Kaya', email: 'ahmet.kaya@mail.com', phone: '5551112233', active: true, createdAt: iso('2026-05-02'), updatedAt: iso('2026-05-02') },
  { id: 'p-2', fullName: 'Zeynep Şahin', email: 'zeynep.sahin@mail.com', phone: '5551112234', active: true, createdAt: iso('2026-05-02'), updatedAt: iso('2026-05-02') },
  { id: 'p-3', fullName: 'Mehmet Çelik', email: 'mehmet.celik@mail.com', phone: '5551112235', active: true, createdAt: iso('2026-05-02'), updatedAt: iso('2026-05-02') },
  { id: 'p-4', fullName: 'Ayşe Yılmaz', email: 'ayse.yilmaz@mail.com', phone: '5551112236', active: true, createdAt: iso('2026-05-03'), updatedAt: iso('2026-05-03') },
  { id: 'p-5', fullName: 'Burak Öztürk', email: 'burak.ozturk@mail.com', phone: '5551112237', active: true, createdAt: iso('2026-05-03'), updatedAt: iso('2026-05-03') },
  { id: 'p-6', fullName: 'Deniz Aksoy', email: 'deniz.aksoy@mail.com', phone: '5551112238', active: true, createdAt: iso('2026-05-03'), updatedAt: iso('2026-05-03') },
  { id: 'p-7', fullName: 'Ece Turan', email: 'ece.turan@mail.com', phone: '5551112239', active: true, createdAt: iso('2026-05-04'), updatedAt: iso('2026-05-04') },
  { id: 'p-8', fullName: 'Onur Polat', email: 'onur.polat@mail.com', phone: '5551112240', active: true, createdAt: iso('2026-05-04'), updatedAt: iso('2026-05-04') },
  { id: 'p-9', fullName: 'Gizem Arslan', email: 'gizem.arslan@mail.com', phone: '5551112241', active: false, createdAt: iso('2026-05-04'), updatedAt: iso('2026-05-05') },
  { id: 'p-10', fullName: 'Tolga Er', email: 'tolga.er@mail.com', phone: '5551112242', active: true, createdAt: iso('2026-05-05'), updatedAt: iso('2026-05-05') },
];
export const SEED_COURSES: Course[] = [
  {
    id: 'c-1',
    title: 'Angular ile Modern Frontend Geliştirme',
    description: 'Standalone component, Signals ve Reactive Forms ile uçtan uca frontend eğitimi.',
    category: 'Yazılım',
    instructorId: 'ins-1',
    status: CourseStatus.Yayinda,
    startDate: iso('2026-06-01'),
    endDate: iso('2026-07-25'),
    capacity: 25,
    passingScore: 60,
    minAttendanceRate: 70,
    tags: ['angular', 'frontend', 'typescript'],
    createdAt: iso('2026-05-10'),
    updatedAt: iso('2026-05-15'),
    subCategory: 'Web Geliştirme',
    learningOutcomes: [
      'Standalone component mimarisiyle Angular uygulaması kurabilme',
      'Signals ile reaktif state yönetimi yapabilme',
      'Reactive Forms ve custom validator yazabilme',
      'RxJS ile asenkron veri akışlarını yönetebilme',
    ],
    requiredTools: ['Dizüstü bilgisayar (8 GB+ RAM)', 'Node.js 18+', 'VS Code veya benzeri bir editör'],
    faqs: [
      {
        question: 'Kurs sonunda sertifika veriliyor mu?',
        answer: 'Evet, katılım oranınız ve sınav sonucunuz yeterliyse kurs sonunda sertifikanız otomatik oluşturulur.',
      },
      {
        question: 'Önceden Angular bilgim olması gerekiyor mu?',
        answer: 'Hayır, temel HTML/CSS/JavaScript bilgisi yeterlidir; Angular\'a sıfırdan başlanır.',
      },
    ],
  },
  {
    id: 'c-2',
    title: 'PostgreSQL ile Veritabanı Tasarımı',
    description: 'İlişkisel veri modelleme, indeksleme ve performans optimizasyonu.',
    category: 'Yazılım',
    instructorId: 'ins-2',
    status: CourseStatus.Yayinda,
    startDate: iso('2026-06-05'),
    endDate: iso('2026-06-25'),
    capacity: 20,
    passingScore: 65,
    minAttendanceRate: 75,
    tags: ['veritabani', 'sql'],
    createdAt: iso('2026-05-11'),
    updatedAt: iso('2026-05-16'),
    subCategory: 'Veritabanı',
    learningOutcomes: [
      'İlişkisel veri modeli tasarlayıp normalizasyon uygulayabilme',
      'Performanslı sorgular için doğru indeksleme stratejisi seçebilme',
      'Sorgu planlarını okuyup performans darboğazlarını tespit edebilme',
    ],
    requiredTools: ['Dizüstü bilgisayar', 'PostgreSQL 15+', 'pgAdmin veya DBeaver'],
    faqs: [
      {
        question: 'Uygulamalı alıştırmalar için örnek veri seti sağlanıyor mu?',
        answer: 'Evet, kurs başlangıcında örnek bir veri seti ve kurulum betiği paylaşılır.',
      },
    ],
  },
  {
    id: 'c-3',
    title: 'Çevik Proje Yönetimi Temelleri',
    description: 'Scrum ve Kanban çerçeveleriyle takım yönetimi ve teslimat pratiği.',
    category: 'Yönetim',
    instructorId: 'ins-3',
    status: CourseStatus.Taslak,
    startDate: iso('2026-07-01'),
    endDate: iso('2026-07-20'),
    capacity: 30,
    passingScore: 50,
    minAttendanceRate: 60,
    tags: ['scrum', 'kanban', 'yonetim'],
    createdAt: iso('2026-05-20'),
    updatedAt: iso('2026-05-20'),
     subCategory: 'Proje Yönetimi',
    learningOutcomes: [
      'Scrum ve Kanban çerçevelerinin farklarını ayırt edebilme',
      'Bir sprint planlaması yürütebilme',
      'Takım performansını izleyecek metrikleri kurgulayabilme',
    ],
    requiredTools: ['Dizüstü bilgisayar', 'Bir görev takip aracı (Jira/Trello vb.) hesabı'],
    faqs: [],
  },
  {
    id: 'c-4',
    title: '2025 Kış Dönemi Excel Eğitimi',
    description: 'İleri seviye Excel formülleri ve raporlama teknikleri.',
    category: 'Ofis Yazılımları',
    instructorId: 'ins-2',
    status: CourseStatus.Arsivlendi,
    startDate: iso('2025-12-01'),
    endDate: iso('2025-12-20'),
    capacity: 20,
    passingScore: 55,
    minAttendanceRate: 65,
    tags: ['excel', 'raporlama'],
    createdAt: iso('2025-11-15'),
    updatedAt: iso('2025-12-21'),
    subCategory: 'Ofis Araçları',
  },
  {
    id: 'c-5',
    title: 'TypeScript ile Tip Güvenli Geliştirme',
    description: 'Generic tipler, utility type\'lar ve büyük projelerde tip güvenliği pratikleri.',
    category: 'Yazılım',
    instructorId: 'ins-1',
    status: CourseStatus.Yayinda,
    startDate: iso('2026-08-03'),
    endDate: iso('2026-08-28'),
    capacity: 22,
    passingScore: 60,
    minAttendanceRate: 70,
    tags: ['typescript', 'frontend'],
    createdAt: iso('2026-07-01'),
    updatedAt: iso('2026-07-01'),
    subCategory: 'Web Geliştirme',
    learningOutcomes: [
      'Generic tiplerle yeniden kullanılabilir yapılar tasarlayabilme',
      'Utility type\'lar ile mevcut tipleri türetebilme',
      'Sıkı (strict) tip kontrolüyle çalışan bir proje kurabilme',
    ],
    requiredTools: ['Dizüstü bilgisayar', 'Node.js 18+', 'VS Code veya benzeri bir editör'],
    faqs: [],
  },
  {
    id: 'c-6',
    title: 'Docker ve Konteyner Teknolojilerine Giriş',
    description: 'Uygulamaları konteynerleştirme, image/volume yönetimi ve docker-compose ile ortam kurma.',
    category: 'Yazılım',
    instructorId: 'ins-2',
    status: CourseStatus.Yayinda,
    startDate: iso('2026-08-10'),
    endDate: iso('2026-08-24'),
    capacity: 18,
    passingScore: 60,
    minAttendanceRate: 70,
    tags: ['docker', 'devops'],
    createdAt: iso('2026-07-02'),
    updatedAt: iso('2026-07-02'),
    subCategory: 'DevOps',
    learningOutcomes: [
      'Bir uygulamayı Docker image\'ına dönüştürebilme',
      'docker-compose ile çok servisli bir ortam ayağa kaldırabilme',
    ],
    requiredTools: ['Dizüstü bilgisayar', 'Docker Desktop'],
    faqs: [],
  },
  {
    id: 'c-7',
    title: 'Takım Liderliği ve Etkili İletişim',
    description: 'Takım içi geri bildirim, çatışma yönetimi ve toplantı fasilitasyonu üzerine uygulamalı atölye.',
    category: 'Yönetim',
    instructorId: 'ins-3',
    status: CourseStatus.Taslak,
    startDate: iso('2026-09-01'),
    endDate: iso('2026-09-15'),
    capacity: 24,
    passingScore: 50,
    minAttendanceRate: 60,
    tags: ['liderlik', 'iletisim'],
    createdAt: iso('2026-07-03'),
    updatedAt: iso('2026-07-03'),
    subCategory: 'Proje Yönetimi',
    learningOutcomes: [
      'Yapıcı geri bildirim verebilme',
      'Takım içi çatışmaları yapıcı şekilde yönetebilme',
    ],
    requiredTools: ['Dizüstü bilgisayar'],
    faqs: [],
  },
];

export const SEED_MODULES: CourseModule[] = [
  { id: 'm-1', courseId: 'c-1', title: 'Standalone Component Temelleri', description: "NgModule'siz mimariye giriş.", order: 1, durationMinutes: 90, status: ModuleStatus.Yayinda, lessonDate: iso('2026-06-02'), createdAt: iso('2026-05-12'), updatedAt: iso('2026-05-12') },
  { id: 'm-2', courseId: 'c-1', title: 'Signals ve Reaktif State', description: 'Signal tabanlı state yönetimi.', order: 2, durationMinutes: 120, status: ModuleStatus.Yayinda, lessonDate: iso('2026-06-09'), createdAt: iso('2026-05-12'), updatedAt: iso('2026-05-12') },
  { id: 'm-3', courseId: 'c-1', title: 'Reactive Forms ve Validasyon', description: 'Form kontrolleri ve custom validator yazımı.', order: 3, durationMinutes: 100, status: ModuleStatus.Yayinda, lessonDate: iso('2026-06-16'), createdAt: iso('2026-05-13'), updatedAt: iso('2026-05-13') },
  { id: 'm-4', courseId: 'c-2', title: 'İlişkisel Veri Modelleme', description: 'Normalizasyon ve ilişki tasarımı.', order: 1, durationMinutes: 100, status: ModuleStatus.Yayinda, lessonDate: iso('2026-06-06'), createdAt: iso('2026-05-14'), updatedAt: iso('2026-05-14') },
  { id: 'm-5', courseId: 'c-2', title: 'İndeksleme ve Performans', description: 'Sorgu planı ve indeks stratejileri.', order: 2, durationMinutes: 110, status: ModuleStatus.Yayinda, lessonDate: iso('2026-06-13'), createdAt: iso('2026-05-14'), updatedAt: iso('2026-05-14') },
  { id: 'm-6', courseId: 'c-3', title: 'Scrum Çerçevesi', description: 'Roller, olaylar ve artefaktlar.', order: 1, durationMinutes: 80, status: ModuleStatus.Taslak, lessonDate: iso('2026-07-08'), createdAt: iso('2026-05-21'), updatedAt: iso('2026-05-21') },
  { id: 'm-7', courseId: 'c-1', title: 'Test Otomasyonu ve Proje Sunumu', description: 'Uçtan uca test yazımı ve final proje sunumları.', order: 4, durationMinutes: 90, status: ModuleStatus.Yayinda, lessonDate: iso('2026-07-21'), createdAt: iso('2026-06-20'), updatedAt: iso('2026-06-20') },
  { id: 'm-8', courseId: 'c-5', title: 'Generic Tipler ve Kısıtlar', description: 'Generic fonksiyon ve sınıflarla yeniden kullanılabilir yapılar.', order: 1, durationMinutes: 90, status: ModuleStatus.Yayinda, lessonDate: iso('2026-08-04'), createdAt: iso('2026-07-01'), updatedAt: iso('2026-07-01') },
  { id: 'm-9', courseId: 'c-5', title: 'Utility Type\'lar', description: 'Partial, Pick, Omit ve özel utility type üretimi.', order: 2, durationMinutes: 90, status: ModuleStatus.Yayinda, lessonDate: iso('2026-08-11'), createdAt: iso('2026-07-01'), updatedAt: iso('2026-07-01') },
  { id: 'm-10', courseId: 'c-6', title: 'Image ve Container Temelleri', description: 'Dockerfile yazımı ve image katmanları.', order: 1, durationMinutes: 100, status: ModuleStatus.Yayinda, lessonDate: iso('2026-08-11'), createdAt: iso('2026-07-02'), updatedAt: iso('2026-07-02') },
  { id: 'm-11', courseId: 'c-6', title: 'docker-compose ile Çoklu Servis', description: 'Birden fazla servisi tek ortamda çalıştırma.', order: 2, durationMinutes: 100, status: ModuleStatus.Yayinda, lessonDate: iso('2026-08-18'), createdAt: iso('2026-07-02'), updatedAt: iso('2026-07-02') },
  { id: 'm-12', courseId: 'c-7', title: 'Geri Bildirim Teknikleri', description: 'Yapıcı geri bildirim çerçeveleri ve uygulamalı örnekler.', order: 1, durationMinutes: 80, status: ModuleStatus.Taslak, lessonDate: iso('2026-09-02'), createdAt: iso('2026-07-03'), updatedAt: iso('2026-07-03') },
];
export const SEED_LESSONS: Lesson[] = [
  { id: 'l-1', moduleId: 'm-1', title: 'Standalone Component Nedir?', contentType: 'VIDEO', contentUrl: 'https://videos.akademi.com/standalone-giris', order: 1, durationMinutes: 25, createdAt: iso('2026-05-12'), updatedAt: iso('2026-05-12') },
  { id: 'l-2', moduleId: 'm-1', title: 'Bootstrap ve Routing Kurulumu', contentType: 'VIDEO', contentUrl: 'https://videos.akademi.com/standalone-routing', order: 2, durationMinutes: 30, createdAt: iso('2026-05-12'), updatedAt: iso('2026-05-12') },
  { id: 'l-3', moduleId: 'm-1', title: 'Standalone Mimari Kaynak Dokümanı', contentType: 'DOKUMAN', contentUrl: 'https://dokuman.akademi.com/standalone-mimari.pdf', order: 3, durationMinutes: 15, createdAt: iso('2026-05-12'), updatedAt: iso('2026-05-12') },
  { id: 'l-4', moduleId: 'm-2', title: 'Signal Temelleri', contentType: 'VIDEO', contentUrl: 'https://videos.akademi.com/signal-temelleri', order: 1, durationMinutes: 35, createdAt: iso('2026-05-12'), updatedAt: iso('2026-05-12') },
  { id: 'l-5', moduleId: 'm-2', title: 'Computed ve Effect ile Canlı Atölye', contentType: 'CANLI_OTURUM', contentUrl: 'https://meet.akademi.com/signal-atolye', order: 2, durationMinutes: 60, createdAt: iso('2026-05-12'), updatedAt: iso('2026-05-12') },
  { id: 'l-6', moduleId: 'm-4', title: 'Normalizasyon Kuralları', contentType: 'DOKUMAN', contentUrl: 'https://dokuman.akademi.com/normalizasyon.pdf', order: 1, durationMinutes: 20, createdAt: iso('2026-05-14'), updatedAt: iso('2026-05-14') },
  { id: 'l-7', moduleId: 'm-4', title: 'İlişki Tasarımı Örnek Vaka', contentType: 'VIDEO', contentUrl: 'https://videos.akademi.com/iliski-tasarimi', order: 2, durationMinutes: 28, createdAt: iso('2026-05-14'), updatedAt: iso('2026-05-14') },
];

export const SEED_MODULE_CHANGE_REQUESTS: ModuleChangeRequest[] = [
  {
    id: 'mcr-1',
    courseId: 'c-1',
    moduleId: 'm-2',
    changeType: ModuleChangeType.Guncelleme,
    proposedData: {
      courseId: 'c-1',
      title: 'Signals ve Reaktif State (Genişletilmiş)',
      description: 'Signal tabanlı state yönetimi — computed ve effect örnekleri eklendi.',
      order: 2,
      durationMinutes: 150,
      status: ModuleStatus.Yayinda,
      lessonDate: iso('2026-06-09'),
    },
    previousData: {
      courseId: 'c-1',
      title: 'Signals ve Reaktif State',
      description: 'Signal tabanlı state yönetimi.',
      order: 2,
      durationMinutes: 120,
      status: ModuleStatus.Yayinda,
      lessonDate: iso('2026-06-09'),
    },
    requestedByInstructorId: 'ins-1',
    status: ModuleChangeRequestStatus.Beklemede,
    createdAt: iso('2026-07-15'),
    updatedAt: iso('2026-07-15'),
  },
];

export const SEED_EXAMS: Exam[] = [
  { id: 'e-1', courseId: 'c-1', title: 'Angular Temel Değerlendirme Sınavı', status: ExamStatus.Yayinda, durationMinutes: 40, examDate: iso('2026-07-20'), questionIds: ['q-1', 'q-2', 'q-3', 'q-4', 'q-5'], createdAt: iso('2026-05-16'), updatedAt: iso('2026-05-16') },
  { id: 'e-2', courseId: 'c-2', title: 'PostgreSQL Ara Sınav', status: ExamStatus.Yayinda, durationMinutes: 35, examDate: iso('2026-08-05'), questionIds: ['q-6', 'q-7', 'q-8'], createdAt: iso('2026-05-17'), updatedAt: iso('2026-05-17') },
  { id: 'e-3', courseId: 'c-3', title: 'Scrum Farkındalık Sınavı (Taslak)', status: ExamStatus.Taslak, durationMinutes: 20, examDate: iso('2026-07-25'), questionIds: ['q-9', 'q-10'], createdAt: iso('2026-05-22'), updatedAt: iso('2026-05-22') },
  { id: 'e-4', courseId: 'c-4', title: 'Excel Final Değerlendirmesi', status: ExamStatus.Kapandi, durationMinutes: 30, examDate: iso('2025-12-15'), questionIds: ['q-11', 'q-12'], createdAt: iso('2025-11-25'), updatedAt: iso('2025-12-20') },
];

export const SEED_QUESTIONS: Question[] = [
  { id: 'q-1', examId: 'e-1', type: QuestionType.CoktanSecmeli, text: 'Standalone component tanımlamak için hangi özellik kullanılır?', options: [{ id: 'o-1', text: 'standalone: true' }, { id: 'o-2', text: 'module: none' }, { id: 'o-3', text: 'lazy: true' }], correctOptionId: 'o-1', points: 20, status: QuestionStatus.Aktif, createdAt: iso('2026-05-16'), updatedAt: iso('2026-05-16') },
  { id: 'q-2', examId: 'e-1', type: QuestionType.DogruYanlis, text: "Signals, RxJS Observable'ların yerine geçer ve tüm asenkron stream'leri kapsar.", options: [{ id: 'o-1', text: 'Doğru' }, { id: 'o-2', text: 'Yanlış' }], correctOptionId: 'o-2', points: 20, status: QuestionStatus.Aktif, createdAt: iso('2026-05-16'), updatedAt: iso('2026-05-16') },
  { id: 'q-3', examId: 'e-1', type: QuestionType.CoktanSecmeli, text: "Reactive Forms'ta bir kontrolün geçerliliğini kontrol etmek için hangisi kullanılır?", options: [{ id: 'o-1', text: 'control.valid' }, { id: 'o-2', text: 'control.html' }, { id: 'o-3', text: 'control.render' }], correctOptionId: 'o-1', points: 20, status: QuestionStatus.Aktif, createdAt: iso('2026-05-16'), updatedAt: iso('2026-05-16') },
  { id: 'q-4', examId: 'e-1', type: QuestionType.CoktanSecmeli, text: 'Route guard hangi arayüzü implemente edebilir?', options: [{ id: 'o-1', text: 'CanActivateFn' }, { id: 'o-2', text: 'CanRenderFn' }, { id: 'o-3', text: 'CanStyleFn' }], correctOptionId: 'o-1', points: 20, status: QuestionStatus.Aktif, createdAt: iso('2026-05-16'), updatedAt: iso('2026-05-16') },
  { id: 'q-5', examId: 'e-1', type: QuestionType.DogruYanlis, text: 'Component içinde yoğun iş kuralı yazmak feature-based mimaride önerilen bir yaklaşımdır.', options: [{ id: 'o-1', text: 'Doğru' }, { id: 'o-2', text: 'Yanlış' }], correctOptionId: 'o-2', points: 20, status: QuestionStatus.Aktif, createdAt: iso('2026-05-16'), updatedAt: iso('2026-05-16') },
  { id: 'q-6', examId: 'e-2', type: QuestionType.CoktanSecmeli, text: 'Bir tabloda sorgu performansını artırmak için ilk tercih ne olmalıdır?', options: [{ id: 'o-1', text: 'İndeks eklemek' }, { id: 'o-2', text: 'Tabloyu silmek' }, { id: 'o-3', text: 'Sütun sayısını artırmak' }], correctOptionId: 'o-1', points: 34, status: QuestionStatus.Aktif, createdAt: iso('2026-05-17'), updatedAt: iso('2026-05-17') },
  { id: 'q-7', examId: 'e-2', type: QuestionType.DogruYanlis, text: 'Normalizasyon veri tekrarını azaltmayı amaçlar.', options: [{ id: 'o-1', text: 'Doğru' }, { id: 'o-2', text: 'Yanlış' }], correctOptionId: 'o-1', points: 33, status: QuestionStatus.Aktif, createdAt: iso('2026-05-17'), updatedAt: iso('2026-05-17') },
  { id: 'q-8', examId: 'e-2', type: QuestionType.CoktanSecmeli, text: 'Bir yabancı anahtar (foreign key) ne amaçla kullanılır?', options: [{ id: 'o-1', text: 'Tablolar arası ilişki kurmak' }, { id: 'o-2', text: 'Sütunu gizlemek' }, { id: 'o-3', text: 'Veriyi sıkıştırmak' }], correctOptionId: 'o-1', points: 33, status: QuestionStatus.Aktif, createdAt: iso('2026-05-17'), updatedAt: iso('2026-05-17') },
  { id: 'q-9', examId: 'e-3', type: QuestionType.DogruYanlis, text: 'Scrum\'da sprint süresi genellikle 1-4 hafta arasındadır.', options: [{ id: 'o-1', text: 'Doğru' }, { id: 'o-2', text: 'Yanlış' }], correctOptionId: 'o-1', points: 50, status: QuestionStatus.Aktif, createdAt: iso('2026-05-22'), updatedAt: iso('2026-05-22') },
  { id: 'q-10', examId: 'e-3', type: QuestionType.CoktanSecmeli, text: 'Scrum\'da günlük senkronizasyon toplantısının adı nedir?', options: [{ id: 'o-1', text: 'Daily Scrum' }, { id: 'o-2', text: 'Sprint Review' }, { id: 'o-3', text: 'Retrospektif' }], correctOptionId: 'o-1', points: 50, status: QuestionStatus.Aktif, createdAt: iso('2026-05-22'), updatedAt: iso('2026-05-22') },
  { id: 'q-11', examId: 'e-4', type: QuestionType.CoktanSecmeli, text: 'Bir hücre aralığının toplamını almak için hangi fonksiyon kullanılır?', options: [{ id: 'o-1', text: 'TOPLA()' }, { id: 'o-2', text: 'ORTALAMA()' }, { id: 'o-3', text: 'BUL()' }], correctOptionId: 'o-1', points: 50, status: QuestionStatus.Aktif, createdAt: iso('2025-11-25'), updatedAt: iso('2025-11-25') },
  { id: 'q-12', examId: 'e-4', type: QuestionType.DogruYanlis, text: 'Pivot tablo, ham veriyi özetlemek için kullanılır.', options: [{ id: 'o-1', text: 'Doğru' }, { id: 'o-2', text: 'Yanlış' }], correctOptionId: 'o-1', points: 50, status: QuestionStatus.Aktif, createdAt: iso('2025-11-25'), updatedAt: iso('2025-11-25') },
];
export const SEED_ENROLLMENTS: Enrollment[] = [
  { id: 'en-1', courseId: 'c-1', participantId: 'p-1', status: EnrollmentStatus.Aktif, enrolledAt: iso('2026-05-25'), createdAt: iso('2026-05-25'), updatedAt: iso('2026-05-25') },
  { id: 'en-2', courseId: 'c-1', participantId: 'p-2', status: EnrollmentStatus.Aktif, enrolledAt: iso('2026-05-25'), createdAt: iso('2026-05-25'), updatedAt: iso('2026-05-25') },
  { id: 'en-3', courseId: 'c-1', participantId: 'p-3', status: EnrollmentStatus.Tamamlandi, enrolledAt: iso('2026-05-20'), createdAt: iso('2026-05-20'), updatedAt: iso('2026-06-30') },
  { id: 'en-4', courseId: 'c-1', participantId: 'p-4', status: EnrollmentStatus.IptalEdildi, enrolledAt: iso('2026-05-22'), cancelledAt: iso('2026-05-28'), cancelReason: 'Kişisel sebepler', createdAt: iso('2026-05-22'), updatedAt: iso('2026-05-28') },
  { id: 'en-5', courseId: 'c-2', participantId: 'p-1', status: EnrollmentStatus.Aktif, enrolledAt: iso('2026-05-26'), createdAt: iso('2026-05-26'), updatedAt: iso('2026-05-26') },
  { id: 'en-6', courseId: 'c-2', participantId: 'p-5', status: EnrollmentStatus.Aktif, enrolledAt: iso('2026-05-26'), createdAt: iso('2026-05-26'), updatedAt: iso('2026-05-26') },
  { id: 'en-7', courseId: 'c-2', participantId: 'p-6', status: EnrollmentStatus.Tamamlandi, enrolledAt: iso('2026-05-15'), createdAt: iso('2026-05-15'), updatedAt: iso('2026-06-25') },
  { id: 'en-8', courseId: 'c-4', participantId: 'p-7', status: EnrollmentStatus.Tamamlandi, enrolledAt: iso('2025-11-20'), createdAt: iso('2025-11-20'), updatedAt: iso('2025-12-20') },
];

export const SEED_EXAM_RESULTS: ExamResult[] = [
  { id: 'r-1', examId: 'e-1', courseId: 'c-1', participantId: 'p-3', answers: [{ questionId: 'q-1', selectedOptionId: 'o-1' }, { questionId: 'q-2', selectedOptionId: 'o-2' }, { questionId: 'q-3', selectedOptionId: 'o-1' }, { questionId: 'q-4', selectedOptionId: 'o-1' }, { questionId: 'q-5', selectedOptionId: 'o-1' }], correctCount: 4, wrongCount: 1, netScore: 80, passed: true, completedAt: iso('2026-06-28'), createdAt: iso('2026-06-28'), updatedAt: iso('2026-06-28') },
  { id: 'r-2', examId: 'e-2', courseId: 'c-2', participantId: 'p-6', answers: [{ questionId: 'q-6', selectedOptionId: 'o-3' }, { questionId: 'q-7', selectedOptionId: 'o-1' }, { questionId: 'q-8', selectedOptionId: 'o-1' }], correctCount: 2, wrongCount: 1, netScore: 66, passed: true, completedAt: iso('2026-06-24'), createdAt: iso('2026-06-24'), updatedAt: iso('2026-06-24') },
  { id: 'r-3', examId: 'e-4', courseId: 'c-4', participantId: 'p-7', answers: [{ questionId: 'q-11', selectedOptionId: 'o-1' }, { questionId: 'q-12', selectedOptionId: 'o-1' }], correctCount: 2, wrongCount: 0, netScore: 100, passed: true, completedAt: iso('2025-12-19'), createdAt: iso('2025-12-19'), updatedAt: iso('2025-12-19') },
  { id: 'r-4', examId: 'e-1', courseId: 'c-1', participantId: 'p-1', answers: [{ questionId: 'q-1', selectedOptionId: 'o-2' }, { questionId: 'q-2', selectedOptionId: 'o-1' }, { questionId: 'q-3', selectedOptionId: 'o-1' }, { questionId: 'q-4', selectedOptionId: 'o-1' }, { questionId: 'q-5', selectedOptionId: 'o-2' }], correctCount: 2, wrongCount: 3, netScore: 40, passed: false, completedAt: iso('2026-07-02'), createdAt: iso('2026-07-02'), updatedAt: iso('2026-07-02') },
  { id: 'r-5', examId: 'e-2', courseId: 'c-2', participantId: 'p-5', answers: [{ questionId: 'q-6', selectedOptionId: 'o-1' }, { questionId: 'q-7', selectedOptionId: 'o-1' }, { questionId: 'q-8', selectedOptionId: 'o-1' }], correctCount: 3, wrongCount: 0, netScore: 100, passed: true, completedAt: iso('2026-06-27'), createdAt: iso('2026-06-27'), updatedAt: iso('2026-06-27') },
];

export const SEED_ATTENDANCE: AttendanceRecord[] = [
  { id: 'a-1', courseId: 'c-1', moduleId: 'm-1', participantId: 'p-3', status: AttendanceStatus.Katildi, recordedAt: iso('2026-06-02'), createdAt: iso('2026-06-02'), updatedAt: iso('2026-06-02') },
  { id: 'a-2', courseId: 'c-1', moduleId: 'm-2', participantId: 'p-3', status: AttendanceStatus.Katildi, recordedAt: iso('2026-06-09'), createdAt: iso('2026-06-09'), updatedAt: iso('2026-06-09') },
  { id: 'a-3', courseId: 'c-1', moduleId: 'm-3', participantId: 'p-3', status: AttendanceStatus.Mazeretli, recordedAt: iso('2026-06-16'), createdAt: iso('2026-06-16'), updatedAt: iso('2026-06-16') },
  { id: 'a-4', courseId: 'c-2', moduleId: 'm-4', participantId: 'p-6', status: AttendanceStatus.Katildi, recordedAt: iso('2026-06-06'), createdAt: iso('2026-06-06'), updatedAt: iso('2026-06-06') },
  { id: 'a-5', courseId: 'c-2', moduleId: 'm-5', participantId: 'p-6', status: AttendanceStatus.Katildi, recordedAt: iso('2026-06-13'), createdAt: iso('2026-06-13'), updatedAt: iso('2026-06-13') },
];

export const SEED_CERTIFICATE_ELIGIBILITY: CertificateEligibility[] = [
  { id: 'ce-1', courseId: 'c-1', participantId: 'p-3', attendanceRate: 85, examPassed: true, status: CertificateStatus.Uretildi, issuedAt: iso('2026-06-30'), createdAt: iso('2026-06-29'), updatedAt: iso('2026-06-30') },
  { id: 'ce-2', courseId: 'c-2', participantId: 'p-6', attendanceRate: 90, examPassed: true, status: CertificateStatus.Uretildi, issuedAt: iso('2026-06-25'), createdAt: iso('2026-06-24'), updatedAt: iso('2026-06-25') },
  { id: 'ce-3', courseId: 'c-4', participantId: 'p-7', attendanceRate: 55, examPassed: false, status: CertificateStatus.UygunDegil, createdAt: iso('2025-12-20'), updatedAt: iso('2025-12-20') },
];

export const SEED_AUDIT_LOG: AuditLogEntry[] = [
  { id: 'al-1', entityType: AuditEntityType.Enrollment, entityId: 'en-4', actionType: AuditActionType.Iptal, performedByRole: UserRole.EgitimYoneticisi, performedByName: 'Elif Demirtaş', description: 'Ayşe Yılmaz için Angular kursu kaydı iptal edildi.', oldValue: { status: EnrollmentStatus.Aktif }, newValue: { status: EnrollmentStatus.IptalEdildi }, occurredAt: iso('2026-05-28'), createdAt: iso('2026-05-28'), updatedAt: iso('2026-05-28') },
  { id: 'al-2', entityType: AuditEntityType.ExamResult, entityId: 'r-1', actionType: AuditActionType.Olusturma, performedByRole: UserRole.Egitmen, performedByName: 'Elif Demirtaş', description: 'Mehmet Çelik için sınav sonucu hesaplandı (Net: 80).', newValue: { netScore: 80, passed: true }, occurredAt: iso('2026-06-28'), createdAt: iso('2026-06-28'), updatedAt: iso('2026-06-28') },
  { id: 'al-3', entityType: AuditEntityType.CertificateEligibility, entityId: 'ce-1', actionType: AuditActionType.DurumDegisikligi, performedByRole: UserRole.EgitimYoneticisi, performedByName: 'Elif Demirtaş', description: 'Mehmet Çelik için sertifika üretildi.', oldValue: { status: CertificateStatus.Uygun }, newValue: { status: CertificateStatus.Uretildi }, occurredAt: iso('2026-06-30'), createdAt: iso('2026-06-30'), updatedAt: iso('2026-06-30') },
  { id: 'al-4', entityType: AuditEntityType.Enrollment, entityId: 'en-1', actionType: AuditActionType.Olusturma, performedByRole: UserRole.EgitimYoneticisi, performedByName: 'Elif Demirtaş', description: 'Ahmet Kaya, Angular kursuna kaydedildi.', newValue: { status: EnrollmentStatus.Aktif }, occurredAt: iso('2026-05-25'), createdAt: iso('2026-05-25'), updatedAt: iso('2026-05-25') },
  { id: 'al-5', entityType: AuditEntityType.CourseModule, entityId: 'm-7', actionType: AuditActionType.DurumDegisikligi, performedByRole: UserRole.Egitmen, performedByName: 'Elif Demirtaş', description: 'Test Otomasyonu ve Proje Sunumu modülü yayına alındı.', oldValue: { status: ModuleStatus.Taslak }, newValue: { status: ModuleStatus.Yayinda }, occurredAt: iso('2026-06-20'), createdAt: iso('2026-06-20'), updatedAt: iso('2026-06-20') },
  { id: 'al-6', entityType: AuditEntityType.ExamResult, entityId: 'r-2', actionType: AuditActionType.Olusturma, performedByRole: UserRole.Egitmen, performedByName: 'Kaan Yıldırım', description: 'Deniz Aksoy için sınav sonucu hesaplandı (Net: 66).', newValue: { netScore: 66, passed: true }, occurredAt: iso('2026-06-24'), createdAt: iso('2026-06-24'), updatedAt: iso('2026-06-24') },
  { id: 'al-7', entityType: AuditEntityType.CertificateEligibility, entityId: 'ce-3', actionType: AuditActionType.DurumDegisikligi, performedByRole: UserRole.EgitimYoneticisi, performedByName: 'Elif Demirtaş', description: 'Ece Turan için sertifika uygunluk şartları sağlanmadı (katılım oranı yetersiz).', oldValue: { status: CertificateStatus.Uygun }, newValue: { status: CertificateStatus.UygunDegil }, occurredAt: iso('2025-12-20'), createdAt: iso('2025-12-20'), updatedAt: iso('2025-12-20') },
];