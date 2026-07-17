import { BaseEntity } from '../../../core/models';

/** Eğitmen kaydı. Kullanıcı rolü Egitmen olan kişilerle ilişkilidir. */
export interface Instructor extends BaseEntity {
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  expertiseAreas: string[];
  active: boolean;
}