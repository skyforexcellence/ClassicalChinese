import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { questionsFor } from '../question-bank.js';

const lessonData = JSON.parse(readFileSync(new URL('../lesson-data.json', import.meta.url), 'utf8'));
const lessons = lessonData.map((item, index) => ({ id: index + 1, title: item.title }));

describe('文言詞義題庫與閱讀資料', () => {
  it('包含 58 篇各自完整的原文、白話譯文、來源與 10 個詞義', () => {
    expect(lessonData).toHaveLength(58);
    expect(lessonData.map(item => item.id)).toEqual(Array.from({ length: 58 }, (_, index) => index + 1));
    for (const item of lessonData) {
      expect(item.original.trim()).not.toBe('');
      expect(item.translation.trim()).not.toBe('');
      expect(item.sources.length).toBeGreaterThan(0);
      expect(item.vocabulary).toHaveLength(10);
      expect(item.vocabulary.every(entry => entry.term && entry.meaning)).toBe(true);
    }
  });

  it('每篇恰有 10 道以本篇真實字詞及釋義作答的四選一題', () => {
    expect(lessons).toHaveLength(58);
    lessons.forEach((lesson, lessonIndex) => {
      const questions = questionsFor(lesson);
      expect(questions).toHaveLength(10);
      questions.forEach((question, index) => {
        const entry = lessonData[lessonIndex].vocabulary[index];
        expect(question.q).toContain(entry.term);
        expect(question.a).toHaveLength(4);
        expect(new Set(question.a).size).toBe(4);
        expect(question.a[question.ok]).toBe(entry.meaning);
        expect(question.why).toContain(entry.term);
        expect(question.why).toContain(entry.meaning);
      });
    });
  });
});
