import { Injectable } from '@angular/core';
import { MockApiService } from '../../../core/services/mock-api.service';
import { StorageService } from '../../../core/services/storage.service';
import { SEED_LESSONS } from '../../../core/services/seed-data';
import { Lesson } from '../models';

/** Modül içi ders içerikleri (video/doküman/canlı oturum) için somut veri servisi. */
@Injectable({ providedIn: 'root' })
export class LessonDataService extends MockApiService<Lesson> {
  constructor(storage: StorageService) {
    super(storage, 'lessons', SEED_LESSONS);
  }
}
