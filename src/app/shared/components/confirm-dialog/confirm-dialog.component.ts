import { Component, HostListener, inject, signal } from '@angular/core';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';

/**
 * Uygulama genelinde tek instance — layout içinde `<app-confirm-dialog />`
 * olarak mount edilir, `ConfirmDialogService.active` signal'ını dinler.
 */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  templateUrl: './confirm-dialog.component.html',
  styleUrl: './confirm-dialog.component.scss',
})
export class ConfirmDialogComponent {
  private readonly service = inject(ConfirmDialogService);

  readonly dialog = this.service.active;
  readonly inputValue = signal('');

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.dialog()) {
      this.cancel();
    }
  }

  confirm(): void {
    this.service.respond(true, this.inputValue());
    this.inputValue.set('');
  }

  cancel(): void {
    this.service.respond(false, '');
    this.inputValue.set('');
  }
}
