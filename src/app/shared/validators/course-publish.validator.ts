import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { CourseStatus } from '../../core/models/enums';

/**
 * İş kuralı: status = Yayinda iken title, description, instructorId ve
 * passingScore alanları boş bırakılamaz.
 * Bu bir "form seviyesi" (cross-field) validator'dır — tek bir kontrolü değil,
 * formun tamamını (birden fazla alanı birlikte) kontrol eder, bu yüzden
 * FormGroup'a validator olarak eklenir, tek bir FormControl'e değil.
 */
export const coursePublishValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const status = control.get('status')?.value;
  if (status !== CourseStatus.Yayinda) {
    return null;
  }

  const requiredFieldsWhenPublished = ['title', 'description', 'instructorId', 'passingScore'];
  const missingFields = requiredFieldsWhenPublished.filter((field) => {
    const value = control.get(field)?.value;
    return value === null || value === undefined || value === '';
  });

  if (missingFields.length === 0) {
    return null;
  }

  return { coursePublishRequiresFields: missingFields };
};
/**
 * İş kuralı: bitiş tarihi, başlangıç tarihinden önce olamaz.
 * Tarih mantığı olmadan bir kurs "başlamadan bitmiş" görünürdü — veri tutarlılığı için.
 */
export const courseDateRangeValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const startDate = control.get('startDate')?.value;
  const endDate = control.get('endDate')?.value;

  if (!startDate || !endDate) {
    return null;
  }

  return new Date(endDate) > new Date(startDate) ? null : { courseDateRangeInvalid: true };
};
const MIN_YEAR = 2020;
const MAX_YEAR = 2035;

/**
 * Tarayıcının native date input'u yıl basamağını her zaman güvenilir şekilde
 * sınırlamadığı için, form seviyesinde ikinci bir güvenlik katmanı olarak
 * yıl aralığını burada da doğruluyoruz. Veri asla geçersiz yılla kaydedilemez.
 */
export const courseYearRangeValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const startDate = control.get('startDate')?.value;
  const endDate = control.get('endDate')?.value;

  const isYearOutOfRange = (dateValue: string): boolean => {
    if (!dateValue) return false;
    const year = new Date(dateValue).getFullYear();
    return year < MIN_YEAR || year > MAX_YEAR;
  };

  if (isYearOutOfRange(startDate) || isYearOutOfRange(endDate)) {
    return { courseYearOutOfRange: true };
  }
  return null;
};