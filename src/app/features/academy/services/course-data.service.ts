import { Injectable } from '@angular/core';
import { MockApiService } from '../../../core/services/mock-api.service';
import { StorageService } from '../../../core/services/storage.service';
import { SEED_COURSES } from '../../../core/services/seed-data';
import { Course } from '../models';

/**
 * Kurs kataloğu için somut veri servisi.
 * Tüm CRUD/sayfalama mantığı MockApiService'ten miras alınır;
 * burada sadece "hangi veri, nerede saklanıyor" bilgisini veriyoruz.
 */
@Injectable({ providedIn: 'root' })
export class CourseDataService extends MockApiService<Course> {
  constructor(storage: StorageService) {
    super(storage, 'courses', SEED_COURSES);
  }
}