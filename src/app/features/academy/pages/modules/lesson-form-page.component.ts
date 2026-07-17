import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { LessonDataService } from '../../services/lesson-data.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { CanComponentDeactivate } from '../../../../core/guards/unsaved-changes.guard';

@Component({
  selector: 'app-lesson-form-page',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './lesson-form-page.component.html',
  styleUrl: './lesson-form-page.component.scss',
})
export class LessonFormPageComponent implements OnInit, CanComponentDeactivate {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly lessonData = inject(LessonDataService);
  private readonly notification = inject(NotificationService);

  readonly moduleId = this.route.snapshot.paramMap.get('id')!;
  private readonly lessonId = this.route.snapshot.paramMap.get('lessonId');
  readonly saving = signal(false);

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]],
    contentType: ['VIDEO' as 'VIDEO' | 'DOKUMAN' | 'CANLI_OTURUM', Validators.required],
    contentUrl: ['', [Validators.required, Validators.maxLength(300)]],
    order: [1, [Validators.required, Validators.min(1)]],
    durationMinutes: [15, [Validators.required, Validators.min(1), Validators.max(600)]],
  });

  get isEditMode(): boolean {
    return this.lessonId !== null;
  }

  ngOnInit(): void {
    if (this.lessonId) {
      this.lessonData.getById(this.lessonId).subscribe((lesson) => {
        if (!lesson) {
          this.notification.error('Ders bulunamadı.');
          this.router.navigate(['/moduller', this.moduleId, 'dersler']);
          return;
        }
        this.form.patchValue({
          title: lesson.title,
          contentType: lesson.contentType,
          contentUrl: lesson.contentUrl,
          order: lesson.order,
          durationMinutes: lesson.durationMinutes,
        });
      });
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const value = this.form.getRawValue();

    const request$ = this.isEditMode
      ? this.lessonData.update(this.lessonId!, value)
      : this.lessonData.create({ ...value, moduleId: this.moduleId });

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.form.markAsPristine();
        this.notification.success(this.isEditMode ? 'Ders güncellendi.' : 'Ders eklendi.');
        this.router.navigate(['/moduller', this.moduleId, 'dersler']);
      },
      error: () => {
        this.saving.set(false);
        this.notification.error('Ders kaydedilirken bir sorun oluştu.');
      },
    });
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty && !this.saving();
  }
}
