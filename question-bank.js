import lessonData from './lesson-data.json';

const allMeanings = [...new Set(lessonData.flatMap(row => row.vocabulary.map(item => item.meaning)))];

function optionsFor(record, entryIndex, lessonId) {
  const correct = record.vocabulary[entryIndex].meaning;
  const inLesson = record.vocabulary
    .filter((_, index) => index !== entryIndex)
    .map(item => item.meaning);
  const candidates = [...new Set([...inLesson, ...allMeanings])]
    .filter(meaning => meaning !== correct);
  const start = (entryIndex * 3 + lessonId + record.title.length) % candidates.length;
  const distractors = [];
  for (let offset = 0; offset < candidates.length && distractors.length < 3; offset += 1) {
    const meaning = candidates[(start + offset) % candidates.length];
    if (!distractors.includes(meaning)) distractors.push(meaning);
  }
  const answers = [...distractors];
  const correctIndex = (entryIndex * 7 + lessonId) % 4;
  answers.splice(correctIndex, 0, correct);
  return { a: answers, ok: correctIndex };
}

export function questionsFor(lesson) {
  const record = lessonData.find(item => item.title === lesson.title);
  if (!record) throw new Error(`找不到「${lesson.title}」的原文與詞語資料。`);
  return record.vocabulary.map((entry, index) => ({
    q: `「${entry.term}」在〈${record.title}〉中最接近哪個意思？`,
    ...optionsFor(record, index, lesson.id),
    why: `「${entry.term}」：${entry.meaning}`,
    id: `${lesson.id}-${index + 1}`,
  }));
}

export function allQuestions(lessons) {
  return lessons.map(lesson => questionsFor(lesson));
}
