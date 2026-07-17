import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ExamDataService } from '../../services/exam-data.service';
import { CourseDataService } from '../../services/course-data.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { AuthService } from '../../../../core/services/auth.service';
import { ClampNumberDirective } from '../../../../shared/directives/clamp-number.directive';
import { CanComponentDeactivate } from '../../../../core/guards/unsaved-changes.guard';
import { ExamStatus, UserRole } from '../../../../core/models/enums';
import { Course } from '../../models';

@Component({
  selector: 'app-exam-form-page',
  standalone: true,
  imports: [ReactiveFormsModule, ClampNumberDirective],
  templateUrl: './exam-form-page.component.html',
  styleUrl: './exam-form-page.component.scss',
})
export class ExamFormPageComponent implements OnInit, CanComponentDeactivate {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly examData = inject(ExamDataService);
  private readonly courseData = inject(CourseDataService);
  private readonly notification = inject(NotificationService);
  private readonly auth = inject(AuthService);

  readonly statusOptions = Object.values(ExamStatus);
  readonly courses = signal<Course[]>([]);
  readonly saving = signal(false);
  /** İş kuralı: eğitmen bir sınavı doğrudan yayınlayamaz; her zaman Taslak olarak kaydedilir, yayına almak Eğitim Yöneticisi'ne aittir. */
  readonly isInstructor = computed(() => this.auth.hasRole(UserRole.Egitmen));

  private examId: string | null = null;
  readonly lockedCourseId = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    courseId: ['', Validators.required],
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    durationMinutes: [40, [Validators.required, Validators.min(5), Validators.max(240)]],
    examDate: ['', Validators.required],
    status: [ExamStatus.Taslak, Validators.required],
  });

  get isEditMode(): boolean {
    return this.examId !== null;
  }

  ngOnInit(): void {
    this.courseData.getAll().subscribe((courses) => this.courses.set(courses));

    if (this.isInstructor()) {
      this.form.controls.status.disable();
    }

    const queryCourseId = this.route.snapshot.queryParamMap.get('courseId');
    if (queryCourseId) {
      this.lockedCourseId.set(queryCourseId);
      this.form.controls.courseId.setValue(queryCourseId);
    }

    this.examId = this.route.snapshot.paramMap.get('id');
    if (this.examId) {
      this.loadExamForEdit(this.examId);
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
      examDate: new Date(this.form.getRawValue().examDate).toISOString(),
    };

    const request$ = this.isEditMode
      ? this.examData.update(this.examId!, value)
      : this.examData.create({ ...value, questionIds: [] });

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.form.markAsPristine();
        this.notification.success(this.isEditMode ? 'Sınav güncellendi.' : 'Sınav oluşturuldu.');
        this.navigateBack(value.courseId);
      },
      error: () => {
        this.saving.set(false);
        this.notification.error('Sınav kaydedilirken bir sorun oluştu.');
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
      this.router.navigate(['/sinavlar']);
    }
  }

  private loadExamForEdit(id: string): void {
    this.examData.getById(id).subscribe((exam) => {
      if (!exam) {
        this.notification.error('Sınav bulunamadı.');
        this.router.navigate(['/sinavlar']);
        return;
      }
      this.form.patchValue({
        courseId: exam.courseId,
        title: exam.title,
        durationMinutes: exam.durationMinutes,
        examDate: exam.examDate.substring(0, 10),
        status: exam.status,
      });
    });
  }
}