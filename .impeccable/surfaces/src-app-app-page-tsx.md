---
version: 1
slug: "src-app-app-page-tsx"
primary_target: "src/app/(app)/page.tsx"
related_targets: []
---

# Surface: 앱 전체 (홈 src/app/(app)/page.tsx 중심)

Mode: Read + Operate (가이드를 읽고 바로 복사해 쓰는 포털). Build path: code-led.
Audience/job: AI가 처음인 재무 실무자 지인이 Notion 가이드를 따라 개인 설정을 복사하고, 업무 프롬프트를 찾아 ChatGPT·Claude로 넘긴다.
Constraints: Notion이 원본(사본 날짜 표시), 데모·미연결·설정 필요 표시, 데이터 없으면 '확인 불가', 경제 브리핑은 작은 부가 기능.

## Direction contract

THESIS: 드래곤과 함께 보는 AI 업무 수첩 — 문서 덤프나 카드 격자 대시보드를 거부하고, 한 번에 하나의 다음 행동(복사·이동)을 크게 보여주는 가이드북.

OWN-WORLD: 맑은 흰 바탕(#F8FAFC)에 옅은 민트(드래곤 몸 색)와 살구(배·볼) 두 색만. 진한 민트(#157A5A)는 주 행동·선택 상태에만. 둥근 모서리 14~20px, 1px 괘선, 부드러운 그림자(오프셋+블러). Pretendard 한 가족, 숫자 tabular. 아이콘은 같은 선 굵기의 SVG.

STORY: 홈에서 드래곤이 인사 → '처음 3단계'로 개인 설정 복사 → 프롬프트 검색·복사 → ChatGPT·Claude로 이동. 경제 한 줄은 홈 하단 작은 띠, 자세히는 별도 화면.

FIRST VIEWPORT: 좌측 큰 인사말과 검색창(프롬프트 검색, 주 행동), 우측 드래곤(말풍선 포함). 그 아래 '처음 3단계' 가로 진행선(1 설정 복사 → 2 템플릿 하나 실행 → 3 필요하면 자동화). 모바일은 인사 → 검색 → 3단계 세로, 드래곤은 우하단 고정 펫.

FORM: seed: none (pinned) — 사용자 지정: "미니멀하면서 아기자기하고, 귀여운 드래곤 펫과 자연스러운 애니메이션이 있는 인터랙티브 웹… 드래곤 펫은 단순 장식이 아니라 메뉴 안내, 검색, 복사 완료 등의 순간에 자연스럽게 반응". Signature interaction: 펫 반응(메뉴에 마우스·포커스 → 안내 말풍선, 검색 입력 → 생각 중·결과 수, 복사 성공 → 기뻐서 폴짝, 실패 → 걱정). Motion grammar: 화면 전환 페이드업 220ms, 펫 상태 전환 스프링, reduced-motion이면 정지.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
