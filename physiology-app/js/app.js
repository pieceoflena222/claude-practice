// =====================================================================
// 화면 계층 (UI Layer)
// 데이터는 반드시 dataSource.js 의 함수로만 가져옵니다.
// 흐름: 주제 선택 → 개념 설명 → 퀴즈(3문항) → 결과(정답·해설·피드백)
// =====================================================================
import { getTopics, getMaterials, getQuestions, getFeedbackRules } from './dataSource.js';
import { gradeQuiz, findFeedback } from './quizLogic.js';

const app = document.getElementById('app');
const steps = document.querySelectorAll('.stepper li');

const state = {
  topic: null,
  questions: [],
  answers: {},
  current: 0,
};

// ---------- 유틸 ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

function setStep(n) {
  steps.forEach((li, i) => {
    li.classList.toggle('active', i === n);
    li.classList.toggle('done', i < n);
  });
}

function render(html) {
  app.innerHTML = html;
  app.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderError(err) {
  render(`
    <section class="card error">
      <h2>데이터를 불러오지 못했습니다</h2>
      <p>${esc(err.message)}</p>
      <p class="muted">index.html 을 파일로 직접 열면 CSV를 읽을 수 없습니다. README의 실행 방법(로컬 서버)을 확인하세요.</p>
      <button class="btn" data-action="home">처음으로</button>
    </section>`);
}

// ---------- 1. 주제 선택 ----------
async function showTopics() {
  setStep(0);
  state.topic = null;
  const topics = await getTopics();
  render(`
    <section>
      <h2 class="section-title">학습할 주제를 선택하세요</h2>
      <p class="muted">주제마다 개념 설명 2개와 확인 퀴즈 3문항이 있습니다.</p>
      <div class="topic-grid">
        ${topics.map(t => `
          <button class="topic-card" data-topic="${esc(t.id)}">
            <span class="badge ${t.difficulty === '응용' ? 'badge-apply' : 'badge-basic'}">${esc(t.difficulty)}</span>
            <span class="topic-id">${esc(t.id)}</span>
            <strong class="topic-title">${esc(t.title)}</strong>
            <span class="topic-obj">${esc(t.objective)}</span>
          </button>`).join('')}
      </div>
    </section>`);
  app.querySelectorAll('[data-topic]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.topic = topics.find(t => t.id === btn.dataset.topic);
      showMaterials().catch(renderError);
    });
  });
}

// ---------- 2. 개념 설명 ----------
async function showMaterials() {
  setStep(1);
  const materials = await getMaterials(state.topic.id);
  render(`
    <section>
      <p class="crumb">${esc(state.topic.id)} · ${esc(state.topic.difficulty)}</p>
      <h2 class="section-title">${esc(state.topic.title)}</h2>
      <div class="objective"><strong>학습 목표</strong> ${esc(state.topic.objective)}</div>
      <ol class="material-list">
        ${materials.map((m, i) => `
          <li class="card material">
            <span class="num">개념 ${i + 1}</span>
            <p class="content">${esc(m.content)}</p>
            <p class="example"><span>예시·적용</span>${esc(m.example)}</p>
          </li>`).join('')}
      </ol>
      ${materials.length ? '' : '<p class="muted">이 주제의 학습자료가 없습니다.</p>'}
      <div class="actions">
        <button class="btn ghost" data-action="home">← 주제 다시 선택</button>
        <button class="btn" id="start-quiz">개념 확인 완료 · 퀴즈 시작 →</button>
      </div>
    </section>`);
  document.getElementById('start-quiz').addEventListener('click', () => startQuiz().catch(renderError));
}

// ---------- 3. 퀴즈 ----------
async function startQuiz() {
  state.questions = (await getQuestions(state.topic.id)).slice(0, 3);
  state.answers = {};
  state.current = 0;
  if (!state.questions.length) {
    renderError(new Error('이 주제에 등록된 문항이 없습니다.'));
    return;
  }
  showQuestion();
}

