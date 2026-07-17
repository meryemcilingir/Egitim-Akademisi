import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { InstructorDataService } from '../../services/instructor-data.service';
import { CourseDataService } from '../../services/course-data.service';
import { ConfirmDialogService } from '../../../../core/services/confirm-dialog.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { CourseStatus } from '../../../../core/models/enums';
import { Course, Instructor } from '../../models';

const STATUS_LABELS: Record<CourseStatus, string> = {
  [CourseStatus.Taslak]: 'Taslak',
  [CourseStatus.Yayinda]: 'Yayında',
  [CourseStatus.Arsivlendi]: 'Arşivlendi',
};

const STATUS_MODIFIERS: Record<CourseStatus, string> = {
  [CourseStatus.Taslak]: 'taslak',
  [CourseStatus.Yayinda]: 'yayinda',
  [CourseStatus.Arsivlendi]: 'arsivlendi',
};

@Component({
  selector: 'app-instructor-detail-page',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './instructor-detail-page.component.html',
  styleUrl: './instructor-detail-page.component.scss',
})
export class InstructorDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly instructorData = inject(InstructorDataService);
  private readonly courseData = inject(CourseDataService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly notification = inject(NotificationService);

  readonly STATUS_LABELS = STATUS_LABELS;
  readonly STATUS_MODIFIERS = STATUS_MODIFIERS;

  readonly instructor = signal<Instructor | null>(null);
  readonly courses = signal<Course[]>([]);
  readonly loading = signal(true);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;

    this.instructorData.getById(id).subscribe((instructor) => {
      if (!instructor) {
        this.notification.error('Eğitmen bulunamadı.');
        this.router.navigate(['/egitmenler']);
        return;
      }
      this.instructor.set(instructor);
      this.loading.set(false);
    });

    this.courseData.getAll().subscribe((courses) => {
      this.courses.set(courses.filter((c) => c.instructorId === id));
    });
  }

  async deleteInstructor(): Promise<void> {
    const current = this.instructor();
    if (!current) {
      return;
    }

    if (this.courses().length > 0) {
      await this.confirmDialog.alert({
        title: 'Eğitmen silinemez',
        message: `"${current.fullName}" adlı eğitmenin ${this.courses().length} kursu var. Silmeden önce bu kursları başka bir eğitmene atayın veya kaldırın.`,
      });
      return;
    }

    const confirmed = await this.confirmDialog.confirm({
      title: 'Eğitmeni sil',
      message: `"${current.fullName}" adlı eğitmeni silmek istediğinize emin misiniz?`,
      confirmText: 'Sil',
      danger: true,
    });
    if (!confirmed) {
      return;
    }

    this.instructorData.delete(current.id).subscribe({
      next: () => {
        this.notification.success('Eğitmen silindi.');
        this.router.navigate(['/egitmenler']);
      },
      error: () => this.notification.error('Eğitmen silinirken bir sorun oluştu.'),
    });
  }
}
