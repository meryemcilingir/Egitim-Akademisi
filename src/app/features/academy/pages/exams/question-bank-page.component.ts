import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { QuestionDataService } from '../../services/question-data.service';
import { ExamDataService } from '../../services/exam-data.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../../core/services/confirm-dialog.service';
import { Question } from '../../models';
import { QuestionStatus } from '../../../../core/models/enums';

@Component({
  selector: 'app-question-bank-page',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './question-bank-page.component.html',
  styleUrl: './question-bank-page.component.scss',
})
export class QuestionBankPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly questionData = inject(QuestionDataService);
  private readonly examData = inject(ExamDataService);
  private readonly notification = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly QuestionStatus = QuestionStatus;

  readonly examId = this.route.snapshot.paramMap.get('id')!;
  readonly examTitle = signal<string>('');
  readonly questions = signal<Question[]>([]);
  readonly loading = signal(true);

  ngOnInit(): void {
    this.examData.getById(this.examId).subscribe((exam) => {
      this.examTitle.set(exam?.title ?? 'Sınav');
    });
    this.loadQuestions();
  }

  deactivate(question: Question): void {
    this.questionData.update(question.id, { status: QuestionStatus.Pasif }).subscribe({
      next: () => {
        this.notification.success('Soru pasife alındı.');
        this.loadQuestions();
      },
      error: () => this.notification.error('Soru pasife alınırken bir sorun oluştu.'),
    });
  }

  activate(question: Question): void {
    this.questionData.update(question.id, { status: QuestionStatus.Aktif }).subscribe({
      next: () => {
        this.notification.success('Soru aktif edildi.');
        this.loadQuestions();
      },
      error: () => this.notification.error('Soru aktif edilirken bir sorun oluştu.'),
    });
  }

  async delete(question: Question): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Soruyu sil',
      message: 'Bu soruyu kalıcı olarak silmek istediğinize emin misiniz?',
      confirmText: 'Sil',
      danger: true,
    });
    if (!confirmed) {
      return;
    }

    this.questionData.delete(question.id).subscribe({
      next: () => {
        this.notification.success('Soru silindi.');
        this.loadQuestions();
      },
      error: (err: Error) => this.notification.error(err.message),
    });
  }

  private loadQuestions(): void {
    this.loading.set(true);
    this.questionData.getAll().subscribe((all) => {
      this.questions.set(all.filter((q) => q.examId === this.examId));
      this.loading.set(false);
    });
  }
}