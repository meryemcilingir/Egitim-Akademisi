import { Injectable } from '@angular/core';
import { MockApiService } from '../../../core/services/mock-api.service';
import { StorageService } from '../../../core/services/storage.service';
import { SEED_INSTRUCTORS } from '../../../core/services/seed-data';
import { Instructor } from '../models';

@Injectable({ providedIn: 'root' })
export class InstructorDataService extends MockApiService<Instructor> {
  constructor(storage: StorageService) {
    super(storage, 'instructors', SEED_INSTRUCTORS);
  }
}