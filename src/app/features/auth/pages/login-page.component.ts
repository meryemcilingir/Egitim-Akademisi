import { Component, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { InstructorDataService } from '../../academy/services/instructor-data.service';
import { ParticipantDataService } from '../../academy/services/participant-data.service';
import { UserRole } from '../../../core/models/enums';
import { Instructor, Participant } from '../../academy/models';

@Component({
  selector: 'app-login-page',
  standalone: true,
  templateUrl: './login-page.component.html',
  styleUrl: './login-page.component.scss',
})
export class LoginPageComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly instructorData = inject(InstructorDataService);
  private readonly participantData = inject(ParticipantDataService);

  readonly UserRole = UserRole;

  readonly instructors = signal<Instructor[]>([]);
  readonly participants = signal<Participant[]>([]);

  readonly viewingAccountsFor = signal<UserRole | null>(null);

  ngOnInit(): void {
    this.instructorData.getAll().subscribe((list) => this.instructors.set(list));
    this.participantData.getAll().subscribe((list) => this.participants.set(list));
  }

  selectRole(role: UserRole): void {
    if (role === UserRole.EgitimYoneticisi) {
      this.auth.login(role, '', 'Eğitim Yöneticisi');
      this.router.navigate(['/dashboard']);
      return;
    }
    this.viewingAccountsFor.set(role);
  }

  selectInstructor(instructor: Instructor): void {
    this.auth.login(UserRole.Egitmen, instructor.id, instructor.fullName);
    this.router.navigate(['/dashboard']);
  }

  selectParticipant(participant: Participant): void {
    this.auth.login(UserRole.Katilimci, participant.id, participant.fullName);
    this.router.navigate(['/dashboard']);
  }

  backToRoleSelection(): void {
    this.viewingAccountsFor.set(null);
  }
}
