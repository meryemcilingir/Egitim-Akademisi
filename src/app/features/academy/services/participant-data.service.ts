import { Injectable } from '@angular/core';
import { MockApiService } from '../../../core/services/mock-api.service';
import { StorageService } from '../../../core/services/storage.service';
import { SEED_PARTICIPANTS } from '../../../core/services/seed-data';
import { Participant } from '../models';

@Injectable({ providedIn: 'root' })
export class ParticipantDataService extends MockApiService<Participant> {
  constructor(storage: StorageService) {
    super(storage, 'participants', SEED_PARTICIPANTS);
  }
}