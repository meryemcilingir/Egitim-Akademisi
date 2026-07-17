import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { InstructorDataService } from '../../services/instructor-data.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { CanComponentDeactivate } from '../../../../core/guards/unsaved-changes.guard';

const PHONE_PATTERN = /^5\d{9}$/;

@Component({
  selector: 'app-instructor-form-page',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './instructor-form-page.component.html',
  styleUrl: './instructor-form-page.component.scss',
})
export class InstructorFormPageComponent implements OnInit, CanComponentDeactivate {
  private readonly fb = inject(FormBuilder);
  private readonly instructorData = inject(InstructorDataService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notification = inject(NotificationService);

  private instructorId: string | null = null;

  readonly saving = signal(false);

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
    phone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
    expertiseAreas: ['', Validators.required],
    active: [true],
  });

  ngOnInit(): void {
    this.instructorId = this.route.snapshot.paramMap.get('id');
    if (this.instructorId) {
      this.loadInstructorForEdit(this.instructorId);
    }
  }

  get isEditMode(): boolean {
    return this.instructorId !== null;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const raw = this.form.getRawValue();
    const expertiseAreas = raw.expertiseAreas
      .split(',')
      .map((area) => area.trim())
      .filter((area) => area.length > 0);

    const request$ = this.isEditMode
      ? this.instructorData.update(this.instructorId!, {
          fullName: raw.fullName,
          email: raw.email,
          phone: raw.phone,
          expertiseAreas,
          active: raw.active,
        })
      : this.instructorData.create({
          fullName: raw.fullName,
          email: raw.email,
          phone: raw.phone,
          expertiseAreas,
          active: raw.active,
          userId: `user-${crypto.randomUUID()}`,
        });

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.form.markAsPristine();
        this.notification.success(this.isEditMode ? 'Eğitmen güncellendi.' : 'Eğitmen oluşturuldu.');
        this.router.navigate(['/egitmenler']);
      },
      error: () => {
        this.saving.set(false);
        this.notification.error('Eğitmen kaydedilirken bir sorun oluştu.');
      },
    });
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty && !this.saving();
  }

  private loadInstructorForEdit(id: string): void {
    this.instructorData.getById(id).subscribe((instructor) => {
      if (!instructor) {
        this.notification.error('Eğitmen bulunamadı.');
        this.router.navigate(['/egitmenler']);
        return;
      }
      this.form.patchValue({
        fullName: instructor.fullName,
        email: instructor.email,
        phone: instructor.phone,
        expertiseAreas: instructor.expertiseAreas.join(', '),
        active: instructor.active,
      });
    });
  }
}
