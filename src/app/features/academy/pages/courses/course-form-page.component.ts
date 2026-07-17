import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CourseDataService } from '../../services/course-data.service';
import { CourseStatus } from '../../../../core/models/enums';
import { NotificationService } from '../../../../core/services/notification.service';
import {
  coursePublishValidator,
  courseDateRangeValidator,
  courseYearRangeValidator,
} from '../../../../shared/validators/course-publish.validator';
import { ClampNumberDirective } from '../../../../shared/directives/clamp-number.directive';
import { CanComponentDeactivate } from '../../../../core/guards/unsaved-changes.guard';

type FaqFormGroup = FormGroup<{
  question: FormControl<string>;
  answer: FormControl<string>;
}>;

@Component({
  selector: 'app-course-form-page',
  standalone: true,
  imports: [ReactiveFormsModule, ClampNumberDirective],
  templateUrl: './course-form-page.component.html',
  styleUrl: './course-form-page.component.scss',
})
export class CourseFormPageComponent implements OnInit, CanComponentDeactivate {
  private readonly fb = inject(FormBuilder);
  private readonly courseData = inject(CourseDataService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notification = inject(NotificationService);

  private courseId: string | null = null;

  readonly saving = signal(false);
  readonly statusOptions = Object.values(CourseStatus);

  readonly form = this.fb.nonNullable.group(
    {
      title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
      description: ['', [Validators.required, Validators.minLength(20), Validators.maxLength(1000)]],
      category: ['', [Validators.required, Validators.maxLength(50)]],
      instructorId: ['', [Validators.required, Validators.maxLength(50)]],
      status: [CourseStatus.Taslak, Validators.required],
      startDate: ['', Validators.required],
      endDate: ['', Validators.required],
      capacity: [10, [Validators.required, Validators.min(1), Validators.max(500)]],
      passingScore: [50, [Validators.required, Validators.min(0), Validators.max(100)]],
      minAttendanceRate: [70, [Validators.required, Validators.min(0), Validators.max(100)]],
      learningOutcomes: this.fb.nonNullable.array<string>([]),
      requiredTools: this.fb.nonNullable.array<string>([]),
      faqs: this.fb.nonNullable.array<FaqFormGroup>([]),
    },
    { validators: [coursePublishValidator, courseDateRangeValidator, courseYearRangeValidator] },
  );

  ngOnInit(): void {
    this.courseId = this.route.snapshot.paramMap.get('id');
    if (this.courseId) {
      this.loadCourseForEdit(this.courseId);
    }
  }

  get isEditMode(): boolean {
    return this.courseId !== null;
  }

  get missingPublishFields(): string[] {
    return this.form.errors?.['coursePublishRequiresFields'] ?? [];
  }

  addLearningOutcome(value = ''): void {
    this.form.controls.learningOutcomes.push(
      this.fb.nonNullable.control(value, [Validators.required, Validators.maxLength(200)]),
    );
  }

  removeLearningOutcome(index: number): void {
    this.form.controls.learningOutcomes.removeAt(index);
  }

  addRequiredTool(value = ''): void {
    this.form.controls.requiredTools.push(
      this.fb.nonNullable.control(value, [Validators.required, Validators.maxLength(200)]),
    );
  }

  removeRequiredTool(index: number): void {
    this.form.controls.requiredTools.removeAt(index);
  }

  addFaq(question = '', answer = ''): void {
    this.form.controls.faqs.push(this.createFaqGroup(question, answer));
  }

  removeFaq(index: number): void {
    this.form.controls.faqs.removeAt(index);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const value = this.form.getRawValue();
    const payload = {
      ...value,
      startDate: new Date(value.startDate).toISOString(),
      endDate: new Date(value.endDate).toISOString(),
      tags: [],
    };

    const request$ = this.isEditMode
      ? this.courseData.update(this.courseId!, payload)
      : this.courseData.create(payload);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.form.markAsPristine();
        this.notification.success(this.isEditMode ? 'Kurs güncellendi.' : 'Kurs oluşturuldu.');
        this.router.navigate(['/kurslar']);
      },
      error: () => {
        this.saving.set(false);
        this.notification.error('Kurs kaydedilirken bir sorun oluştu.');
      },
    });
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty && !this.saving();
  }

  private createFaqGroup(question = '', answer = ''): FaqFormGroup {
    return this.fb.nonNullable.group({
      question: [question, [Validators.required, Validators.maxLength(200)]],
      answer: [answer, [Validators.required, Validators.maxLength(500)]],
    });
  }

  private loadCourseForEdit(id: string): void {
    this.courseData.getById(id).subscribe((course) => {
      if (!course) {
        this.notification.error('Kurs bulunamadı.');
        this.router.navigate(['/kurslar']);
        return;
      }
      this.form.patchValue({
        title: course.title,
        description: course.description,
        category: course.category,
        instructorId: course.instructorId,
        status: course.status,
        startDate: course.startDate.substring(0, 10),
        endDate: course.endDate.substring(0, 10),
        capacity: course.capacity,
        passingScore: course.passingScore,
        minAttendanceRate: course.minAttendanceRate,
      });

      this.form.controls.learningOutcomes.clear();
      (course.learningOutcomes ?? []).forEach((item) => this.addLearningOutcome(item));

      this.form.controls.requiredTools.clear();
      (course.requiredTools ?? []).forEach((item) => this.addRequiredTool(item));

      this.form.controls.faqs.clear();
      (course.faqs ?? []).forEach((faq) => this.addFaq(faq.question, faq.answer));
    });
  }
}