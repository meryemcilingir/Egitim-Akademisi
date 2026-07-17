import { Component, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { HasRoleDirective } from '../../../../shared/directives/has-role.directive';
import { ModuleDataService } from '../../services/module-data.service';
import { CourseDataService } from '../../services/course-data.service';
import { AuthService } from '../../../../core/services/auth.service';
import { CourseModule } from '../../models';
import { ModuleStatus, UserRole } from '../../../../core/models/enums';
import { PagedResult } from '../../../../core/models';

const STATUS_LABELS: Record<ModuleStatus, string> = {
  [ModuleStatus.Taslak]: 'Taslak',
  [ModuleStatus.Yayinda]: 'Yayında',
  [ModuleStatus.Pasif]: 'Pasif',
};

const STATUS_MODIFIERS: Record<ModuleStatus, string> = {
  [ModuleStatus.Taslak]: 'taslak',
  [ModuleStatus.Yayinda]: 'yayinda',
  [ModuleStatus.Pasif]: 'pasif',
};

const PAGE_SIZE = 6;

@Component({
  selector: 'app-module-list-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, HasRoleDirective, DatePipe],
  templateUrl: './module-list-page.component.html',
  styleUrl: './module-list-page.component.scss',
})
export class ModuleListPageComponent implements OnInit {
  private readonly moduleData = inject(ModuleDataService);
  private readonly courseData = inject(CourseDataService);
  private readonly auth = inject(AuthService);

  readonly STAFF_ROLES = [UserRole.EgitimYoneticisi, UserRole.Egitmen];
  readonly STATUS_LABELS = STATUS_LABELS;
  readonly STATUS_MODIFIERS = STATUS_MODIFIERS;

  private courseTitleById = new Map<string, string>();
  private ownCourseIds: Set<string> | null = null;

  private allModules: CourseModule[] = [];

  readonly result = signal<PagedResult<CourseModule> | null>(null);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly searchControl = new FormControl('', { nonNullable: true });

  private currentPage = 1;
  private searchTerm = '';

  ngOnInit(): void {
    this.courseData.getAll().subscribe((courses) => {
      courses.forEach((course) => this.courseTitleById.set(course.id, course.title));

      if (this.auth.hasRole(UserRole.Egitmen)) {
        const myId = this.auth.currentInstructorId();
        this.ownCourseIds = new Set(courses.filter((c) => c.instructorId === myId).map((c) => c.id));
      }

      this.loadModules();
    });

    this.searchControl.valueChanges
      .pipe(debounceTime(350), distinctUntilChanged())
      .subscribe((searchTerm) => {
        this.searchTerm = searchTerm;
        this.currentPage = 1;
        this.updatePage();
      });
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.updatePage();
  }

  courseTitle(module: CourseModule): string {
    return this.courseTitleById.get(module.courseId) ?? module.courseId;
  }

  totalPages(): number {
    const result = this.result();
    return result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  }

  private loadModules(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.moduleData.getAll().subscribe({
      next: (modules) => {
        this.allModules = modules;
        this.updatePage();
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Modüller yüklenirken bir sorun oluştu.');
        this.loading.set(false);
      },
    });
  }

  private updatePage(): void {
    let filtered = this.allModules;

    if (this.ownCourseIds) {
      filtered = filtered.filter((m) => this.ownCourseIds!.has(m.courseId));
    }

    if (this.searchTerm.trim()) {
      const term = this.searchTerm.trim().toLowerCase();
      filtered = filtered.filter((m) => m.title.toLowerCase().includes(term));
    }

    const start = (this.currentPage - 1) * PAGE_SIZE;
    const items = filtered.slice(start, start + PAGE_SIZE);

    this.result.set({
      items,
      total: filtered.length,
      page: this.currentPage,
      pageSize: PAGE_SIZE,
    });
  }
}