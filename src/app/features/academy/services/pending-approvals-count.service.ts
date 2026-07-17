import { Injectable, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ModuleChangeRequestDataService } from './module-change-request-data.service';
import { EnrollmentDataService } from './enrollment-data.service';
import { EnrollmentStatus, ModuleChangeRequestStatus } from '../../../core/models/enums';

/**
 * Sidebar'daki "Bekleyen Onaylar" rozetinin sayısını tutan paylaşımlı servis —
 * hem LayoutComponent (rozet) hem PendingApprovalsPageComponent (onay/red
 * sonrası tazeleme) aynı singleton'ı kullanır, böylece bir talep karara
 * bağlanınca rozet de anında güncellenir.
 */
@Injectable({ providedIn: 'root' })
export class PendingApprovalsCountService {
  private readonly moduleChangeRequestData = inject(ModuleChangeRequestDataService);
  private readonly enrollmentData = inject(EnrollmentDataService);

  readonly count = signal(0);

  refresh(): void {
    forkJoin({
      moduleRequests: this.moduleChangeRequestData.getAll(),
      enrollments: this.enrollmentData.getAll(),
    }).subscribe(({ moduleRequests, enrollments }) => {
      const pendingModules = moduleRequests.filter(
        (r) => r.status === ModuleChangeRequestStatus.Beklemede,
      ).length;
      const pendingEnrollments = enrollments.filter((e) => e.status === EnrollmentStatus.Beklemede).length;
      this.count.set(pendingModules + pendingEnrollments);
    });
  }
}