function showQuestion() {
  setStep(2);
  const q = state.questions[state.current];
  const total = state.questions.length;
  const isLast = state.current === total - 1;
  const selected = state.answers[q.id];

  render(`
    <section>
      <p class="crumb">${esc(state.topic.title)}</p>
      <div class="progress" aria-label="진행률">
        <div class="bar" style="width:${((state.current + 1) / total) * 100}%"></div>
      </div>
      <p class="q-count">문항 ${state.current + 1} / ${total}</p>
      <fieldset class="card question">
        <legend>${esc(q.text)}</legend>
        ${q.options.map(o => `
          <label class="option ${selected === o.key ? 'selected' : ''}">
            <input type="radio" name="opt" value="${o.key}" ${selected === o.key ? 'checked' : ''}>
            <span class="key">${o.key}</span>
            <span>${esc(o.text)}</span>
          </label>`).join('')}
      </fieldset>
      <div class="actions">
        <button class="btn ghost" id="prev" ${state.current === 0 ? 'disabled' : ''}>← 이전</button>
        <button class="btn" id="next" ${selected ? '' : 'disabled'}>${isLast ? '제출하고 결과 보기' : '다음 →'}</button>
      </div>
    </section>`);

  app.querySelectorAll('input[name="opt"]').forEach(input => {
    input.addEventListener('change', () => {
      state.answers[q.id] = input.value;
      app.querySelectorAll('.option').forEach(l => l.classList.toggle('selected', l.contains(input)));
      document.getElementById('next').disabled = false;
    });
  });
  document.getElementById('prev').addEventListener('click', () => { state.current--; showQuestion(); });
  document.getElementById('next').addEventListener('click', () => {
    if (isLast) showResult().catch(renderError);
    else { state.current++; showQuestion(); }
  });
}

// ---------- 4. 결과 · 해설 · 피드백 ----------
async function showResult() {
  setStep(3);
  const { results, correctCount, total, score } = gradeQuiz(state.questions, state.answers);
  const rule = findFeedback(await getFeedbackRules(), score);
  const optText = (q, key) => q.options.find(o => o.key === key)?.text ?? '';

  render(`
    <section>
      <p class="crumb">${esc(state.topic.title)} · 결과</p>
      <div class="card score-card">
        <div class="score"><span>${score}</span>점</div>
        <p class="score-sub">${total}문항 중 ${correctCount}문항 정답</p>
        ${rule ? `
          <div class="feedback">
            <p class="fb-main">${esc(rule.feedback)}</p>
            <p class="fb-next"><strong>다음 학습</strong> ${esc(rule.nextStep)}</p>
          </div>` : '<p class="muted">해당 점수 구간의 피드백 규칙이 없습니다.</p>'}
      </div>

      <h3 class="sub-title">정답 및 해설</h3>
      <ol class="review-list">
        ${results.map((r, i) => `
          <li class="card review ${r.correct ? 'ok' : 'ng'}">
            <div class="review-head">
              <span class="mark">${r.correct ? '정답' : '오답'}</span>
              <span>문항 ${i + 1}</span>
            </div>
            <p class="review-q">${esc(r.question.text)}</p>
            <p>내 답: <strong>${r.selected ? `${r.selected}. ${esc(optText(r.question, r.selected))}` : '미응답'}</strong></p>
            ${r.correct ? '' : `<p>정답: <strong>${r.question.answer}. ${esc(optText(r.question, r.question.answer))}</strong></p>`}
            <p class="explain"><span>해설</span>${esc(r.question.explanation)}</p>
          </li>`).join('')}
      </ol>

      <div class="actions">
        <button class="btn ghost" id="review">개념 다시 보기</button>
        <button class="btn ghost" id="retry">다시 풀기</button>
        <button class="btn" data-action="home">다른 주제 학습</button>
      </div>
    </section>`);
  document.getElementById('review').addEventListener('click', () => showMaterials().catch(renderError));
  document.getElementById('retry').addEventListener('click', () => startQuiz().catch(renderError));
}

// ---------- 공통 이벤트 ----------
app.addEventListener('click', e => {
  if (e.target.closest('[data-action="home"]')) showTopics().catch(renderError);
});
document.getElementById('home-link').addEventListener('click', e => {
  e.preventDefault();
  showTopics().catch(renderError);
});

showTopics().catch(renderError);
