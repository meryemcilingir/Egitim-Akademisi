import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ModuleDataService } from '../../services/module-data.service';
import { ModuleChangeRequestDataService } from '../../services/module-change-request-data.service';
import { CourseDataService } from '../../services/course-data.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { AuthService } from '../../../../core/services/auth.service';
import { ClampNumberDirective } from '../../../../shared/directives/clamp-number.directive';
import { CanComponentDeactivate } from '../../../../core/guards/unsaved-changes.guard';
import { ModuleStatus, UserRole } from '../../../../core/models/enums';
import { Course, CourseModule } from '../../models';

@Component({
  selector: 'app-module-form-page',
  standalone: true,
  imports: [ReactiveFormsModule, ClampNumberDirective],
  templateUrl: './module-form-page.component.html',
  styleUrl: './module-form-page.component.scss',
})
export class ModuleFormPageComponent implements OnInit, CanComponentDeactivate {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly moduleData = inject(ModuleDataService);
  private readonly moduleChangeRequestData = inject(ModuleChangeRequestDataService);
  private readonly courseData = inject(CourseDataService);
  private readonly notification = inject(NotificationService);
  private readonly auth = inject(AuthService);

  readonly statusOptions = Object.values(ModuleStatus);
  readonly courses = signal<Course[]>([]);
  readonly saving = signal(false);

  private moduleId: string | null = null;
  private currentModule: CourseModule | null = null;
  readonly lockedCourseId = signal<string | null>(null);
  readonly requiresApproval = computed(() => this.auth.hasRole(UserRole.Egitmen));

  readonly form = this.fb.nonNullable.group({
    courseId: ['', Validators.required],
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    description: ['', [Validators.required, Validators.maxLength(500)]],
    order: [1, [Validators.required, Validators.min(1), Validators.max(50)]],
    durationMinutes: [60, [Validators.required, Validators.min(5), Validators.max(600)]],
    status: [ModuleStatus.Taslak, Validators.required],
    lessonDate: ['', Validators.required],
  });

  get isEditMode(): boolean {
    return this.moduleId !== null;
  }

  ngOnInit(): void {
    this.courseData.getAll().subscribe((courses) => {
      if (this.requiresApproval()) {
        const myId = this.auth.currentInstructorId();
        this.courses.set(courses.filter((c) => c.instructorId === myId));
      } else {
        this.courses.set(courses);
      }
    });

    const queryCourseId = this.route.snapshot.queryParamMap.get('courseId');
    if (queryCourseId) {
      this.lockedCourseId.set(queryCourseId);
      this.form.controls.courseId.setValue(queryCourseId);
    }

    this.moduleId = this.route.snapshot.paramMap.get('id');
    if (this.moduleId) {
      this.loadModuleForEdit(this.moduleId);
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const value = {
      ...this.form.getRawValue(),
      lessonDate: new Date(this.form.getRawValue().lessonDate).toISOString(),
    };

    if (this.requiresApproval()) {
      this.submitAsApprovalRequest(value);
      return;
    }

    const request$ = this.isEditMode
      ? this.moduleData.update(this.moduleId!, value)
      : this.moduleData.create(value);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.form.markAsPristine();
        this.notification.success(this.isEditMode ? 'Modül güncellendi.' : 'Modül oluşturuldu.');
        this.navigateBack(value.courseId);
      },
      error: () => {
        this.saving.set(false);
        this.notification.error('Modül kaydedilirken bir sorun oluştu.');
      },
    });
  }

  /** İş kuralı: Eğitmenin modül değişikliği doğrudan uygulanmaz, Eğitim Yöneticisi onayına gönderilir. */
  private submitAsApprovalRequest(value: ReturnType<typeof this.form.getRawValue> & { lessonDate: string }): void {
    const instructorId = this.auth.currentInstructorId();
    const request$ =
      this.isEditMode && this.currentModule
        ? this.moduleChangeRequestData.requestUpdate(this.currentModule, value, instructorId)
        : this.moduleChangeRequestData.requestCreate(value.courseId, value, instructorId);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.form.markAsPristine();
        this.notification.success('Değişiklik talebiniz Eğitim Yöneticisi onayına gönderildi.');
        this.navigateBack(value.courseId);
      },
      error: () => {
        this.saving.set(false);
        this.notification.error('Talep gönderilirken bir sorun oluştu.');
      },
    });
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty && !this.saving();
  }

  private navigateBack(courseId: string): void {
    if (this.lockedCourseId()) {
      this.router.navigate(['/kurslar', courseId]);
    } else {
      this.router.navigate(['/moduller']);
    }
  }

  private loadModuleForEdit(id: string): void {
    this.moduleData.getById(id).subscribe((module) => {
      if (!module) {
        this.notification.error('Modül bulunamadı.');
        this.router.navigate(['/moduller']);
        return;
      }
      this.currentModule = module;
      this.form.patchValue({
        courseId: module.courseId,
        title: module.title,
        description: module.description,
        order: module.order,
        durationMinutes: module.durationMinutes,
        status: module.status,
        lessonDate: module.lessonDate.substring(0, 10),
      });
    });
  }
}