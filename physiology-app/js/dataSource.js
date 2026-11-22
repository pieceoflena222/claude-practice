// =====================================================================
// 데이터 계층 (Data Layer)
// ---------------------------------------------------------------------
// 화면(app.js)은 이 파일이 내보내는 4개 함수만 사용합니다.
//   getTopics()                → 주제 목록
//   getMaterials(topicId)      → 주제별 개념 설명 (sort_order 순)
//   getQuestions(topicId)      → 주제별 퀴즈 문항
//   getFeedbackRules()         → 점수 구간별 피드백 규칙
//
// 현재는 data/*.csv 를 읽는 CsvAdapter 를 사용합니다.
// 실습 E에서는 SupabaseAdapter 의 TODO 부분을 채우고
// 아래 ACTIVE_SOURCE 값만 'supabase' 로 바꾸면 됩니다.
// (Supabase 테이블 이름·컬럼명은 CSV 파일명·헤더와 동일하게 만드는 것을 가정)
// =====================================================================
import { parseCSV } from './csvParser.js';

const ACTIVE_SOURCE = 'csv'; // 'csv' | 'supabase'

// ---------- 공통: 원본 행 → 앱에서 쓰는 형태로 정규화 ----------
const normalize = {
  topic: r => ({
    id: r.topic_id,
    title: r.title,
    objective: r.learning_objective,
    difficulty: r.difficulty,
  }),
  material: r => ({
    id: r.material_id,
    topicId: r.topic_id,
    order: Number(r.sort_order),
    content: r.content,
    example: r.example,
  }),
  question: r => ({
    id: r.question_id,
    topicId: r.topic_id,
    text: r.question_text,
    options: [
      { key: 'A', text: r.option_a },
      { key: 'B', text: r.option_b },
      { key: 'C', text: r.option_c },
      { key: 'D', text: r.option_d },
    ],
    answer: String(r.correct_option).trim().toUpperCase(),
    explanation: r.explanation,
  }),
  rule: r => ({
    id: r.rule_id,
    min: Number(r.min_score),
    max: Number(r.max_score),
    feedback: r.feedback,
    nextStep: r.next_step,
  }),
};

// ---------- CSV 어댑터 (현재 사용) ----------
const CsvAdapter = (() => {
  const cache = {};
  async function load(name) {
    if (!cache[name]) {
      cache[name] = fetch(`./data/${name}.csv`).then(res => {
        if (!res.ok) throw new Error(`${name}.csv 를 불러오지 못했습니다 (HTTP ${res.status})`);
        return res.text();
      }).then(parseCSV);
    }
    return cache[name];
  }
  return {
    topics: () => load('topics'),
    materials: async topicId => (await load('materials')).filter(r => r.topic_id === topicId),
    questions: async topicId => (await load('questions')).filter(r => r.topic_id === topicId),
    feedbackRules: () => load('feedback_rules'),
  };
})();

// ---------- Supabase 어댑터 (실습 E에서 구현) ----------
// 예시 구현 방향:
//   import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
//   const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
//   topics: async () => (await supabase.from('topics').select('*').order('topic_id')).data
//   materials: async id => (await supabase.from('materials').select('*').eq('topic_id', id)).data
const SupabaseAdapter = {
  topics: async () => { throw new Error('Supabase 어댑터가 아직 구현되지 않았습니다 (실습 E).'); },
  materials: async () => { throw new Error('Supabase 어댑터가 아직 구현되지 않았습니다 (실습 E).'); },
  questions: async () => { throw new Error('Supabase 어댑터가 아직 구현되지 않았습니다 (실습 E).'); },
  feedbackRules: async () => { throw new Error('Supabase 어댑터가 아직 구현되지 않았습니다 (실습 E).'); },
};

const adapter = ACTIVE_SOURCE === 'supabase' ? SupabaseAdapter : CsvAdapter;

// ---------- 화면에서 사용하는 공개 API ----------
export async function getTopics() {
  return (await adapter.topics()).map(normalize.topic);
}

export async function getMaterials(topicId) {
  return (await adapter.materials(topicId))
    .map(normalize.material)
    .sort((a, b) => a.order - b.order);
}

export async function getQuestions(topicId) {
  return (await adapter.questions(topicId)).map(normalize.question);
}

export async function getFeedbackRules() {
  return (await adapter.feedbackRules())
    .map(normalize.rule)
    .sort((a, b) => a.min - b.min);
}
