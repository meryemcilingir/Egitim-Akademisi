import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * İş kuralı: bir sorunun seçenekleri birbirinden farklı olmalıdır.
 * Aynı metne sahip iki şık (boşluk farkı veya büyük/küçük harf farkı hariç)
 * kabul edilemez, çünkü sınavı anlamsız/geçersiz kılar.
 * options FormArray'inin kendisine bağlanır (tekil bir alana değil).
 */
export const uniqueOptionsValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const values = (control.value as string[])
    .map((text) => text.trim().toLowerCase())
    .filter((text) => text !== '');

  const uniqueCount = new Set(values).size;
  return uniqueCount !== values.length ? { duplicateOptions: true } : null;
};