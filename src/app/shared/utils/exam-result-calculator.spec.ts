import { calculateExamResultFromCorrectCount, calculateExamResult } from './exam-result-calculator';
import { QuestionStatus, QuestionType } from '../../core/models/enums';
import { Question } from '../../features/academy/models/question.model';

describe('calculateExamResultFromCorrectCount', () => {
  it('tüm sorular doğru yapılınca net puan 100 olmalı ve geçmeli', () => {
    const result = calculateExamResultFromCorrectCount(5, 5, 60);

    expect(result.correctCount).toBe(5);
    expect(result.wrongCount).toBe(0);
    expect(result.netScore).toBe(100);
    expect(result.passed).toBe(true);
  });

  it('hiç doğru yapılmayınca net puan 0 olmalı ve kalmalı', () => {
    const result = calculateExamResultFromCorrectCount(0, 5, 60);

    expect(result.netScore).toBe(0);
    expect(result.passed).toBe(false);
  });

  it('net puan tam olarak geçme notuna eşitse geçmeli (sınır durum)', () => {
    const result = calculateExamResultFromCorrectCount(3, 5, 60);

    expect(result.netScore).toBe(60);
    expect(result.passed).toBe(true);
  });

  it('net puan geçme notunun 1 altındaysa kalmalı (sınır durum)', () => {
    const result = calculateExamResultFromCorrectCount(2, 5, 60);

    expect(result.netScore).toBe(40);
    expect(result.passed).toBe(false);
  });

  it('toplam soru sayısı 0 ise hata fırlatmadan net puanı 0 döndürmeli', () => {
    const result = calculateExamResultFromCorrectCount(0, 0, 60);

    expect(result.netScore).toBe(0);
    expect(result.passed).toBe(false);
  });
});

describe('calculateExamResult (soru bazlı puan ağırlıklı hesaplama)', () => {
  const buildQuestion = (id: string, points: number): Question => ({
    id,
    points,
    correctOptionId: 'a',
    examId: 'e1',
    type: QuestionType.CoktanSecmeli,
    text: 'Test sorusu',
    options: [{ id: 'a', text: 'Seçenek A' }],
    status: QuestionStatus.Aktif,
    createdAt: '',
    updatedAt: '',
  });

  it('farklı puan değerlerine sahip sorularda ağırlıklı net puan hesaplamalı', () => {
    const questions: Question[] = [
      buildQuestion('q1', 34),
      buildQuestion('q2', 33),
      buildQuestion('q3', 33),
    ];
    const answers = [{ questionId: 'q1', selectedOptionId: 'a' }];

    const result = calculateExamResult(questions, answers, 50);

    expect(result.correctCount).toBe(1);
    expect(result.wrongCount).toBe(2);
    expect(result.netScore).toBe(34);
    expect(result.passed).toBe(false);
  });

  it('cevapsız bırakılan soru yanlış sayılmalı', () => {
    const questions: Question[] = [buildQuestion('q1', 100)];
    const answers: { questionId: string; selectedOptionId: string }[] = [];

    const result = calculateExamResult(questions, answers, 50);

    expect(result.wrongCount).toBe(1);
    expect(result.netScore).toBe(0);
  });
});