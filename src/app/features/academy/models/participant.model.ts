import { BaseEntity } from '../../../core/models';

/** Katılımcı (kursiyer) kaydı. */
export interface Participant extends BaseEntity {
  fullName: string;
  email: string;
  phone: string;
  active: boolean;
}

export type ParticipantFormValue = Omit<Participant, 'id' | 'createdAt' | 'updatedAt'>;