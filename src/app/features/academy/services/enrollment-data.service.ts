import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, switchMap, tap, throwError } from 'rxjs';
import { MockApiService } from '../../../core/services/mock-api.service';
import { StorageService } from '../../../core/services/storage.service';
import { AuditService } from '../../../core/services/audit.service';
import { NotificationCenterService } from '../../../core/services/notification-center.service';
import { CourseDataService } from './course-data.service';
import { SEED_ENROLLMENTS } from '../../../core/services/seed-data';
import { Enrollment, EnrollmentFormValue } from '../models';
import { AuditActionType, AuditEntityType, EnrollmentStatus, UserRole } from '../../../core/models/enums';

@Injectable({ providedIn: 'root' })
export class EnrollmentDataService extends MockApiService<Enrollment> {
  private readonly audit = inject(AuditService);
  private readonly notificationCenter = inject(NotificationCenterService);
  private readonly courseData = inject(CourseDataService);

  constructor(storage: StorageService) {
    super(storage, 'enrollments', SEED_ENROLLMENTS);
  }

  /**
   * İş kuralları:
   * 1) Aynı katılımcı + kurs için status=Aktif olan ikinci bir kayıt oluşturulamaz.
   * 2) Bir katılımcı, daha önce tamamladığı (Tamamlandı) bir kursa tekrar kaydolamaz.
   * 3) Kursun aktif kayıt sayısı, kursun kontenjanını (capacity) aşamaz.
   */
  enroll(input: EnrollmentFormValue): Observable<Enrollment> {
    return forkJoin({
      enrollments: this.getAll(),
      course: this.courseData.getById(input.courseId),
    }).pipe(
      switchMap(({ enrollments, course }) => {
        const hasActiveEnrollment = enrollments.some(
          (e) =>
            e.participantId === input.participantId &&
            e.courseId === input.courseId &&
            e.status === EnrollmentStatus.Aktif,
        );
        if (hasActiveEnrollment) {
          return throwError(
            () => new Error('Bu katılımcının bu kursta zaten aktif bir kaydı var.'),
          );
        }

        const hasCompletedEnrollment = enrollments.some(
          (e) =>
            e.participantId === input.participantId &&
            e.courseId === input.courseId &&
            e.status === EnrollmentStatus.Tamamlandi,
        );
        if (hasCompletedEnrollment) {
          return throwError(
            () => new Error('Bu katılımcı bu kursu daha önce tamamladı, tekrar kaydolamaz.'),
          );
        }

        const activeCount = enrollments.filter(
          (e) => e.courseId === input.courseId && e.status === EnrollmentStatus.Aktif,
        ).length;
        if (course && activeCount >= course.capacity) {
          return throwError(
            () => new Error(`Kurs kontenjanı doldu (${course.capacity} kişi).`),
          );
        }

        return this.create({
          ...input,
          status: EnrollmentStatus.Aktif,
          enrolledAt: new Date().toISOString(),
        });
      }),
      tap((enrollment) => {
        this.audit
          .log({
            entityType: AuditEntityType.Enrollment,
            entityId: enrollment.id,
            actionType: AuditActionType.Olusturma,
            performedByRole: UserRole.EgitimYoneticisi,
            performedByName: 'Sistem Kullanıcısı',
            description: `Katılımcı kursa kaydedildi (kurs: ${enrollment.courseId}).`,
            newValue: { status: enrollment.status },
          })
          .subscribe();

        this.notificationCenter.notify({
          recipientRole: UserRole.EgitimYoneticisi,
          entityType: AuditEntityType.Enrollment,
          entityId: enrollment.id,
          title: 'Yeni kayıt oluşturuldu',
          message: `Bir katılımcı kursa kaydedildi (kurs: ${enrollment.courseId}).`,
          link: '/katilimcilar',
        });
      }),
    );
  }

