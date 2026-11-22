# 기초 인체생리학 학습 도우미

주제 선택 → 개념 설명 → 주제별 3문항 퀴즈 → 정답·해설·점수별 피드백 순서의 학습지원 웹앱입니다.
HTML / CSS / Vanilla JS(ES Module)만 사용하며 AI API·빌드 과정이 필요 없습니다.

## 실행 방법

브라우저 보안 정책상 `index.html`을 파일로 직접 열면 CSV를 읽을 수 없으므로 로컬 서버로 실행합니다.

```bash
cd physiology-app
python3 -m http.server 8000
```

접속: http://localhost:8000

## 구조 (데이터 / 화면 분리)

```
physiology-app/
├─ data/                 원본 데이터 (CSV, UTF-8)
│  ├─ topics.csv         주제 6개
│  ├─ materials.csv      개념 설명 12개 (주제당 2개)
│  ├─ questions.csv      문항 18개 (주제당 3개)
│  └─ feedback_rules.csv 점수 구간별 피드백 4개
├─ js/
│  ├─ csvParser.js       CSV 파서
│  ├─ dataSource.js      데이터 계층: getTopics / getMaterials / getQuestions / getFeedbackRules
│  ├─ quizLogic.js       채점·피드백 매칭 (순수 함수)
│  └─ app.js             화면 계층: dataSource.js 함수만 호출
├─ index.html
└─ style.css
```

## 실습 E: Supabase 연결 시

1. Supabase에 CSV와 같은 이름·컬럼의 테이블 4개를 만들고 CSV를 가져옵니다.
2. `js/dataSource.js`의 `SupabaseAdapter` 4개 함수를 구현합니다 (주석에 예시 있음).
3. `ACTIVE_SOURCE`를 `'supabase'`로 바꿉니다. `app.js`(화면)는 수정할 필요가 없습니다.

## 점수 계산

점수 = 정답 수 ÷ 문항 수 × 100 (반올림). 3문항 기준 0 / 33 / 67 / 100점만 나오므로
`feedback_rules.csv`의 F03(70~89점) 구간은 현재 데이터로는 표시되지 않습니다.
