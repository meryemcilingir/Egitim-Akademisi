import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ParticipantDataService } from '../../services/participant-data.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { CanComponentDeactivate } from '../../../../core/guards/unsaved-changes.guard';

const PHONE_PATTERN = /^5\d{9}$/;

@Component({
  selector: 'app-participant-form-page',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './participant-form-page.component.html',
  styleUrl: './participant-form-page.component.scss',
})
export class ParticipantFormPageComponent implements OnInit, CanComponentDeactivate {
  private readonly fb = inject(FormBuilder);
  private readonly participantData = inject(ParticipantDataService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notification = inject(NotificationService);

  private participantId: string | null = null;

  readonly saving = signal(false);

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
    phone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
    active: [true],
  });

  ngOnInit(): void {
    this.participantId = this.route.snapshot.paramMap.get('id');
    if (this.participantId) {
      this.loadParticipantForEdit(this.participantId);
    }
  }

  get isEditMode(): boolean {
    return this.participantId !== null;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const value = this.form.getRawValue();

    const request$ = this.isEditMode
      ? this.participantData.update(this.participantId!, value)
      : this.participantData.create(value);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.form.markAsPristine();
        this.notification.success(this.isEditMode ? 'Katılımcı güncellendi.' : 'Katılımcı oluşturuldu.');
        this.router.navigate(['/katilimcilar']);
      },
      error: () => {
        this.saving.set(false);
        this.notification.error('Katılımcı kaydedilirken bir sorun oluştu.');
      },
    });
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty && !this.saving();
  }

  private loadParticipantForEdit(id: string): void {
    this.participantData.getById(id).subscribe((participant) => {
      if (!participant) {
        this.notification.error('Katılımcı bulunamadı.');
        this.router.navigate(['/katilimcilar']);
        return;
      }
      this.form.patchValue({
        fullName: participant.fullName,
        email: participant.email,
        phone: participant.phone,
        active: participant.active,
      });
    });
  }
}