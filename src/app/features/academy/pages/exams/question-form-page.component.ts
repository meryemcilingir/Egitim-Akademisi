import { Component, inject, OnInit, signal } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { switchMap } from 'rxjs/operators';
import { QuestionDataService } from '../../services/question-data.service';
import { ExamDataService } from '../../services/exam-data.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ClampNumberDirective } from '../../../../shared/directives/clamp-number.directive';
import { CanComponentDeactivate } from '../../../../core/guards/unsaved-changes.guard';
import { QuestionStatus, QuestionType } from '../../../../core/models/enums';
import { uniqueOptionsValidator } from '../../../../shared/validators/unique-options.validator';

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 5;

@Component({
  selector: 'app-question-form-page',
  standalone: true,
  imports: [ReactiveFormsModule, ClampNumberDirective],
  templateUrl: './question-form-page.component.html',
  styleUrl: './question-form-page.component.scss',
})
export class QuestionFormPageComponent implements OnInit, CanComponentDeactivate {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly questionData = inject(QuestionDataService);
  private readonly examData = inject(ExamDataService);
  private readonly notification = inject(NotificationService);

  readonly QuestionType = QuestionType;
  readonly examId = this.route.snapshot.paramMap.get('id')!;
  private readonly questionId = this.route.snapshot.paramMap.get('questionId');
  readonly saving = signal(false);

  readonly form = this.fb.nonNullable.group({
    type: [QuestionType.CoktanSecmeli, Validators.required],
    text: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(300)]],
    points: [10, [Validators.required, Validators.min(1), Validators.max(100)]],
    options: this.fb.array(
      [
        this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(150)]),
        this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(150)]),
      ],
      { validators: uniqueOptionsValidator },
    ),
    correctOptionIndex: [0, Validators.required],
  });

  get options(): FormArray {
    return this.form.controls.options;
  }

  get isEditMode(): boolean {
    return this.questionId !== null;
  }

  ngOnInit(): void {
    this.form.controls.type.valueChanges.subscribe((type) => {
      if (type === QuestionType.DogruYanlis) {
        this.setFixedTrueFalseOptions();
      }
    });

    if (this.questionId) {
      this.loadQuestionForEdit(this.questionId);
    }
  }

  canAddOption(): boolean {
    return this.form.controls.type.value === QuestionType.CoktanSecmeli && this.options.length < MAX_OPTIONS;
  }

  canRemoveOption(): boolean {
    return this.form.controls.type.value === QuestionType.CoktanSecmeli && this.options.length > MIN_OPTIONS;
  }

  addOption(): void {
    this.options.push(this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(150)]));
  }

  removeOption(index: number): void {
    this.options.removeAt(index);
    if (this.form.controls.correctOptionIndex.value >= this.options.length) {
      this.form.controls.correctOptionIndex.setValue(0);
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const value = this.form.getRawValue();
    const optionsWithIds = value.options.map((text: string, index: number) => ({
      id: `opt-${Date.now()}-${index}`,
      text,
    }));

    if (this.isEditMode) {
      this.updateExistingQuestion(optionsWithIds, value);
    } else {
      this.createNewQuestion(optionsWithIds, value);
    }
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty && !this.saving();
  }

  private createNewQuestion(
    optionsWithIds: { id: string; text: string }[],
    value: ReturnType<typeof this.form.getRawValue>,
  ): void {
    const payload = {
      examId: this.examId,
      type: value.type,
      text: value.text,
      options: optionsWithIds,
      correctOptionId: optionsWithIds[value.correctOptionIndex].id,
      points: value.points,
      status: QuestionStatus.Aktif,
    };

    this.questionData
      .create(payload)
      .pipe(
        switchMap((newQuestion) =>
          this.examData.getById(this.examId).pipe(
            switchMap((exam) => {
              const updatedIds = [...(exam?.questionIds ?? []), newQuestion.id];
              return this.examData.update(this.examId, { questionIds: updatedIds });
            }),
          ),
        ),
      )
      .subscribe({
        next: () => this.onSaveSuccess('Soru eklendi.'),
        error: () => this.onSaveError(),
      });
  }

  private updateExistingQuestion(
    optionsWithIds: { id: string; text: string }[],
    value: ReturnType<typeof this.form.getRawValue>,
  ): void {
    const payload = {
      type: value.type,
      text: value.text,
      options: optionsWithIds,
      correctOptionId: optionsWithIds[value.correctOptionIndex].id,
      points: value.points,
    };

    this.questionData.update(this.questionId!, payload).subscribe({
      next: () => this.onSaveSuccess('Soru güncellendi.'),
      error: () => this.onSaveError(),
    });
  }

  private onSaveSuccess(message: string): void {
    this.saving.set(false);
    this.form.markAsPristine();
    this.notification.success(message);
    this.router.navigate(['/sinavlar', this.examId, 'sorular']);
  }

  private onSaveError(): void {
    this.saving.set(false);
    this.notification.error('Soru kaydedilirken bir sorun oluştu.');
  }

  private loadQuestionForEdit(id: string): void {
    this.questionData.getById(id).subscribe((question) => {
      if (!question) {
        this.notification.error('Soru bulunamadı.');
        this.router.navigate(['/sinavlar', this.examId, 'sorular']);
        return;
      }

      while (this.options.length > 0) {
        this.options.removeAt(0);
      }
      question.options.forEach((option) => {
        this.options.push(this.fb.nonNullable.control(option.text, [Validators.required, Validators.maxLength(150)]));
      });

      const correctIndex = question.options.findIndex((o) => o.id === question.correctOptionId);

      this.form.patchValue({
        type: question.type,
        text: question.text,
        points: question.points,
        correctOptionIndex: correctIndex >= 0 ? correctIndex : 0,
      });
    });
  }

  private setFixedTrueFalseOptions(): void {
    while (this.options.length > 0) {
      this.options.removeAt(0);
    }
    this.options.push(this.fb.nonNullable.control('Doğru', Validators.required));
    this.options.push(this.fb.nonNullable.control('Yanlış', Validators.required));
    this.form.controls.correctOptionIndex.setValue(0);
  }
}