import { Directive, ElementRef, HostListener, inject } from '@angular/core';
import { NgControl } from '@angular/forms';

/**
 * type="number" ve formControlName olan her input'a otomatik uygulanır.
 * Kullanıcı alandan çıktığında (blur), input'un HTML min/max attribute'larının
 * dışında kalan bir değer otomatik olarak sınıra çekilir. Kasıtlı olarak
 * `input` event'i yerine `blur` kullanılır: her tuş vuruşunda clamp edilirse
 * örn. min="5" iken "120" yazmaya çalışırken ilk hane "1" anında 5'e
 * yuvarlanır ve çok haneli değer girmek imkansız hale gelir.
 */
@Directive({
  selector: 'input[type="number"][formControlName]',
  standalone: true,
})
export class ClampNumberDirective {
  private readonly elementRef = inject(ElementRef<HTMLInputElement>);
  private readonly ngControl = inject(NgControl, { self: true });

  @HostListener('blur')
  onBlur(): void {
    const el = this.elementRef.nativeElement;
    const raw = el.value;
    if (raw === '') {
      return;
    }

    const min = el.min !== '' ? Number(el.min) : null;
    const max = el.max !== '' ? Number(el.max) : null;
    const numeric = Number(raw);

    let clamped = numeric;
    if (min !== null && numeric < min) clamped = min;
    if (max !== null && numeric > max) clamped = max;

    if (clamped !== numeric) {
      this.ngControl.control?.setValue(clamped);
    }
  }
}