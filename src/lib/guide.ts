// Notion 가이드의 화면용 구조. 원본은 Notion이며 이 파일은 2026-11-22 사본이다.
// (Notion API 자동 동기화는 NOTION_TOKEN 설정 후 가능 — 현재 미연결)

export const SNAPSHOT_NOTE = "Notion 사본 · 2026-11-23 대조 · 자동 동기화 없음";
export interface SetupStep {
  id: string;
  title: string;
  lead?: string;
  bullets?: string[];
  promptId?: string; // prompts.ts 의 복사 블록
  note?: string;
  links?: { label: string; url: string }[];
}

/** 첫날 꼭 할 보안 설정 (Notion 메인 가이드 '첫날 꼭 할 설정') */
export const FIRST_DAY: SetupStep = {
  id: "first-day",
  title: "첫날 꼭 — 대화를 학습에 쓰지 않게 끄기",
  lead: "개인 요금제는 기본적으로 대화가 AI 학습에 쓰일 수 있어요. 가상 데이터만 쓰더라도 업무 흐름이 드러나니 꺼 두세요.",
  bullets: [
    "ChatGPT: 설정 › 데이터 제어 › ‘모두를 위한 모델 개선’ 끄기",
    "Claude: Settings › Privacy › ‘Help improve Claude’ 끄기 (끄면 대화 보관 기간도 30일로 줄어듦)",
    "회사에 승인된 업무용 AI(회사 계정 ChatGPT, Excel Copilot 등)가 있다면 실제 자료는 그 도구에서만 다루기",
  ],
  links: [
    { label: "ChatGPT 데이터 제어 공식 안내", url: "https://help.openai.com/en/articles/7730893-data-controls-in-chatgpt" },
    { label: "Claude 학습 설정 공식 안내", url: "https://privacy.claude.com/en/articles/12109829-how-do-i-change-my-model-improvement-privacy-settings" },
  ],
};

export const CHATGPT_SETUP: SetupStep[] = [
  {
    id: "gpt-1",
    title: "처음 한 번 — 이 문장을 ChatGPT에 보내기",
    lead: "AI가 질문을 하나씩 하며 내 프로필과 지침을 만들어 줍니다. 회사 정보는 묻지 않게 되어 있어요.",
    promptId: "s-gpt-onboard",
  },
  {
    id: "gpt-2",
    title: "만들어진 지침 저장하기",
    bullets: [
      "개인 취향·답변 방식 → 설정 › 개인화 › 사용자 지정 지침",
      "업무 전용 규칙 → 별도 프로젝트의 프로젝트 지침",
      "완성된 원본은 개인 Notion에 보관하고, 바뀌면 다시 갱신",
    ],
    note: "설정 메뉴 이름은 계정·앱 버전에 따라 다를 수 있어요.",
  },
  { id: "gpt-3", title: "프로젝트 지침에 업무 규칙 넣기", promptId: "s-gpt-rules" },
  { id: "gpt-4", title: "AI가 더 적극적으로 돕게 하기", lead: "프로젝트 지침 끝에 덧붙이면 좋아요.", promptId: "s-proactive" },
  {
    id: "gpt-5",
    title: "매일 쓰는 짧은 명령",
    bullets: [
      "“오늘 브리핑” — 공개 경제·환율·금리·공시 중요 변화 3개, 공식 출처 포함",
      "“지난주와 비교” — 변화 시작일·이전/현재 상태·실무 영향",
      "“이 업무 줄이자” — 반복 순서를 분석해 가장 쉬운 자동화 제안",
      "“Claude에 넘겨줘” — 가상 입력/출력/검증/주의사항 명세 작성",
    ],
  },
  {
    id: "gpt-6",
    title: "스킬은 꼭 필요할 때만",
    lead: "같은 일을 3번 넘게 반복하고, 입력·순서·결과·검증 기준이 정해졌을 때 만들어요. ChatGPT Skills는 Business·Enterprise·Edu 등 회사·기관용 요금제에서만 쓸 수 있어요. 개인 Free·Plus·Pro는 프로젝트 지침으로 대신하세요.",
    promptId: "s-skill-eval",
    links: [{ label: "ChatGPT Skills 공식 안내", url: "https://help.openai.com/en/articles/20001066-skills-in-chatgpt" }],
  },
];

export const CLAUDE_SETUP: SetupStep[] = [
  {
    id: "cl-1",
    title: "프로젝트 지침 저장하기",
    lead: "ChatGPT가 만들어 준 업무 프로필 요약만 [ ] 자리에 붙여 넣으세요. 긴 대화 기록은 넣지 않아요.",
    promptId: "s-claude-rules",
  },
  {
    id: "cl-2",
    title: "평소 쓰는 짧은 요청",
    bullets: [
      "“엑셀 자동화 만들어줘” — 작업 순서를 말하면 가상 데이터 기반 수식·Power Query 절차",
      "“검수해줘” — 오류 탐지, 합계 검증, 정상 반복 거래 오탐 확인",
      "“더 간단하게” — 설치·코딩 없이 해결하는 대안",
      "“노션 기록용으로 정리해줘” — 완료한 방법·테스트 결과·다음 행동 3줄",
    ],
  },
  {
    id: "cl-3",
    title: "Skills 처음 켜기",
    bullets: [
      "Settings › Capabilities › Create and edit files 켜기",
      "Customize › Skills 로 이동",
      "Excel 스킬부터 켜고 가상 엑셀 샘플로 시험",
      "반복 업무가 정형화된 뒤에만 맞춤 스킬 추가",
    ],
    note: "스킬은 작업 순서를 재사용하는 기능이고, MCP는 외부 자료 연결이에요. 스킬만 켠다고 회사 데이터에 접근하지 않아요.",
    links: [
      { label: "Claude Skills 사용법", url: "https://support.claude.com/en/articles/12512180-use-skills-in-claude" },
      { label: "맞춤 스킬 만들기", url: "https://support.claude.com/en/articles/12512198-how-to-create-custom-skills" },
    ],
  },
  {
    id: "cl-4",
    title: "Notion 연결은 선택",
    lead: "개인 Notion에만 연결해 가상 예제·프롬프트·검증된 방법을 읽게 해요. 회사 파일과는 연결하지 않아요.",
    note: "ChatGPT와 Claude는 채팅 기억을 공유하지 않아요. Notion의 짧은 결정·결과 메모를 공통 기준으로 쓰세요.",
  },
];

