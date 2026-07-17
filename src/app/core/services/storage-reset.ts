import { StorageService } from './storage.service';

const RESET_FLAG_KEY = 'storage-reset-v3';

const KEYS_TO_RESET = [
  'courses',
  'course-modules',
  'lessons',
  'exams',
  'questions',
  'enrollments',
  'exam-results',
  'attendance-records',
  'certificate-eligibility',
  'module-change-requests',
  'audit-log',
  'instructors',
  'participants',
  'demo-data-loaded',
  'extra-demo-data-loaded',
  'content-data-reset-v1',
  'content-data-reset-v2',
];

/**
 * Artık kaldırılmış olan "boş başlangıç / Demo Verileri Yükle" özelliğinden
 * kalma tarayıcılarda, bu anahtarlar boş dizi olarak kayıtlı kalmış olabilir.
 * MockApiService.ensureSeeded() yalnızca anahtar HİÇ yoksa seed veriyi
 * yazdığından, bu boş kayıtları kendi başına düzeltmez. Bu fonksiyon
 * uygulama açılışında (APP_INITIALIZER, bkz. app.config.ts) bir kere
 * çalışır ve bu anahtarları siler; böylece her servis ilk erişimde kendi
 * tam seed verisiyle yeniden doldurulur.
 */
export function resetStorageToFullSeed(storage: StorageService): void {
  if (storage.has(RESET_FLAG_KEY)) {
    return;
  }
  KEYS_TO_RESET.forEach((key) => storage.remove(key));
  storage.set(RESET_FLAG_KEY, true);
}