  /**
   * Katılımcının kurs kataloğundan "Kursa Katıl" ile gönderdiği talep — doğrudan
   * Aktif olmaz, Beklemede olarak kaydedilir ve Eğitim Yöneticisi'ne bildirim
   * gider. Kontenjan kontrolü burada değil, onay anında (approve()) yapılır —
   * talep sırasında kontenjan dolu olsa bile katılımcı sıraya girebilsin diye.
   */
  requestEnrollment(input: EnrollmentFormValue): Observable<Enrollment> {
    return this.getAll().pipe(
      switchMap((enrollments) => {
        const hasOpenRequestOrEnrollment = enrollments.some(
          (e) =>
            e.participantId === input.participantId &&
            e.courseId === input.courseId &&
            (e.status === EnrollmentStatus.Aktif || e.status === EnrollmentStatus.Beklemede),
        );
        if (hasOpenRequestOrEnrollment) {
          return throwError(
            () => new Error('Bu kursa zaten kayıtlısınız veya onay bekleyen bir talebiniz var.'),
          );
        }

        const hasCompletedEnrollment = enrollments.some(
          (e) =>
            e.participantId === input.participantId &&
            e.courseId === input.courseId &&
            e.status === EnrollmentStatus.Tamamlandi,
        );
        if (hasCompletedEnrollment) {
          return throwError(
            () => new Error('Bu kursu daha önce tamamladınız, tekrar katılım talebinde bulunamazsınız.'),
          );
        }

        return this.create({
          ...input,
          status: EnrollmentStatus.Beklemede,
          enrolledAt: new Date().toISOString(),
        });
      }),
      tap((enrollment) => {
        this.audit
          .log({
            entityType: AuditEntityType.Enrollment,
            entityId: enrollment.id,
            actionType: AuditActionType.Olusturma,
            performedByRole: UserRole.Katilimci,
            performedByName: 'Katılımcı',
            description: `Katılımcı kursa katılma talebinde bulundu (kurs: ${enrollment.courseId}).`,
            newValue: { status: enrollment.status },
          })
          .subscribe();

        this.notificationCenter.notify({
          recipientRole: UserRole.EgitimYoneticisi,
          entityType: AuditEntityType.Enrollment,
          entityId: enrollment.id,
          title: 'Yeni katılım talebi',
          message: `Bir katılımcı kursa katılmak istiyor (kurs: ${enrollment.courseId}).`,
          link: '/bekleyen-onaylar',
        });
      }),
    );
  }

  /**
   * Katılımcı, henüz karara bağlanmamış (Beklemede) kendi katılım talebini
   * geri çeker — yöneticinin onay/red vermesini beklemeye gerek yok.
   */
  withdraw(enrollment: Enrollment): Observable<void> {
    if (enrollment.status !== EnrollmentStatus.Beklemede) {
      return throwError(() => new Error('Sadece onay bekleyen bir talep geri çekilebilir.'));
    }

    return this.delete(enrollment.id).pipe(
      tap(() => {
        this.audit
          .log({
            entityType: AuditEntityType.Enrollment,
            entityId: enrollment.id,
            actionType: AuditActionType.Iptal,
            performedByRole: UserRole.Katilimci,
            performedByName: 'Katılımcı',
            description: `Katılımcı kendi katılım talebini geri çekti (kurs: ${enrollment.courseId}).`,
            oldValue: { status: EnrollmentStatus.Beklemede },
          })
          .subscribe();

        this.notificationCenter.notify({
          recipientRole: UserRole.EgitimYoneticisi,
          entityType: AuditEntityType.Enrollment,
          entityId: enrollment.id,
          title: 'Katılım talebi geri çekildi',
          message: `Bir katılımcı katılma talebini geri çekti (kurs: ${enrollment.courseId}).`,
          link: '/bekleyen-onaylar',
        });
      }),
    );
  }

