import { inject, Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { MockApiService } from '../../../core/services/mock-api.service';
import { StorageService } from '../../../core/services/storage.service';
import { SEED_QUESTIONS } from '../../../core/services/seed-data';
import { Question } from '../models';
import { ExamStatus, QuestionStatus } from '../../../core/models/enums';
import { ExamDataService } from './exam-data.service';

@Injectable({ providedIn: 'root' })
export class QuestionDataService extends MockApiService<Question> {
  private readonly examData = inject(ExamDataService);

  constructor(storage: StorageService) {
    super(storage, 'questions', SEED_QUESTIONS);
  }

  /**
   * İş kuralı: Yayında olan bir sınava bağlı soru kalıcı olarak silinemez;
   * yalnızca pasife alınabilir (bkz. deactivate() kullanımı, sayfa component'inde).
   * MockApiService'in genel delete() metodunu override edip, önce bağlı sınavın
   * durumunu kontrol ediyoruz — yayındaysa hard delete'i engelliyoruz.
   */
  override delete(id: string): Observable<void> {
  return this.getById(id).pipe(
    switchMap((question) => {
      if (!question) {
        return of(void 0);
      }

      // Zaten pasife alınmış bir soru, sınavın durumundan bağımsız olarak silinebilir.
      if (question.status === QuestionStatus.Pasif) {
        return super.delete(id);
      }

      return this.examData.getById(question.examId).pipe(
        switchMap((exam) => {
          if (exam?.status === ExamStatus.Yayinda) {
            return throwError(
              () => new Error('Yayında olan bir sınavın aktif sorusu silinemez. Önce pasife alın.'),
            );
          }
          return super.delete(id);
        }),
      );
    }),
  );
  }}