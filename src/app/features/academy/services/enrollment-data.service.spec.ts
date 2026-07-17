import { TestBed } from '@angular/core/testing';
import { EnrollmentDataService } from './enrollment-data.service';
import { CourseDataService } from './course-data.service';
import { StorageService } from '../../../core/services/storage.service';
import { CourseStatus, EnrollmentStatus } from '../../../core/models/enums';

/**
 * Gerçek localStorage yerine test izolasyonu sağlayan bellek-içi sahte depo.
 * JSON round-trip kullanır — tıpkı gerçek StorageService gibi — aksi halde
 * MockApiService.update() seed verisinin (modül seviyesinde paylaşılan) orijinal
 * dizi referansını mutasyona uğratır ve testler birbirini kirletir.
 */
class FakeStorageService {
  private readonly store = new Map<string, string>();

  get<T>(key: string): T | null {
    const raw = this.store.get(key);
    return raw === undefined ? null : (JSON.parse(raw) as T);
  }

  set<T>(key: string, value: T): void {
    this.store.set(key, JSON.stringify(value));
  }

  remove(key: string): void {
    this.store.delete(key);
  }

  has(key: string): boolean {
    return this.store.has(key);
  }
}

describe('EnrollmentDataService', () => {
  let service: EnrollmentDataService;
  let courseData: CourseDataService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: StorageService, useClass: FakeStorageService }],
    });
    service = TestBed.inject(EnrollmentDataService);
    courseData = TestBed.inject(CourseDataService);
  });

  /** Uygulama boş başladığından (bkz. MockApiService autoSeed=false), her test kendi kursunu oluşturur. */
  function createTestCourse(capacity = 25) {
    return courseData.create({
      title: 'Test Kursu',
      description: 'Test',
      category: 'Test',
      instructorId: 'ins-1',
      status: CourseStatus.Yayinda,
      startDate: '2026-01-01',
      endDate: '2026-01-10',
      capacity,
      passingScore: 50,
      minAttendanceRate: 50,
      tags: [],
    });
  }

  it('aynı katılımcı aynı kursa ikinci kez aktif kayıt oluşturamaz', (done) => {
    createTestCourse().subscribe((course) => {
      service.enroll({ courseId: course.id, participantId: 'p-test-1' }).subscribe(() => {
        service.enroll({ courseId: course.id, participantId: 'p-test-1' }).subscribe({
          next: () => fail('İkinci aktif kayıt oluşturulmamalıydı.'),
          error: (err: Error) => {
            expect(err.message).toContain('aktif bir kaydı var');
            done();
          },
        });
      });
    });
  });

  it('farklı katılımcılar aynı kursa aktif kayıt oluşturabilir', (done) => {
    createTestCourse().subscribe((course) => {
      service.enroll({ courseId: course.id, participantId: 'p-test-2' }).subscribe((first) => {
        expect(first.status).toBe(EnrollmentStatus.Aktif);

        service.enroll({ courseId: course.id, participantId: 'p-test-3' }).subscribe((second) => {
          expect(second.status).toBe(EnrollmentStatus.Aktif);
          done();
        });
      });
    });
  });

  it('kurs kontenjanı dolunca yeni aktif kayıt reddedilir', (done) => {
    // Kontenjan sınırını izole test edebilmek için kontenjanı 1 olan bir kurs oluşturulur.
    courseData
      .create({
        title: 'Kontenjan Testi Kursu',
        description: 'Test',
        category: 'Test',
        instructorId: 'ins-1',
        status: CourseStatus.Yayinda,
        startDate: '2026-01-01',
        endDate: '2026-01-10',
        capacity: 1,
        passingScore: 50,
        minAttendanceRate: 50,
        tags: [],
      })
      .subscribe((course) => {
        service.enroll({ courseId: course.id, participantId: 'p-test-4' }).subscribe(() => {
          service.enroll({ courseId: course.id, participantId: 'p-test-5' }).subscribe({
            next: () => fail('Kontenjan dolduğunda kayıt oluşturulmamalıydı.'),
            error: (err: Error) => {
              expect(err.message).toContain('kontenjanı doldu');
              done();
            },
          });
        });
      });
  });
});
