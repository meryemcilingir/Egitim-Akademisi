import { Component, inject, OnInit, signal } from '@angular/core';
import { DataTableComponent, TableColumn } from '../../../../shared/components/data-table/data-table.component';
import { AuditService } from '../../../../core/services/audit.service';
import { AuditLogEntry } from '../../../../core/models';
import { AuditActionType, AuditEntityType } from '../../../../core/models/enums';
import { PagedResult, PageRequest } from '../../../../core/models';

const PAGE_SIZE = 10;

const ENTITY_LABELS: Record<AuditEntityType, string> = {
  [AuditEntityType.Course]: 'Kurs',
  [AuditEntityType.CourseModule]: 'Modül',
  [AuditEntityType.Enrollment]: 'Kayıt',
  [AuditEntityType.Exam]: 'Sınav',
  [AuditEntityType.Question]: 'Soru',
  [AuditEntityType.ExamResult]: 'Sınav Sonucu',
  [AuditEntityType.AttendanceRecord]: 'Katılım',
  [AuditEntityType.CertificateEligibility]: 'Sertifika',
};

const ACTION_LABELS: Record<AuditActionType, string> = {
  [AuditActionType.Olusturma]: 'Oluşturma',
  [AuditActionType.Guncelleme]: 'Güncelleme',
  [AuditActionType.DurumDegisikligi]: 'Durum Değişikliği',
  [AuditActionType.Iptal]: 'İptal',
  [AuditActionType.PasifeAlma]: 'Pasife Alma',
};

@Component({
  selector: 'app-audit-log-page',
  standalone: true,
  imports: [DataTableComponent],
  templateUrl: './audit-log-page.component.html',
  styleUrl: './audit-log-page.component.scss',
})
export class AuditLogPageComponent implements OnInit {
  private readonly auditService = inject(AuditService);

  readonly columns: TableColumn<AuditLogEntry>[] = [
    { key: 'occurredAt', label: 'Tarih', formatter: (row) => this.formatDate(row.occurredAt) },
    { key: 'entityType', label: 'Varlık', formatter: (row) => ENTITY_LABELS[row.entityType] },
    { key: 'actionType', label: 'İşlem', formatter: (row) => ACTION_LABELS[row.actionType] },
    { key: 'description', label: 'Açıklama' },
    { key: 'performedByName', label: 'İşlemi Yapan' },
  ];

  readonly result = signal<PagedResult<AuditLogEntry> | null>(null);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  private currentPage = 1;

  ngOnInit(): void {
    this.loadPage();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadPage();
  }

  private loadPage(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    const request: PageRequest = {
      page: this.currentPage,
      pageSize: PAGE_SIZE,
      sortField: 'occurredAt',
      sortDirection: 'desc',
    };

    this.auditService.getPage(request).subscribe({
      next: (result) => {
        this.result.set(result);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Audit log yüklenirken bir sorun oluştu.');
        this.loading.set(false);
      },
    });
  }

  private formatDate(iso: string): string {
    return new Date(iso).toLocaleString('tr-TR');
  }
}