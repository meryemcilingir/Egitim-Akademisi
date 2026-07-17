import { Question } from '../../features/academy/models/question.model';
import { ExamAnswer } from '../../features/academy/models/exam-result.model';

export interface ExamResultCalculation {
  correctCount: number;
  wrongCount: number;
  netScore: number; // 0-100
  passed: boolean;
}

/**
 * Bir katılımcının cevaplarını, sorunun doğru cevaplarıyla karşılaştırıp
 * sonucu hesaplar. Saf bir fonksiyondur: hiçbir servise veya Angular
 * bağlamına bağımlı değildir, sadece girdi alıp çıktı üretir — bu yüzden
 * component veya servis içine gömülmek yerine burada, tek başına durur.
 *
 * netScore, soruların kendi puanları (points) toplanarak hesaplanır;
 * eşit ağırlıklı bir "doğru sayısı / toplam soru" oranı DEĞİLDİR, çünkü
 * sorular farklı puan değerlerine sahip olabilir (bkz. seed data'daki
 * PostgreSQL sınavı: 34+33+33 = 100).
 */
export function calculateExamResult(
  questions: Question[],
  answers: ExamAnswer[],
  passingScore: number,
): ExamResultCalculation {
  let correctCount = 0;
  let wrongCount = 0;
  let earnedPoints = 0;
  let totalPoints = 0;

  for (const question of questions) {
    totalPoints += question.points;
    const answer = answers.find((a) => a.questionId === question.id);

    if (!answer) {
      wrongCount++;
      continue;
    }

    if (answer.selectedOptionId === question.correctOptionId) {
      correctCount++;
      earnedPoints += question.points;
    } else {
      wrongCount++;
    }
  }

  const netScore = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;

  return {
    correctCount,
    wrongCount,
    netScore,
    passed: netScore >= passingScore,
  };
}

/**
 * Manuel sonuç girişi için basitleştirilmiş hesaplama: eğitmen/yönetici
 * sadece doğru sayısını girer, toplam soru sayısına oranla net puan
 * hesaplanır. calculateExamResult'ın aksine soru bazlı puan ağırlığı
 * kullanmaz — çünkü hangi sorunun doğru yapıldığı bilgisi elde yok,
 * sadece toplam doğru sayısı var.
 */
export function calculateExamResultFromCorrectCount(
  correctCount: number,
  totalQuestions: number,
  passingScore: number,
): ExamResultCalculation {
  const wrongCount = Math.max(totalQuestions - correctCount, 0);
  const netScore = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  return {
    correctCount,
    wrongCount,
    netScore,
    passed: netScore >= passingScore,
  };
}