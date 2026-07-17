import { FormBuilder } from '@angular/forms';
import { coursePublishValidator, courseDateRangeValidator, courseYearRangeValidator } from './course-publish.validator';
import { CourseStatus } from '../../core/models/enums';

describe('coursePublishValidator', () => {
  const fb = new FormBuilder();

  const buildGroup = (overrides: Partial<Record<string, unknown>> = {}) =>
    fb.group(
      {
        status: CourseStatus.Yayinda,
        title: 'Angular Kursu',
        description: 'Açıklama',
        instructorId: 'ins-1',
        passingScore: 60,
        ...overrides,
      },
      { validators: coursePublishValidator },
    );

  it('taslak durumundaki kurs için zorunlu alan kontrolü yapmaz', () => {
    const group = buildGroup({ status: CourseStatus.Taslak, title: '' });
    expect(group.errors).toBeNull();
  });

  it('yayında olan kursta tüm zorunlu alanlar doluysa geçerlidir', () => {
    const group = buildGroup();
    expect(group.errors).toBeNull();
  });

  it('yayında olan kursta title boşsa geçersizdir ve eksik alanı raporlar', () => {
    const group = buildGroup({ title: '' });
    expect(group.errors?.['coursePublishRequiresFields']).toContain('title');
  });

  it('yayında olan kursta birden fazla alan eksikse hepsini raporlar', () => {
    const group = buildGroup({ title: '', instructorId: '', passingScore: null });
    expect(group.errors?.['coursePublishRequiresFields']).toEqual(
      jasmine.arrayContaining(['title', 'instructorId', 'passingScore']),
    );
  });
});

describe('courseDateRangeValidator', () => {
  const fb = new FormBuilder();

  it('bitiş tarihi başlangıçtan sonraysa geçerlidir', () => {
    const group = fb.group(
      { startDate: '2026-06-01', endDate: '2026-06-10' },
      { validators: courseDateRangeValidator },
    );
    expect(group.errors).toBeNull();
  });

  it('bitiş tarihi başlangıçtan önce veya eşitse geçersizdir', () => {
    const group = fb.group(
      { startDate: '2026-06-10', endDate: '2026-06-01' },
      { validators: courseDateRangeValidator },
    );
    expect(group.errors?.['courseDateRangeInvalid']).toBeTrue();
  });

  it('tarihlerden biri boşsa kontrol yapmaz', () => {
    const group = fb.group({ startDate: '', endDate: '2026-06-01' }, { validators: courseDateRangeValidator });
    expect(group.errors).toBeNull();
  });
});

describe('courseYearRangeValidator', () => {
  const fb = new FormBuilder();

  it('geçerli yıl aralığındaki tarihlerde hata döndürmez', () => {
    const group = fb.group(
      { startDate: '2026-06-01', endDate: '2026-06-10' },
      { validators: courseYearRangeValidator },
    );
    expect(group.errors).toBeNull();
  });

  it('yıl aralık dışındaysa hata döndürür', () => {
    const group = fb.group(
      { startDate: '2010-06-01', endDate: '2026-06-10' },
      { validators: courseYearRangeValidator },
    );
    expect(group.errors?.['courseYearOutOfRange']).toBeTrue();
  });
});
