import { Injectable, signal } from '@angular/core';
import { UserRole } from '../models/enums';

/**
 * Gerçek bir backend/login akışı olmadığı için, "hesap seçme" ekranını
 * (Gmail hesap değiştirici gibi) burada simüle ediyoruz. Kullanıcı
 * /giris ekranında bir rol + (Eğitmen/Katılımcı ise) belirli bir hesap
 * seçer; bu seçim burada saklanır.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly loggedInSignal = signal<boolean>(false);
  readonly isLoggedIn = this.loggedInSignal.asReadonly();

  private readonly roleSignal = signal<UserRole>(UserRole.EgitimYoneticisi);
  readonly currentRole = this.roleSignal.asReadonly();

  private readonly instructorIdSignal = signal<string>('');
  readonly currentInstructorId = this.instructorIdSignal.asReadonly();

  private readonly participantIdSignal = signal<string>('');
  readonly currentParticipantId = this.participantIdSignal.asReadonly();

  private readonly displayNameSignal = signal<string>('');
  readonly currentDisplayName = this.displayNameSignal.asReadonly();

  login(role: UserRole, accountId: string, displayName: string): void {
    this.roleSignal.set(role);
    this.displayNameSignal.set(displayName);

    if (role === UserRole.Egitmen) {
      this.instructorIdSignal.set(accountId);
      this.participantIdSignal.set('');
    } else if (role === UserRole.Katilimci) {
      this.participantIdSignal.set(accountId);
      this.instructorIdSignal.set('');
    } else {
      this.instructorIdSignal.set('');
      this.participantIdSignal.set('');
    }

    this.loggedInSignal.set(true);
  }

  logout(): void {
    this.loggedInSignal.set(false);
  }

  hasRole(...roles: UserRole[]): boolean {
    return roles.includes(this.roleSignal());
  }
}