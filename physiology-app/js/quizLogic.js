// 채점·피드백 로직 (화면·데이터와 독립된 순수 함수)

// 응답(answers: { [questionId]: 'A'|'B'|'C'|'D' })을 채점
export function gradeQuiz(questions, answers) {
  const results = questions.map(q => ({
    question: q,
    selected: answers[q.id] ?? null,
    correct: answers[q.id] === q.answer,
  }));
  const correctCount = results.filter(r => r.correct).length;
  // 100점 만점 환산 후 정수 반올림 (3문항: 0 / 33 / 67 / 100)
  const score = questions.length ? Math.round((correctCount / questions.length) * 100) : 0;
  return { results, correctCount, total: questions.length, score };
}

// 점수가 min_score ~ max_score 범위에 드는 규칙 반환
export function findFeedback(rules, score) {
  return rules.find(r => score >= r.min && score <= r.max) ?? null;
}