  /** Beklemede bir katılım talebini onaylar — kontenjan kontrolü burada yapılır. */
  approve(id: string): Observable<Enrollment> {
    return this.getById(id).pipe(
      switchMap((enrollment) => {
        if (!enrollment) {
          return throwError(() => new Error('Talep bulunamadı.'));
        }
        if (enrollment.status !== EnrollmentStatus.Beklemede) {
          return throwError(() => new Error('Bu talep zaten karara bağlanmış.'));
        }

        return forkJoin({
          enrollments: this.getAll(),
          course: this.courseData.getById(enrollment.courseId),
        }).pipe(
          switchMap(({ enrollments, course }) => {
            const activeCount = enrollments.filter(
              (e) => e.courseId === enrollment.courseId && e.status === EnrollmentStatus.Aktif,
            ).length;
            if (course && activeCount >= course.capacity) {
              return throwError(() => new Error(`Kurs kontenjanı doldu (${course.capacity} kişi).`));
            }
            return this.update(enrollment.id, { status: EnrollmentStatus.Aktif });
          }),
        );
      }),
      tap((updated) => {
        this.audit
          .log({
            entityType: AuditEntityType.Enrollment,
            entityId: updated.id,
            actionType: AuditActionType.DurumDegisikligi,
            performedByRole: UserRole.EgitimYoneticisi,
            performedByName: 'Eğitim Yöneticisi',
            description: `Katılım talebi onaylandı (kurs: ${updated.courseId}).`,
            oldValue: { status: EnrollmentStatus.Beklemede },
            newValue: { status: EnrollmentStatus.Aktif },
          })
          .subscribe();

        this.notificationCenter.notify({
          recipientRole: UserRole.Katilimci,
          recipientId: updated.participantId,
          entityType: AuditEntityType.Enrollment,
          entityId: updated.id,
          title: 'Katılım talebiniz onaylandı',
          message: 'Kursa katılım talebiniz onaylandı, kurs artık "Kurslarım" listenizde.',
          link: '/kurslar?view=kurslarim',
        });
      }),
    );
  }

  /** Beklemede bir katılım talebini reddeder. */
  reject(id: string, reason: string): Observable<Enrollment> {
    return this.update(id, {
      status: EnrollmentStatus.IptalEdildi,
      cancelledAt: new Date().toISOString(),
      cancelReason: reason,
    }).pipe(
      tap((enrollment) => {
        this.audit
          .log({
            entityType: AuditEntityType.Enrollment,
            entityId: enrollment.id,
            actionType: AuditActionType.Iptal,
            performedByRole: UserRole.EgitimYoneticisi,
            performedByName: 'Eğitim Yöneticisi',
            description: `Katılım talebi reddedildi. Sebep: ${reason || 'belirtilmedi'}.`,
            oldValue: { status: EnrollmentStatus.Beklemede },
            newValue: { status: enrollment.status },
          })
          .subscribe();

        this.notificationCenter.notify({
          recipientRole: UserRole.Katilimci,
          recipientId: enrollment.participantId,
          entityType: AuditEntityType.Enrollment,
          entityId: enrollment.id,
          title: 'Katılım talebiniz reddedildi',
          message: `Kursa katılım talebiniz reddedildi.${reason ? ' Sebep: ' + reason : ''}`,
          link: '/kurslar',
        });
      }),
    );
  }

  /**
   * Bir kaydı kalıcı olarak siler (durum değiştirmeden, doğrudan kaldırır).
   * Sadece Eğitim Yöneticisi'nin kullanabileceği bir işlemdir (bkz. rol kontrolü
   * course-detail-page'de); silme durum geçişi olmadığı için cancel()'dan farklı
   * olarak MockApiService.delete()'i kullanır, ama iş kuralı 7 gereği yine de
   * audit log üretir.
   */
  remove(enrollment: Enrollment): Observable<void> {
    return this.delete(enrollment.id).pipe(
      tap(() => {
        this.audit
          .log({
            entityType: AuditEntityType.Enrollment,
            entityId: enrollment.id,
            actionType: AuditActionType.Iptal,
            performedByRole: UserRole.EgitimYoneticisi,
            performedByName: 'Sistem Kullanıcısı',
            description: `Kayıt kalıcı olarak silindi (kurs: ${enrollment.courseId}).`,
            oldValue: { status: enrollment.status },
          })
          .subscribe();

        this.notificationCenter.notify({
          recipientRole: UserRole.Katilimci,
          recipientId: enrollment.participantId,
          entityType: AuditEntityType.Enrollment,
          entityId: enrollment.id,
          title: 'Kaydınız silindi',
          message: `Kurs kaydınız silindi (kurs: ${enrollment.courseId}).`,
          link: '/kurslar',
        });
      }),
    );
  }

