import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LessonDataService } from '../../services/lesson-data.service';
import { ModuleDataService } from '../../services/module-data.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../../core/services/confirm-dialog.service';
import { Lesson } from '../../models';

const CONTENT_TYPE_LABELS: Record<Lesson['contentType'], string> = {
  VIDEO: 'Video',
  DOKUMAN: 'Doküman',
  CANLI_OTURUM: 'Canlı Oturum',
};

@Component({
  selector: 'app-lesson-bank-page',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './lesson-bank-page.component.html',
  styleUrl: './lesson-bank-page.component.scss',
})
export class LessonBankPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly lessonData = inject(LessonDataService);
  private readonly moduleData = inject(ModuleDataService);
  private readonly notification = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly CONTENT_TYPE_LABELS = CONTENT_TYPE_LABELS;

  readonly moduleId = this.route.snapshot.paramMap.get('id')!;
  readonly moduleTitle = signal<string>('');
  readonly lessons = signal<Lesson[]>([]);
  readonly loading = signal(true);

  ngOnInit(): void {
    this.moduleData.getById(this.moduleId).subscribe((module) => {
      this.moduleTitle.set(module?.title ?? 'Modül');
    });
    this.loadLessons();
  }

  async delete(lesson: Lesson): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Dersi sil',
      message: 'Bu dersi kalıcı olarak silmek istediğinize emin misiniz?',
      confirmText: 'Sil',
      danger: true,
    });
    if (!confirmed) {
      return;
    }

    this.lessonData.delete(lesson.id).subscribe({
      next: () => {
        this.notification.success('Ders silindi.');
        this.loadLessons();
      },
      error: () => this.notification.error('Ders silinirken bir sorun oluştu.'),
    });
  }

  private loadLessons(): void {
    this.loading.set(true);
    this.lessonData.getAll().subscribe((all) => {
      this.lessons.set(
        all.filter((l) => l.moduleId === this.moduleId).sort((a, b) => a.order - b.order),
      );
      this.loading.set(false);
    });
  }
}
