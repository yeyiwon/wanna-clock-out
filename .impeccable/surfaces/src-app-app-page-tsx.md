---
version: 1
slug: "src-app-app-page-tsx"
primary_target: "src/app/(app)/page.tsx"
related_targets: []
---

# Surface: 브리핑 (src/app/(app)/page.tsx) + 앱 셸 전체

Mode: Operate. Build path: code-led (이미지 생성 없음).
Audience/job: 재무 실무자 1명이 출근 전 1~3분 안에 "어제와 무엇이 달라졌고, 왜 중요하고, 내 Notion 기록 중 무엇을 꺼내 쓰고, 다음에 무엇을 확인할지"를 파악한다.
Constraints: 데모·공개 데이터 구분, 숫자마다 출처·기준시점·수집 상태, 빈 데이터는 비워 두고 이유 표시, 상승 적색·하락 청색, 기존 기능 유지.

## Direction contract

THESIS: 아침 변화 데스크 — 화면은 '변화 큐'와 '판단 패널' 두 칸으로 일한다. 카드 격자·KPI 타일 대시보드를 거부하고, 터미널의 밀도와 순서감으로 한 건씩 판단을 끝내게 한다.

OWN-WORLD: 새벽 전 실내광의 짙은 청회색 바탕(#0D1117 계열)에 한 단계 밝은 패널, 1px 냉색 괘선. 색은 의미에만: 상승 적, 하락 청, 지연 호박, 실패 적+✕, 데모 데이터는 라벤더 점선. 네온·발광·그라디언트·그림자 없음. Pretendard 한 가족(숫자는 tabular), 코드·시각은 시스템 모노. 

STORY: 상단 시장 스트립으로 숫자를 훑고 → 변화 큐에서 중요도순 항목을 고르고 → 판단 패널에서 전일·전주·전월 차이, 왜 중요한지, 관련 Notion 기록, 다음 확인을 본 뒤 → Notion 형식 복사 또는 Claude·ChatGPT로 넘긴다.

FIRST VIEWPORT: 48px 상단 바(임시 이름, 날짜·시각, 소스 상태 6개, 데모 표시). 그 아래 전폭 시장 스트립(지표 6~8개: 라벨·값 22px·변동·스파크라인·틱, 세로 괘선 구분). 본문은 좌 40% 변화 큐(01~05 번호 행), 우 60% 판단 패널(선택 항목, 기본 1번). 주 행동은 판단 패널 하단 'Notion 기록 복사'·'이어서 작업'. 모바일은 스트립 가로 스크롤 → 큐 → 탭하면 패널이 아래에서 펼침.

FORM: seed: none (pinned) — 사용자 지정: "새벽 관제실… 전문 금융 정보 터미널을 바탕으로 차분한 분위기, 정교한 타이포그래피, 정보의 우선순위, 자연스러운 화면 전환. 의미 없는 네온·그라디언트·반복 카드는 피하고." Signature interaction: 키보드 j/k(또는 ↑↓)로 큐 이동, 선택 시 판단 패널 150~200ms 교차 전환. Motion grammar: 상태 변화에만, 200ms 이하, reduced-motion 시 즉시.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
