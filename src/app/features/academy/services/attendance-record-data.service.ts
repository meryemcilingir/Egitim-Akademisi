import { Injectable } from '@angular/core';
import { MockApiService } from '../../../core/services/mock-api.service';
import { StorageService } from '../../../core/services/storage.service';
import { SEED_ATTENDANCE } from '../../../core/services/seed-data';
import { AttendanceRecord } from '../models';

@Injectable({ providedIn: 'root' })
export class AttendanceRecordDataService extends MockApiService<AttendanceRecord> {
  constructor(storage: StorageService) {
    super(storage, 'attendance-records', SEED_ATTENDANCE);
  }
}