  cancel(id: string, reason: string): Observable<Enrollment> {
    return this.update(id, {
      status: EnrollmentStatus.IptalEdildi,
      cancelledAt: new Date().toISOString(),
      cancelReason: reason,
    }).pipe(
      tap((enrollment) => {
        this.audit
          .log({
            entityType: AuditEntityType.Enrollment,
            entityId: enrollment.id,
            actionType: AuditActionType.Iptal,
            performedByRole: UserRole.EgitimYoneticisi,
            performedByName: 'Sistem Kullanıcısı',
            description: `Kayıt iptal edildi. Sebep: ${reason || 'belirtilmedi'}.`,
            oldValue: { status: EnrollmentStatus.Aktif },
            newValue: { status: enrollment.status },
          })
          .subscribe();

        this.notificationCenter.notify({
          recipientRole: UserRole.EgitimYoneticisi,
          entityType: AuditEntityType.Enrollment,
          entityId: enrollment.id,
          title: 'Kayıt iptal edildi',
          message: `Bir kayıt iptal edildi (kurs: ${enrollment.courseId}). Sebep: ${reason || 'belirtilmedi'}.`,
          link: '/katilimcilar',
        });
        this.notificationCenter.notify({
          recipientRole: UserRole.Katilimci,
          recipientId: enrollment.participantId,
          entityType: AuditEntityType.Enrollment,
          entityId: enrollment.id,
          title: 'Kaydınız iptal edildi',
          message: `Kurs kaydınız iptal edildi (kurs: ${enrollment.courseId}).`,
          link: '/kurslar',
        });
      }),
    );
  }

  /**
   * Aktif bir kaydı "Tamamlandı" durumuna geçirir — katılımcı kursu bitirdiğinde
   * kullanılır. Bu geçişten sonra kayıt artık kursun aktif kontenjanını
   * doldurmaz.
   */
  complete(id: string): Observable<Enrollment> {
    return this.update(id, { status: EnrollmentStatus.Tamamlandi }).pipe(
      tap((enrollment) => {
        this.audit
          .log({
            entityType: AuditEntityType.Enrollment,
            entityId: enrollment.id,
            actionType: AuditActionType.DurumDegisikligi,
            performedByRole: UserRole.EgitimYoneticisi,
            performedByName: 'Sistem Kullanıcısı',
            description: `Kayıt tamamlandı olarak işaretlendi (kurs: ${enrollment.courseId}).`,
            oldValue: { status: EnrollmentStatus.Aktif },
            newValue: { status: EnrollmentStatus.Tamamlandi },
          })
          .subscribe();

        this.notificationCenter.notify({
          recipientRole: UserRole.EgitimYoneticisi,
          entityType: AuditEntityType.Enrollment,
          entityId: enrollment.id,
          title: 'Kurs tamamlandı',
          message: `Bir kayıt tamamlandı olarak işaretlendi (kurs: ${enrollment.courseId}).`,
          link: '/katilimcilar',
        });
        this.notificationCenter.notify({
          recipientRole: UserRole.Katilimci,
          recipientId: enrollment.participantId,
          entityType: AuditEntityType.Enrollment,
          entityId: enrollment.id,
          title: 'Kursu tamamladınız',
          message: `Kursu başarıyla tamamladınız (kurs: ${enrollment.courseId}).`,
          link: '/kurslar',
        });
      }),
    );
  }
}