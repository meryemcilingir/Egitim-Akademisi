import { FormBuilder, Validators } from '@angular/forms';
import { uniqueOptionsValidator } from './unique-options.validator';

describe('uniqueOptionsValidator', () => {
  const fb = new FormBuilder();

  const buildArray = (values: string[]) =>
    fb.array(
      values.map((v) => fb.nonNullable.control(v, Validators.required)),
      { validators: uniqueOptionsValidator },
    );

  it('tüm seçenekler birbirinden farklıysa geçerlidir', () => {
    const options = buildArray(['Doğru', 'Yanlış', 'Belki']);
    expect(options.errors).toBeNull();
  });

  it('aynı metne sahip iki seçenek varsa geçersizdir', () => {
    const options = buildArray(['Angular', 'React', 'Angular']);
    expect(options.errors?.['duplicateOptions']).toBeTrue();
  });

  it('büyük/küçük harf veya boşluk farkı olan tekrar da yakalanır', () => {
    const options = buildArray(['Angular', ' angular ', 'React']);
    expect(options.errors?.['duplicateOptions']).toBeTrue();
  });

  it('boş seçenekler benzersizlik kontrolüne dahil edilmez', () => {
    const options = buildArray(['', '', 'Angular']);
    expect(options.errors).toBeNull();
  });
});
