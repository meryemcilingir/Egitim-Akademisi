import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ExamResultDataService } from '../../services/exam-result-data.service';
import { ExamDataService } from '../../services/exam-data.service';
import { CourseDataService } from '../../services/course-data.service';
import { ParticipantDataService } from '../../services/participant-data.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../../core/services/confirm-dialog.service';
import { AuthService } from '../../../../core/services/auth.service';
import { ClampNumberDirective } from '../../../../shared/directives/clamp-number.directive';
import { CanComponentDeactivate } from '../../../../core/guards/unsaved-changes.guard';
import { calculateExamResultFromCorrectCount } from '../../../../shared/utils/exam-result-calculator';
import { UserRole } from '../../../../core/models/enums';
import { Exam, Participant, Course } from '../../models';

@Component({
  selector: 'app-result-form-page',
  standalone: true,
  imports: [ReactiveFormsModule, ClampNumberDirective],
  templateUrl: './result-form-page.component.html',
  styleUrl: './result-form-page.component.scss',
})
export class ResultFormPageComponent implements OnInit, CanComponentDeactivate {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly resultData = inject(ExamResultDataService);
  private readonly examData = inject(ExamDataService);
  private readonly courseData = inject(CourseDataService);
  private readonly participantData = inject(ParticipantDataService);
  private readonly notification = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly auth = inject(AuthService);

  private readonly allExams = signal<Exam[]>([]);
  readonly participants = signal<Participant[]>([]);
  readonly saving = signal(false);
  readonly selectedExamQuestionCount = signal(0);

  private coursesById = new Map<string, Course>();
  private resultId: string | null = null;

  readonly form = this.fb.nonNullable.group({
    examId: ['', Validators.required],
    participantId: ['', Validators.required],
    correctCount: [0, [Validators.required, Validators.min(0)]],
  });

  get isEditMode(): boolean {
    return this.resultId !== null;
  }

  get exams(): Exam[] {
    const all = this.allExams();
    if (this.auth.hasRole(UserRole.EgitimYoneticisi)) {
      return all;
    }
    const instructorId = this.auth.currentInstructorId();
    return all.filter((exam) => this.coursesById.get(exam.courseId)?.instructorId === instructorId);
  }

  ngOnInit(): void {
    this.examData.getAll().subscribe((exams) => this.allExams.set(exams));
    this.participantData.getAll().subscribe((participants) => this.participants.set(participants));
    this.courseData.getAll().subscribe((courses) => {
      courses.forEach((course) => this.coursesById.set(course.id, course));
    });

    this.form.controls.examId.valueChanges.subscribe((examId) => {
      const exam = this.allExams().find((e) => e.id === examId);
      this.selectedExamQuestionCount.set(exam?.questionIds.length ?? 0);
    });

    this.resultId = this.route.snapshot.paramMap.get('id');
    if (this.resultId) {
      this.loadResultForEdit(this.resultId);
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const exam = this.allExams().find((e) => e.id === value.examId);
    if (!exam) {
      this.notification.error('Seçili sınav bulunamadı veya bu sınav için yetkiniz yok.');
      return;
    }

    const course = this.coursesById.get(exam.courseId);
    const passingScore = course?.passingScore ?? 50;
    const totalQuestions = exam.questionIds.length;

    if (value.correctCount > totalQuestions) {
      this.notification.error(`Doğru sayısı, toplam soru sayısını (${totalQuestions}) geçemez.`);
      return;
    }

    this.saving.set(true);
    const calculation = calculateExamResultFromCorrectCount(value.correctCount, totalQuestions, passingScore);

    if (this.isEditMode) {
      this.resultData
        .editResult(this.resultId!, {
          correctCount: calculation.correctCount,
          wrongCount: calculation.wrongCount,
          netScore: calculation.netScore,
          passed: calculation.passed,
        })
        .subscribe({
          next: () => this.onSaveSuccess(calculation.passed),
          error: () => this.onSaveError(),
        });
    } else {
      this.resultData
        .recordResult({
          examId: exam.id,
          courseId: exam.courseId,
          participantId: value.participantId,
          answers: [],
          correctCount: calculation.correctCount,
          wrongCount: calculation.wrongCount,
          netScore: calculation.netScore,
          passed: calculation.passed,
          completedAt: new Date().toISOString(),
        })
        .subscribe({
          next: () => this.onSaveSuccess(calculation.passed),
          error: () => this.onSaveError(),
        });
    }
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty && !this.saving();
  }

  async deleteResult(): Promise<void> {
  if (!this.resultId) {
    return;
  }
  const confirmed = await this.confirmDialog.confirm({
    title: 'Sonucu sil',
    message: 'Bu sınav sonucunu silmek istediğinize emin misiniz?',
    confirmText: 'Sil',
    danger: true,
  });
  if (!confirmed) {
    return;
  }

  this.resultData.removeResult(this.resultId).subscribe({
    next: () => {
      this.notification.success('Sonuç silindi.');
      this.router.navigate(['/sonuclar']);
    },
    error: () => this.notification.error('Sonuç silinirken bir sorun oluştu.'),
  });
}

  private onSaveSuccess(passed: boolean): void {
    this.saving.set(false);
    this.form.markAsPristine();
    this.notification.success(
      this.isEditMode
        ? 'Sonuç güncellendi.'
        : passed
          ? 'Sonuç kaydedildi: Geçti.'
          : 'Sonuç kaydedildi: Kaldı.',
    );
    this.router.navigate(['/sonuclar']);
  }

  private onSaveError(): void {
    this.saving.set(false);
    this.notification.error('Sonuç kaydedilirken bir sorun oluştu.');
  }

  private loadResultForEdit(id: string): void {
    this.resultData.getById(id).subscribe((result) => {
      if (!result) {
        this.notification.error('Sonuç bulunamadı.');
        this.router.navigate(['/sonuclar']);
        return;
      }
      this.form.patchValue({
        examId: result.examId,
        participantId: result.participantId,
        correctCount: result.correctCount,
      });
    });
  }
}