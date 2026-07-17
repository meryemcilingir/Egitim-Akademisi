import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output,
  computed,
  forwardRef,
  inject,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface FilterSelectOption {
  value: string;
  label: string;
}

/**
 * Native `<select>` yerine kullanılan, tamamen stillendirilebilir açılır liste.
 * Tarayıcının kendi render ettiği option listesi (renk/köşe/gölge vermiyor)
 * yerine, projenin geri kalanıyla aynı görünümde bir panel açar.
 *
 * `[formControl]`/`[(ngModel)]` ile (ControlValueAccessor) YA DA doğrudan
 * `[value]`/`(valueChange)` ile kullanılabilir — liste sayfalarının bir kısmı
 * Reactive Forms, sertifikalar sayfası ise düz signal kullandığı için ikisi
 * de desteklenir.
 */
@Component({
  selector: 'app-filter-select',
  standalone: true,
  templateUrl: './filter-select.component.html',
  styleUrl: './filter-select.component.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FilterSelectComponent),
      multi: true,
    },
  ],
})
export class FilterSelectComponent implements ControlValueAccessor {
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  @Input() options: FilterSelectOption[] = [];
  @Input() placeholder = 'Tümü';

  @Input()
  set value(val: string) {
    this.selected.set(val ?? '');
  }
  get value(): string {
    return this.selected();
  }

  /** `[formControl]` kullanılmadığında, doğrudan `[value]`/`(valueChange)` ile bağlamak için. */
  @Output() readonly valueChange = new EventEmitter<string>();

  readonly selected = signal('');
  readonly open = signal(false);
  readonly disabled = signal(false);

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  readonly selectedLabel = computed(() => {
    const current = this.selected();
    if (!current) {
      return this.placeholder;
    }
    return this.options.find((o) => o.value === current)?.label ?? this.placeholder;
  });

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.open()) {
      return;
    }
    if (!this.elementRef.nativeElement.contains(event.target as Node)) {
      this.close();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.close();
  }

  toggle(): void {
    if (this.disabled()) {
      return;
    }
    this.open.update((isOpen) => !isOpen);
  }

  close(): void {
    if (this.open()) {
      this.open.set(false);
      this.onTouched();
    }
  }

  choose(value: string): void {
    this.selected.set(value);
    this.open.set(false);
    this.onChange(value);
    this.onTouched();
    this.valueChange.emit(value);
  }

  writeValue(value: string): void {
    this.selected.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }
}
