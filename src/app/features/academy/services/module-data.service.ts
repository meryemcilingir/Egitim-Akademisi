import { Injectable } from '@angular/core';
import { MockApiService } from '../../../core/services/mock-api.service';
import { StorageService } from '../../../core/services/storage.service';
import { SEED_MODULES } from '../../../core/services/seed-data';
import { CourseModule } from '../models';

/** Ders/modül kataloğu için somut veri servisi. CRUD mantığı MockApiService'ten miras. */
@Injectable({ providedIn: 'root' })
export class ModuleDataService extends MockApiService<CourseModule> {
  constructor(storage: StorageService) {
    super(storage, 'course-modules', SEED_MODULES);
  }
}