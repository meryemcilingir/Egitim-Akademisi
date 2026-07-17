import { Component, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { DataTableComponent, TableColumn } from '../../../../shared/components/data-table/data-table.component';
import { FilterSelectComponent, FilterSelectOption } from '../../../../shared/components/filter-select/filter-select.component';
import { ParticipantDataService } from '../../services/participant-data.service';
import { Participant } from '../../models';
import { PagedResult, PageRequest } from '../../../../core/models';
import { NotificationService } from '../../../../core/services/notification.service';

const PAGE_SIZE = 5;

const STATUS_OPTIONS: FilterSelectOption[] = [
  { value: 'true', label: 'Aktif' },
  { value: 'false', label: 'Pasif' },
];

const SORT_OPTIONS: FilterSelectOption[] = [
  { value: 'fullName-asc', label: 'İsim (A-Z)' },
  { value: 'fullName-desc', label: 'İsim (Z-A)' },
  { value: 'createdAt-desc', label: 'En Yeni Kayıt' },
  { value: 'createdAt-asc', label: 'En Eski Kayıt' },
];

@Component({
  selector: 'app-participant-list-page',
  standalone: true,
  imports: [DataTableComponent, RouterLink, ReactiveFormsModule, FilterSelectComponent],
  templateUrl: './participant-list-page.component.html',
  styleUrl: './participant-list-page.component.scss',
})
export class ParticipantListPageComponent implements OnInit {
  private readonly participantData = inject(ParticipantDataService);
  private readonly router = inject(Router);
  private readonly notification = inject(NotificationService);

  readonly statusOptions = STATUS_OPTIONS;
  readonly sortOptions = SORT_OPTIONS;

  readonly columns: TableColumn<Participant>[] = [
    { key: 'fullName', label: 'Ad Soyad' },
    { key: 'email', label: 'E-posta' },
    { key: 'phone', label: 'Telefon' },
    { key: 'active', label: 'Durum', formatter: (row) => (row.active ? 'Aktif' : 'Pasif') },
  ];

  readonly result = signal<PagedResult<Participant> | null>(null);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly statusControl = new FormControl('', { nonNullable: true });
  readonly sortControl = new FormControl('', { nonNullable: true });

  private currentPage = 1;
  private searchTerm = '';
  private sortField?: keyof Participant & string;
  private sortDirection: 'asc' | 'desc' = 'asc';

  ngOnInit(): void {
    this.loadPage();

    this.searchControl.valueChanges
      .pipe(debounceTime(350), distinctUntilChanged())
      .subscribe((searchTerm) => {
        this.searchTerm = searchTerm;
        this.currentPage = 1;
        this.loadPage();
      });

    this.statusControl.valueChanges.subscribe(() => {
      this.currentPage = 1;
      this.loadPage();
    });

    this.sortControl.valueChanges.subscribe((value) => {
      if (!value) {
        this.sortField = undefined;
        this.sortDirection = 'asc';
      } else {
        const [field, direction] = value.split('-') as [keyof Participant & string, 'asc' | 'desc'];
        this.sortField = field;
        this.sortDirection = direction;
      }
      this.currentPage = 1;
      this.loadPage();
    });
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadPage();
  }

  onRowClick(participant: Participant): void {
  this.router.navigate(['/katilimcilar', participant.id]);
}

  /** Mevcut sayfadaki değil, TÜM katılımcıları CSV olarak dışa aktarır. */
  exportToCsv(): void {
    this.participantData.getAll().subscribe((participants) => {
      const header = 'Ad Soyad,E-posta,Telefon,Durum';
      const rows = participants.map(
        (p) => `${p.fullName},${p.email},${p.phone},${p.active ? 'Aktif' : 'Pasif'}`,
      );
      const csvContent = [header, ...rows].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'katilimcilar.csv';
      link.click();
      URL.revokeObjectURL(url);

      this.notification.success(`${participants.length} katılımcı dışa aktarıldı.`);
    });
  }

  /**
   * CSV dosyasından katılımcı içe aktarma simülasyonu. Gerçek bir backend
   * olmadığı için doğrulama basit tutulmuştur: her satırda en az ad soyad
   * ve e-posta bulunmalıdır, aksi satır atlanır.
   */
  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const text = reader.result as string;
      const lines = text
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
      const dataLines = lines.slice(1); // ilk satır başlık, atlanır

      let importedCount = 0;
      dataLines.forEach((line) => {
        const [fullName, email, phone] = line.split(',').map((v) => v.trim());
        if (!fullName || !email) {
          return;
        }
        this.participantData.create({ fullName, email, phone: phone ?? '', active: true }).subscribe();
        importedCount++;
      });

      this.notification.success(`${importedCount} katılımcı içe aktarıldı.`);
      this.loadPage();
      input.value = ''; // aynı dosyayı tekrar seçebilmek için input'u sıfırla
    };
    reader.readAsText(file);
  }

  private loadPage(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    const filters: Record<string, string> = {
      active: this.statusControl.value,
    };

    const request: PageRequest = {
      page: this.currentPage,
      pageSize: PAGE_SIZE,
      search: this.searchTerm,
      sortField: this.sortField,
      sortDirection: this.sortDirection,
      filters,
    };

    this.participantData.getPage(request, ['fullName', 'email']).subscribe({
      next: (result) => {
        this.result.set(result);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Katılımcılar yüklenirken bir sorun oluştu.');
        this.loading.set(false);
      },
    });
  }
}