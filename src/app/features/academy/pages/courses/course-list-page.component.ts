import { Component, computed, ElementRef, HostListener, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { HasRoleDirective } from '../../../../shared/directives/has-role.directive';
import { FilterSelectComponent, FilterSelectOption } from '../../../../shared/components/filter-select/filter-select.component';
import { CourseDataService } from '../../services/course-data.service';
import { InstructorDataService } from '../../services/instructor-data.service';
import { ModuleDataService } from '../../services/module-data.service';
import { EnrollmentDataService } from '../../services/enrollment-data.service';
import { AuthService } from '../../../../core/services/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../../core/services/confirm-dialog.service';
import { Course, Enrollment } from '../../models';
import { CourseStatus, EnrollmentStatus, UserRole } from '../../../../core/models/enums';
import { PagedResult, PageRequest } from '../../../../core/models';

const STATUS_LABELS: Record<CourseStatus, string> = {
  [CourseStatus.Taslak]: 'Taslak',
  [CourseStatus.Yayinda]: 'Yayında',
  [CourseStatus.Arsivlendi]: 'Arşivlendi',
};

const STATUS_MODIFIERS: Record<CourseStatus, string> = {
  [CourseStatus.Taslak]: 'taslak',
  [CourseStatus.Yayinda]: 'yayinda',
  [CourseStatus.Arsivlendi]: 'arsivlendi',
};

const ENROLLMENT_STATUS_LABELS: Record<EnrollmentStatus, string> = {
  [EnrollmentStatus.Beklemede]: 'Beklemede',
  [EnrollmentStatus.Aktif]: 'Aktif',
  [EnrollmentStatus.Tamamlandi]: 'Tamamlandı',
  [EnrollmentStatus.IptalEdildi]: 'İptal Edildi',
};

const ENROLLMENT_STATUS_MODIFIERS: Record<EnrollmentStatus, string> = {
  [EnrollmentStatus.Beklemede]: 'beklemede',
  [EnrollmentStatus.Aktif]: 'aktif',
  [EnrollmentStatus.Tamamlandi]: 'tamamlandi',
  [EnrollmentStatus.IptalEdildi]: 'iptal',
};

/** "Kurslarım" listesinde aynı kursta birden fazla kayıt geçmişi varsa hangisinin gösterileceğini belirler (düşük sayı = öncelikli). */
const ENROLLMENT_STATUS_PRIORITY: Record<EnrollmentStatus, number> = {
  [EnrollmentStatus.Aktif]: 0,
  [EnrollmentStatus.Beklemede]: 1,
  [EnrollmentStatus.Tamamlandi]: 2,
  [EnrollmentStatus.IptalEdildi]: 3,
};

const PAGE_SIZE = 6;

const SORT_OPTIONS: FilterSelectOption[] = [
  { value: 'title-asc', label: 'Kurs Adı (A-Z)' },
  { value: 'title-desc', label: 'Kurs Adı (Z-A)' },
  { value: 'startDate-asc', label: 'Başlangıç Tarihi (Eski-Yeni)' },
  { value: 'startDate-desc', label: 'Başlangıç Tarihi (Yeni-Eski)' },
  { value: 'capacity-asc', label: 'Kontenjan (Az-Çok)' },
  { value: 'capacity-desc', label: 'Kontenjan (Çok-Az)' },
];

interface CategoryGroup {
  category: string;
  subCategories: string[];
}

type CourseView = 'tumu' | 'kurslarim';

interface MyCourseRow {
  course: Course;
  enrollment: Enrollment;
}

@Component({
  selector: 'app-course-list-page',
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule, HasRoleDirective, FilterSelectComponent],
  templateUrl: './course-list-page.component.html',
  styleUrl: './course-list-page.component.scss',
})
export class CourseListPageComponent implements OnInit {
  private readonly courseData = inject(CourseDataService);
  private readonly instructorData = inject(InstructorDataService);
  private readonly moduleData = inject(ModuleDataService);
  private readonly enrollmentData = inject(EnrollmentDataService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly elementRef = inject(ElementRef);
  private readonly auth = inject(AuthService);
  private readonly notification = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly STAFF_ROLES = [UserRole.EgitimYoneticisi, UserRole.Egitmen];
  readonly MANAGER_ROLES = [UserRole.EgitimYoneticisi];
  readonly isParticipant = computed(() => this.auth.hasRole(UserRole.Katilimci));

  readonly result = signal<PagedResult<Course> | null>(null);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly searchControl = new FormControl('', { nonNullable: true });

  readonly CourseStatus = CourseStatus;
  readonly statusOptions = Object.values(CourseStatus);
  readonly STATUS_LABELS = STATUS_LABELS;
  readonly STATUS_MODIFIERS = STATUS_MODIFIERS;
  readonly ENROLLMENT_STATUS_LABELS = ENROLLMENT_STATUS_LABELS;
  readonly ENROLLMENT_STATUS_MODIFIERS = ENROLLMENT_STATUS_MODIFIERS;

  readonly statusSelectOptions: FilterSelectOption[] = this.statusOptions.map((status) => ({
    value: status,
    label: STATUS_LABELS[status],
  }));
  readonly sortSelectOptions = SORT_OPTIONS;

  readonly activeView = signal<CourseView>('tumu');
  readonly myEnrolledCourses = signal<MyCourseRow[]>([]);
  readonly myCoursesLoading = signal(false);
  readonly EnrollmentStatus = EnrollmentStatus;
  /** "Tüm Kurslar" sekmesindeki her kart için (varsa) en güncel kayıt — "Kursa Katıl"/"Geri Çek" görünürlüğünü belirler. */
  readonly myEnrollmentByCourseId = signal<Map<string, Enrollment>>(new Map());
  /** Talebi gönderilmiş/geri çekilmiş, sunucu yanıtı beklenen kurslar — çift tıklamayı engeller. */
  readonly joiningCourseIds = signal<Set<string>>(new Set());
  readonly withdrawingIds = signal<Set<string>>(new Set());

  private instructorNameById = new Map<string, string>();
  private moduleCountByCourseId = new Map<string, number>();

  readonly categoryTree = signal<CategoryGroup[]>([]);

  readonly megaMenuOpen = signal(false);
  /** null = fare şu an hiçbir kategori üzerinde değil; '' = "Tüm Kategoriler" hover'da. */
  readonly hoveredCategory = signal<string | null>(null);
  readonly selectedCategory = signal<string>('');
  readonly selectedSubCategory = signal<string>('');

  readonly hoveredSubCategories = computed<string[]>(() => {
    const hovered = this.hoveredCategory();

    if (!hovered) {
      const all = this.categoryTree().flatMap((g) => g.subCategories);
      return Array.from(new Set(all)).sort();
    }

    return this.categoryTree().find((g) => g.category === hovered)?.subCategories ?? [];
  });

  readonly categoryButtonLabel = computed<string>(() => {
    if (this.selectedSubCategory()) {
      return `${this.selectedCategory()} / ${this.selectedSubCategory()}`;
    }
    if (this.selectedCategory()) {
      return this.selectedCategory();
    }
    return 'Tüm Kategoriler';
  });

  readonly statusControl = new FormControl('', { nonNullable: true });
  readonly sortControl = new FormControl('', { nonNullable: true });

  private currentPage = 1;
  private searchTerm = '';
  private sortField?: keyof Course & string;
  private sortDirection: 'asc' | 'desc' = 'asc';
  private loadRequestId = 0;

  ngOnInit(): void {
    if (this.isParticipant() && this.route.snapshot.queryParamMap.get('view') === 'kurslarim') {
      this.activeView.set('kurslarim');
    }

    this.loadPage();
    this.loadCategoryTree();
    this.loadInstructorNames();
    this.loadModuleCounts();

    if (this.isParticipant()) {
      this.loadMyCourses();
    }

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
        const [field, direction] = value.split('-') as [keyof Course & string, 'asc' | 'desc'];
        this.sortField = field;
        this.sortDirection = direction;
      }
      this.currentPage = 1;
      this.loadPage();
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.megaMenuOpen()) {
      return;
    }
    const target = event.target as HTMLElement;
    const menuElement = this.elementRef.nativeElement.querySelector('.course-list-page__mega-menu');
    if (menuElement && !menuElement.contains(target)) {
      this.closeMegaMenu();
    }
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadPage();
  }

  setView(view: CourseView): void {
    this.activeView.set(view);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { view: view === 'kurslarim' ? 'kurslarim' : null },
      queryParamsHandling: 'merge',
    });
  }

  totalPages(): number {
    const result = this.result();
    return result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  }

  instructorName(course: Course): string {
    return this.instructorNameById.get(course.instructorId) ?? '—';
  }

  moduleCount(course: Course): number {
    return this.moduleCountByCourseId.get(course.id) ?? 0;
  }

  toggleMegaMenu(): void {
    if (this.megaMenuOpen()) {
      this.closeMegaMenu();
    } else {
      this.megaMenuOpen.set(true);
    }
  }

  /** Kategori kartının üzerine gelince listeyi anında o kategoriye göre önizler. */
  onCategoryHover(category: string): void {
    this.hoveredCategory.set(category);
    this.currentPage = 1;
    this.loadPage();
  }

  /** Fare kategori listesinden ayrılınca, kalıcı (tıklanmış) seçime geri döner. */
  onCategoryHoverEnd(): void {
    if (this.hoveredCategory() === null) {
      return;
    }
    this.hoveredCategory.set(null);
    this.currentPage = 1;
    this.loadPage();
  }

  selectCategory(category: string, subCategory: string = ''): void {
    this.selectedCategory.set(category);
    this.selectedSubCategory.set(subCategory);
    this.megaMenuOpen.set(false);
    this.hoveredCategory.set(null);
    this.currentPage = 1;
    this.loadPage();
  }

  clearCategoryFilter(): void {
    this.selectCategory('');
  }

  private closeMegaMenu(): void {
    this.megaMenuOpen.set(false);
    this.onCategoryHoverEnd();
  }

  private loadCategoryTree(): void {
    this.courseData.getAll().subscribe((courses) => {
      let scoped = courses;
      if (this.auth.hasRole(UserRole.Egitmen)) {
        scoped = scoped.filter((c) => c.instructorId === this.auth.currentInstructorId());
      } else if (this.isParticipant()) {
        scoped = scoped.filter((c) => c.status === CourseStatus.Yayinda);
      }

      const map = new Map<string, Set<string>>();
      scoped.forEach((course) => {
        if (!map.has(course.category)) {
          map.set(course.category, new Set());
        }
        if (course.subCategory) {
          map.get(course.category)!.add(course.subCategory);
        }
      });

      const tree: CategoryGroup[] = Array.from(map.entries())
        .map(([category, subSet]) => ({
          category,
          subCategories: Array.from(subSet).sort(),
        }))
        .sort((a, b) => a.category.localeCompare(b.category));

      this.categoryTree.set(tree);
    });
  }

  /** Kategori kolonunda hover önizlemesi aktifse onu, değilse tıklanarak seçilmiş kategoriyi döner. */
  private effectiveCategory(): string {
    const hovered = this.hoveredCategory();
    return this.megaMenuOpen() && hovered !== null ? hovered : this.selectedCategory();
  }

  private effectiveSubCategory(): string {
    const hovered = this.hoveredCategory();
    return this.megaMenuOpen() && hovered !== null ? '' : this.selectedSubCategory();
  }

  private loadPage(): void {
    const requestId = ++this.loadRequestId;
    this.loading.set(true);
    this.errorMessage.set(null);

    const filters: Record<string, string> = {
      category: this.effectiveCategory(),
      subCategory: this.effectiveSubCategory(),
      status: this.statusControl.value,
    };

    if (this.auth.hasRole(UserRole.Egitmen)) {
      filters['instructorId'] = this.auth.currentInstructorId();
    } else if (this.isParticipant()) {
      filters['status'] = CourseStatus.Yayinda;
    }

    const request: PageRequest = {
      page: this.currentPage,
      pageSize: PAGE_SIZE,
      search: this.searchTerm,
      sortField: this.sortField,
      sortDirection: this.sortDirection,
      filters,
    };

    this.courseData.getPage(request, ['title', 'category']).subscribe({
      next: (result) => {
        if (requestId !== this.loadRequestId) {
          return;
        }
        this.result.set(result);
        this.loading.set(false);
      },
      error: () => {
        if (requestId !== this.loadRequestId) {
          return;
        }
        this.errorMessage.set('Kurslar yüklenirken bir sorun oluştu.');
        this.loading.set(false);
      },
    });
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('tr-TR');
  }

  private loadInstructorNames(): void {
    this.instructorData.getAll().subscribe((instructors) => {
      this.instructorNameById = new Map(instructors.map((i) => [i.id, i.fullName]));
    });
  }

  private loadModuleCounts(): void {
    this.moduleData.getAll().subscribe((modules) => {
      const counts = new Map<string, number>();
      modules.forEach((m) => counts.set(m.courseId, (counts.get(m.courseId) ?? 0) + 1));
      this.moduleCountByCourseId = counts;
    });
  }

  private loadMyCourses(): void {
    this.myCoursesLoading.set(true);
    const myId = this.auth.currentParticipantId();

    forkJoin({
      enrollments: this.enrollmentData.getAll(),
      courses: this.courseData.getAll(),
    }).subscribe(({ enrollments, courses }) => {
      const courseById = new Map(courses.map((c) => [c.id, c]));

      // Aynı kursta birden fazla kayıt geçmişi olabilir (tamamlayıp tekrar
      // kaydolmuş gibi) — kursId'ye göre tekilleştirilir, en öncelikli durum
      // (Aktif > Beklemede > Tamamlandı > İptal Edildi) gösterilir.
      const byCourseId = new Map<string, Enrollment>();
      enrollments
        .filter((e) => e.participantId === myId)
        .forEach((e) => {
          const existing = byCourseId.get(e.courseId);
          if (!existing || ENROLLMENT_STATUS_PRIORITY[e.status] < ENROLLMENT_STATUS_PRIORITY[existing.status]) {
            byCourseId.set(e.courseId, e);
          }
        });

      const rows: MyCourseRow[] = Array.from(byCourseId.values())
        .sort((a, b) => new Date(b.enrolledAt).getTime() - new Date(a.enrolledAt).getTime())
        .map((e) => {
          const course = courseById.get(e.courseId);
          return course ? { course, enrollment: e } : null;
        })
        .filter((row): row is MyCourseRow => row !== null);

      this.myEnrolledCourses.set(rows);
      this.myEnrollmentByCourseId.set(byCourseId);
      this.myCoursesLoading.set(false);
    });
  }

  /** Bir kursta "Kursa Katıl" butonu gösterilmeli mi — kayıt yok veya önceki kayıt iptal edilmiş olmalı. */
  canRequestEnrollment(courseId: string): boolean {
    const status = this.myEnrollmentByCourseId().get(courseId)?.status;
    return !status || status === EnrollmentStatus.IptalEdildi;
  }

  isJoinPending(courseId: string): boolean {
    return this.myEnrollmentByCourseId().get(courseId)?.status === EnrollmentStatus.Beklemede;
  }

  /** Katılımcı, henüz karara bağlanmamış kendi katılım talebini geri çeker. */
  async withdrawEnrollment(event: Event, enrollment: Enrollment): Promise<void> {
    event.preventDefault();
    event.stopPropagation();

    if (this.withdrawingIds().has(enrollment.id)) {
      return;
    }

    const confirmed = await this.confirmDialog.confirm({
      title: 'Talebi geri çek',
      message: 'Bu kursa katılma talebinizi geri çekmek istediğinize emin misiniz?',
      confirmText: 'Talebi Geri Çek',
      danger: true,
    });
    if (!confirmed) {
      return;
    }

    this.withdrawingIds.update((set) => new Set(set).add(enrollment.id));

    this.enrollmentData.withdraw(enrollment).subscribe({
      next: () => {
        this.notification.success('Katılma talebiniz geri çekildi.');
        this.withdrawingIds.update((set) => {
          const next = new Set(set);
          next.delete(enrollment.id);
          return next;
        });
        this.loadMyCourses();
      },
      error: (err: Error) => {
        this.notification.error(err.message);
        this.withdrawingIds.update((set) => {
          const next = new Set(set);
          next.delete(enrollment.id);
          return next;
        });
      },
    });
  }

  async joinCourse(event: Event, course: Course): Promise<void> {
    event.preventDefault();
    event.stopPropagation();

    if (this.joiningCourseIds().has(course.id)) {
      return;
    }

    const confirmed = await this.confirmDialog.confirm({
      title: 'Kursa katıl',
      message: `"${course.title}" kursuna katılma talebiniz Eğitim Yöneticisi onayına gönderilecek. Devam edilsin mi?`,
      confirmText: 'Talebi Gönder',
    });
    if (!confirmed) {
      return;
    }

    this.joiningCourseIds.update((set) => new Set(set).add(course.id));

    this.enrollmentData
      .requestEnrollment({ courseId: course.id, participantId: this.auth.currentParticipantId() })
      .subscribe({
        next: () => {
          this.notification.success('Katılma talebiniz gönderildi, Eğitim Yöneticisi onayı bekleniyor.');
          this.joiningCourseIds.update((set) => {
            const next = new Set(set);
            next.delete(course.id);
            return next;
          });
          this.loadMyCourses();
        },
        error: (err: Error) => {
          this.notification.error(err.message);
          this.joiningCourseIds.update((set) => {
            const next = new Set(set);
            next.delete(course.id);
            return next;
          });
        },
      });
  }
}