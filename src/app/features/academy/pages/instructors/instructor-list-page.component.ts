import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { FilterSelectComponent, FilterSelectOption } from '../../../../shared/components/filter-select/filter-select.component';
import { InstructorDataService } from '../../services/instructor-data.service';
import { CourseDataService } from '../../services/course-data.service';
import { ConfirmDialogService } from '../../../../core/services/confirm-dialog.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { Instructor } from '../../models';
import { PagedResult, PageRequest } from '../../../../core/models';

const PAGE_SIZE = 6;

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
  selector: 'app-instructor-list-page',
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule, FilterSelectComponent],
  templateUrl: './instructor-list-page.component.html',
  styleUrl: './instructor-list-page.component.scss',
})
export class InstructorListPageComponent implements OnInit {
  private readonly instructorData = inject(InstructorDataService);
  private readonly courseData = inject(CourseDataService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly notification = inject(NotificationService);

  readonly statusOptions = STATUS_OPTIONS;
  readonly sortOptions = SORT_OPTIONS;

  readonly result = signal<PagedResult<Instructor> | null>(null);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly courseCountByInstructorId = signal<Map<string, number>>(new Map());
  readonly deletingIds = signal<Set<string>>(new Set());

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly statusControl = new FormControl('', { nonNullable: true });
  readonly sortControl = new FormControl('', { nonNullable: true });

  private currentPage = 1;
  private searchTerm = '';
  private sortField?: keyof Instructor & string;
  private sortDirection: 'asc' | 'desc' = 'asc';

  readonly totalPages = computed(() => {
    const result = this.result();
    if (!result || result.total === 0) {
      return 1;
    }
    return Math.ceil(result.total / result.pageSize);
  });

  ngOnInit(): void {
    this.loadPage();
    this.loadCourseCounts();

    this.searchControl.valueChanges.pipe(debounceTime(350), distinctUntilChanged()).subscribe((term) => {
      this.searchTerm = term;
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
        const [field, direction] = value.split('-') as [keyof Instructor & string, 'asc' | 'desc'];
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

  courseCount(instructor: Instructor): number {
    return this.courseCountByInstructorId().get(instructor.id) ?? 0;
  }

  async deleteInstructor(instructor: Instructor): Promise<void> {
    const activeCourses = this.courseCount(instructor);
    if (activeCourses > 0) {
      await this.confirmDialog.alert({
        title: 'Eğitmen silinemez',
        message: `"${instructor.fullName}" adlı eğitmenin ${activeCourses} kursu var. Silmeden önce bu kursları başka bir eğitmene atayın veya kaldırın.`,
      });
      return;
    }

    const confirmed = await this.confirmDialog.confirm({
      title: 'Eğitmeni sil',
      message: `"${instructor.fullName}" adlı eğitmeni silmek istediğinize emin misiniz?`,
      confirmText: 'Sil',
      danger: true,
    });
    if (!confirmed) {
      return;
    }

    this.deletingIds.update((ids) => new Set(ids).add(instructor.id));
    this.instructorData.delete(instructor.id).subscribe({
      next: () => {
        this.notification.success('Eğitmen silindi.');
        this.clearDeleting(instructor.id);
        this.loadPage();
      },
      error: () => {
        this.notification.error('Eğitmen silinirken bir sorun oluştu.');
        this.clearDeleting(instructor.id);
      },
    });
  }

  private clearDeleting(id: string): void {
    this.deletingIds.update((ids) => {
      const next = new Set(ids);
      next.delete(id);
      return next;
    });
  }

  private loadCourseCounts(): void {
    this.courseData.getAll().subscribe((courses) => {
      const map = new Map<string, number>();
      courses.forEach((c) => map.set(c.instructorId, (map.get(c.instructorId) ?? 0) + 1));
      this.courseCountByInstructorId.set(map);
    });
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

    this.instructorData.getPage(request, ['fullName', 'email']).subscribe({
      next: (result) => {
        this.result.set(result);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Eğitmenler yüklenirken bir sorun oluştu.');
        this.loading.set(false);
      },
    });
  }
}
