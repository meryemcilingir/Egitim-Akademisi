import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { CertificateEligibilityFacade } from '../../services/certificate-eligibility.facade';
import { CourseDataService } from '../../services/course-data.service';
import { InstructorDataService } from '../../services/instructor-data.service';
import { AuthService } from '../../../../core/services/auth.service';
import { CertificateStatus } from '../../../../core/models/enums';

interface MyCertificateRow {
  courseId: string;
  courseTitle: string;
  instructorName: string;
  attendanceRate: number;
  issuedAt?: string;
}

/** Katılımcının kendi ürettiği sertifikalarını görüntülediği salt-okunur sayfa. */
@Component({
  selector: 'app-my-certificates-page',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './my-certificates-page.component.html',
  styleUrl: './my-certificates-page.component.scss',
})
export class MyCertificatesPageComponent implements OnInit {
  private readonly facade = inject(CertificateEligibilityFacade);
  private readonly courseData = inject(CourseDataService);
  private readonly instructorData = inject(InstructorDataService);
  private readonly auth = inject(AuthService);

  private courseTitleById = new Map<string, string>();
  private courseInstructorIdById = new Map<string, string>();
  private instructorNameById = new Map<string, string>();

  private readonly coursesLoaded = signal(false);
  private readonly instructorsLoaded = signal(false);

  readonly loading = computed(() => !this.facade.isLoaded() || !this.coursesLoaded() || !this.instructorsLoaded());

  readonly certificates = computed<MyCertificateRow[]>(() => {
    const myId = this.auth.currentParticipantId();
    return this.facade
      .eligibilityList()
      .filter((c) => c.participantId === myId && c.status === CertificateStatus.Uretildi)
      .map((c) => ({
        courseId: c.courseId,
        courseTitle: this.courseTitleById.get(c.courseId) ?? c.courseId,
        instructorName: this.instructorNameById.get(this.courseInstructorIdById.get(c.courseId) ?? '') ?? '—',
        attendanceRate: c.attendanceRate,
        issuedAt: c.issuedAt,
      }))
      .sort((a, b) => new Date(b.issuedAt ?? 0).getTime() - new Date(a.issuedAt ?? 0).getTime());
  });

  ngOnInit(): void {
    this.facade.load();

    this.courseData.getAll().subscribe((courses) => {
      this.courseTitleById = new Map(courses.map((c) => [c.id, c.title]));
      this.courseInstructorIdById = new Map(courses.map((c) => [c.id, c.instructorId]));
      this.coursesLoaded.set(true);
    });

    this.instructorData.getAll().subscribe((instructors) => {
      this.instructorNameById = new Map(instructors.map((i) => [i.id, i.fullName]));
      this.instructorsLoaded.set(true);
    });
  }
}
