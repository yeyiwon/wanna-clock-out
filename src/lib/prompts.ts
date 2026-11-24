// 사용자 개인 Notion 매뉴얼의 스냅샷 (2026-11-22 Notion에서 읽어옴, 읽기 전용).
// Notion API 연결 전까지는 이 사본을 검색한다. 원문이 바뀌면 이 파일도 갱신해야 한다.

export const NOTION_SNAPSHOT_DATE = "2026-11-22";

export const NOTION_PAGES = {
  main: "https://app.notion.com/p/420aaf785efc819b9eedfd39b4f4510a",
  master: "https://app.notion.com/p/421aaf785efc81db82b8ce711e9d931b",
  deep: "https://app.notion.com/p/420aaf785efc81079713e2bb66393de2",
  best6: "https://app.notion.com/p/420aaf785efc81aa9ee6e0a362f71f29",
  alerts: "https://app.notion.com/p/420aaf785efc814fb135ee4e3f17f1b0",
  chatgpt: "https://app.notion.com/p/420aaf785efc8155b8a5dccdecb0c7e8",
  claude: "https://app.notion.com/p/420aaf785efc8118bd00c19d712e7e6b",
} as const;

export type PromptGroup = "BEST 6" | "정기 알림" | "심화 예제" | "개인 설정" | "Notion 기록" | "기본 템플릿";
export type Tool = "chatgpt" | "claude";

export interface PromptEntry {
  id: string;
  title: string;
  group: PromptGroup;
  tool: Tool;
  page: keyof typeof NOTION_PAGES;
  /** Notion 원문 사본이 아니라 이 사이트가 만든 기본 템플릿 */
  local?: boolean;
  text: string;
  check?: string; // Notion에 적힌 검수 기준
}

export const PROMPTS: PromptEntry[] = [
  {
    id: "w-finance",
    title: "재무·자금 현황 분석",
    group: "기본 템플릿",
    tool: "chatgpt",
    page: "main",
    local: true,
    text: "가상의 재무·자금 현황 자료를 기준으로 분석 방법을 정리해줘.\n유동성·차입금·운전자본을 중심으로 전월 대비 변화를 비교하고,\n위험 신호와 판단 기준, 추가로 확인할 자료를 표로 정리해줘.\n금리 상승·환율 변동이 미칠 영향을 기준·악화 시나리오로 나눠 보여주고,\n확인된 사실과 가정을 구분해줘.",
  },
  {
    id: "w-report",
    title: "경영진·팀장 보고서",
    group: "기본 템플릿",
    tool: "chatgpt",
    page: "main",
    local: true,
    text: "가상 자료를 바탕으로 경영진에게 올릴 보고서 초안을 작성해줘.\n주제는 [보고 주제]야.\n1페이지 요약 형식으로, 결론과 요청 사항을 맨 앞에 두고\n핵심 메시지 3개와 근거 숫자, 위험 요인과 대응, 다음 조치·담당·기한을 정리해줘.\n숫자는 계산식을 함께 보여주고, 확인되지 않은 내용은 '확인 필요'로 표시해줘.",
  },
  {
    id: "w-audit",
    title: "감사·내부통제 대응 체크리스트",
    group: "기본 템플릿",
    tool: "claude",
    page: "main",
    local: true,
    text: "외부감사 기말 감사에 대응하기 위한 체크리스트를 만들어줘.\n대상 영역은 매출·매출채권·재고자산이야.\n영역별로 감사인이 요청할 가능성이 높은 자료, 미리 확인할 통제 절차, 자주 지적되는 사항, 담당·기한 칸을 표로 정리해줘.\n내부회계관리제도 관점의 핵심 통제와 증빙 보관 기준도 함께 적어줘.\n회사 실제 자료는 요청하지 말고 일반적인 기준과 가상 예시로만 설명해줘.",
  },
  {
    id: "b1-merge",
    title: "엑셀 파일 취합",
    group: "BEST 6",
    tool: "claude",
    page: "best6",
    text: "가상 엑셀 파일 3개를 합치는 Power Query 과정을 만들어줘.\n열 이름·날짜 형식을 통일하고 처리 전후 행 수와 금액 합계를 검산해.\n중복·누락·형식 오류는 검토용으로 따로 표시하고 원본은 변경하지 마.",
  },
  {
    id: "b2-pl",
    title: "월간 손익·비용 비교",
    group: "BEST 6",
    tool: "chatgpt",
    page: "best6",
    text: "가상의 3개월 손익 자료로 월별 매출·비용·영업이익·이익률 표를 만들어줘.\n전월 대비 금액·비율 변화와 계산식을 보여주고,\n확인된 원인과 확인이 필요한 가설을 분리해 3줄로 요약해줘.",
  },
  {
    id: "b3-issues",
    title: "공개 경제·회계 이슈 조사",
    group: "BEST 6",
    tool: "chatgpt",
    page: "best6",
    text: "지난 7일 금리·환율·공시·회계 제도 변경 중 상장사 재무팀에\n중요한 변화 3개만 조사해줘. 이전 상태·현재 변화·발표일·시행일·\n공식 원문 링크·실무 영향을 간결하게 정리해줘.",
  },
  {
    id: "b4-voucher",
    title: "전표 오류 검사",
    group: "BEST 6",
    tool: "claude",
    page: "best6",
    text: "가상 전표로 필수값 누락, 증빙번호 중복, 금액 합계·차대 불일치\n검사 규칙을 만들어줘. 정상 반복 거래는 중복 확정하지 말고\n사람이 검토할 후보로 표시해줘. Excel에서 적용할 방법도 알려줘.\n감사 전표 테스트(JET) 관점의 이상 징후도 함께 표시해줘:\n주말·공휴일 전기, 작성자와 승인자가 같은 전표, 끝자리 000인 큰 금액,\n잘 쓰지 않는 계정 조합, 결산일 직전·직후 대량 전표, 수기 전표.",
  },
  {
    id: "b5-time",
    title: "업무시간 절감 방법 평가",
    group: "BEST 6",
    tool: "chatgpt",
    page: "best6",
    text: "내가 반복하는 작업은 [작업 순서]이고 주 [횟수]회, 한 번에 [분] 걸려.\nExcel 기본 기능으로 없앨 수 있는 단계부터 찾아줘.\n자동화 전후의 시간 절감 가정, 오류 위험, 필요한 검증을 비교해줘.\n회사 정보 없이 업무 흐름만 설명할 거야.",
  },
  {
    id: "b6-claude",
    title: "Claude에 구현 맡기기",
    group: "BEST 6",
    tool: "claude",
    page: "best6",
    text: "아래 확정된 업무 개선안을 가상 데이터로 실행 가능한\nExcel/Power Query 방식으로 만들어줘.\n원본 보존, 오류 처리, 재실행 시 중복 방지, 전후 검산,\n테스트 방법과 따라 할 순서를 포함해. 별도 웹사이트는 만들지 마.\n\n[개선안]",
  },
  {
    id: "d1-recon",
    title: "전표·증빙·은행 대사 검증 설계",
    group: "심화 예제",
    tool: "claude",
    page: "deep",
    text: "가상 회계자료를 대상으로 전표·증빙·은행 거래내역의\n대사 절차를 설계해줘.\n증빙번호 중복, 차대 불일치, 누락, 부분입금, 취소,\n결제일 시차, 수수료를 고려해.\n'정상 일치 / 검토 필요 / 미일치'로 구분하고\n각 결과의 판단 근거와 검산 방법을 표시해줘.\n원본은 수정하지 않고 검토용 목록만 만들도록 해.",
    check: "원본 건수·금액 합계, 정상 반복 거래의 오탐, 분개·취소 예외를 사람에게 확인.",
  },
  {
    id: "d2-close",
    title: "결산 관리와 보고서",
    group: "심화 예제",
    tool: "claude",
    page: "deep",
    text: "가상의 상장사 월말 결산을 기준으로\n마감 진행 상태, 누락된 증빙, 승인 대기, 계정 잔액 급변,\n연결조정 미처리 항목을 한눈에 볼 관리표를 설계해줘.\n위험도가 높은 항목부터 정렬하고,\n경영진에게 보고할 핵심 3건과 후속 조치 칸을 만들어줘.",
    check: "마감 전후 차이, 승인 권한, 연결조정·역분개·일회성 항목.",
  },
  {
    id: "d3-cash13",
    title: "13주 현금흐름과 미수·미지급 관리",
    group: "심화 예제",
    tool: "claude",
    page: "deep",
    text: "가상의 13주 현금흐름 예측표를 설계해줘.\n확정 입금·지급과 불확실한 예상 항목을 구분하고,\n미수금 연체, 지급기일 집중, 입금 2주 지연을 반영해.\n기준/보수/악화 시나리오에서 예상 최저 잔액을 비교하고,\n매주 예측과 실제 차이를 기록할 칸을 만들어줘.",
    check: "미수·미지급 중복 집계, 입금 지연, 계약상 지급 조건, 최소 유동성 가정.",
  },
  {
    id: "d4-variance",
    title: "예산·실적 차이와 이상 징후",
    group: "심화 예제",
    tool: "claude",
    page: "deep",
    text: "가상 월별 예산·실적·전년 동기 수치로\n차이 금액과 비율을 비교하는 관리표를 만들어줘.\n물량·가격·환율·원가·일회성·회계상 시점 차이를 분리하고,\n증거 없는 원인 추측은 '확인 필요'로 남겨줘.\n변화가 큰 항목 5개와 다음에 확인할 증빙 종류를 제시해줘.",
    check: "기준 기간, 환율 기준, 계절성, 단위, 중복 원인 배분.",
  },
  {
    id: "d5-standards",
    title: "내부회계·공시 기준 변경",
    group: "심화 예제",
    tool: "chatgpt",
    page: "deep",
    text: "최근 공개된 K-IFRS·외부감사·내부회계·공시 관련\n공식 발표 중 상장사 재무팀에 중요한 변경사항만 찾아줘.\n확정/입법예고/해석을 구분하고,\n발표일·시행일·적용대상·영향 가능 업무·공식 원문을 적어줘.\n직전 확인 결과와 달라진 부분만 우선 표시해줘.",
    check: "실제 회사 적용 범위는 법인 형태·업종·규모·적용 시점에 따라 달라지므로 사내 담당자 또는 전문가 검토.",
  },
  {
    id: "a-daily",
    title: "매일 오전 8시 — 경제·환율·금리·증시",
    group: "정기 알림",
    tool: "chatgpt",
    page: "alerts",
    text: "한국시간 매일 오전 8시에 경제·환율·금리·증시 핵심 브리핑을 보내줘.\n새롭고 중요한 이슈 5개 이내로 압축해줘.\n각 항목마다 기준 날짜·시간, 확인된 수치, 원문 출처,\n핵심 변화와 실무적 의미를 한 줄씩 알려줘.\n전날과 같은 내용은 새로운 변화가 없다면 반복하지 마.",
  },
  {
    id: "a-stock",
    title: "거래일 오후 6시 — 관심 종목·공시",
    group: "정기 알림",
    tool: "chatgpt",
    page: "alerts",
    text: "국내 증시 거래일 한국시간 오후 6시에 관심 종목\n[종목명 또는 종목코드]의 종가, 등락, 주요 공시와 뉴스를 확인해줘.\n공시 원문과 발표 시각을 우선하고, 확인된 사실과 추정은 구분해줘.\n휴장일은 휴장이라고 알려줘. 매매 판단은 대신하지 마.",
  },
  {
    id: "a-regulator",
    title: "월요일 오전 8시 30분 — 금융당국·세무기관 발표",
    group: "정기 알림",
    tool: "chatgpt",
    page: "alerts",
    text: "매주 월요일 한국시간 오전 8시 30분에 지난 7일간\n금융위원회·금융감독원·국세청·한국거래소·한국회계기준원의 공식 발표\n(금융감독원 회계 질의회신 포함) 중\n회계·재무 실무에 중요한 변경사항 최대 5개를 정리해줘.\n발표일·시행일·공식 링크·확인할 일만 적고,\n중요한 새 내용이 없으면 '주요 변경 없음'이라고 알려줘.",
  },
  {
    id: "a-monthly-rules",
    title: "매월 1일 오전 9시 — 회계·세무 제도 변경",
    group: "정기 알림",
    tool: "chatgpt",
    page: "alerts",
    text: "매월 1일 한국시간 오전 9시에 지난달 공개된 국내 주요\n회계·세무 제도 변경사항을 공식 자료 중심으로 요약해줘.\n확정·시행·예고·검토 중인 사항을 구분하고\n발표일, 시행일, 실무에 미치는 영향, 원문 링크를 표시해줘.",
  },
  {
    id: "a-weekly",
    title: "매주 일요일 — 한 주 돌아보기",
    group: "정기 알림",
    tool: "chatgpt",
    page: "alerts",
    text: "매주 일요일 오후 7시에 지난 7일간 공개된 경제·금융 주요 이슈를\n5개 이내로 요약해줘. 전주 대비 달라진 점, 다음 주 일정,\n공식 출처를 정리하고 알림으로 보내줘.\nNotion에 저장된 기록을 실제로 조회할 수 있다면 함께 참고하되,\n조회하지 못하면 조회했다고 말하지 마.",
  },
  {
    id: "a-monthly",
    title: "매월 마지막 날 — 한 달 변화 정리",
    group: "정기 알림",
    tool: "chatgpt",
    page: "alerts",
    text: "매월 마지막 날 오후 7시에 그달 주요 경제·금융·회계 이슈를\n중요도순으로 정리해줘. 금리·환율·증시·제도 변경을 나누어\n핵심 변화, 기준시점, 확인 가능한 출처, 다음 달 주목할 일을 제시해줘.\n중복 뉴스는 합치고 확인 불가한 내용은 빼줘.",
  },
  {
    id: "s-proactive",
    title: "AI가 더 적극적으로 도와주게 설정",
    group: "개인 설정",
    tool: "chatgpt",
    page: "main",
    text: "내 질문에 답하는 데서 끝내지 말고, 더 효율적이고 정확한 방법이 있으면 먼저 제안해줘.\n기존 도구로 충분하면 새 도구를 억지로 추천하지 마.\n내 의견에 무조건 동의하지 말고 시간 절약 효과, 비용, 위험, 실행 난도를 비교해줘.\n한 번 결정하거나 설명한 내용은 불필요하게 반복하지 마.\n답변은 결론과 실행 방법부터 간결하게 쓰고, 실제 적용할 때 필요한 검증 기준도 알려줘.\n내가 미처 생각하지 못한 실용적인 개선안이 있으면 적극적으로 제안해줘.\n실제로 확인하거나 실행하지 않은 것은 완료했다고 말하지 마.\n금액·비율을 계산하면 Excel로 다시 계산할 수 있게 계산식을 함께 보여주고, 기준서·법령은 원문 문단 번호와 링크를 붙여줘.\n회사 기밀 자료는 요청하지 말고 공개 정보와 가상 예제로 도와줘.",
  },
  {
    id: "s-gpt-onboard",
    title: "ChatGPT 처음 한 번 — 개인 비서 설정",
    group: "개인 설정",
    tool: "chatgpt",
    page: "chatgpt",
    text: "너를 내 개인 회계·재무 업무 전략 비서로 설정하고 싶어.\n나는 실무 지식이 있고, AI는 업무시간 단축과 공개 정보 분석에 사용한다.\n먼저 내 담당 분야·반복 업무·사용 도구·원하는 답변 스타일을 하나씩 물어봐.\n회사명, 실제 거래, 내부 금액·계좌·급여·고객정보는 묻지 마.\n답변을 다 들으면\n① 개인 설정용 내 프로필\n② ChatGPT 프로젝트 지침\n③ Claude에 전달할 공통 업무 설명\n을 복사 가능한 형태로 간결하게 작성해줘.\n모르는 부분은 추측하지 말고 미확인으로 남겨.",
  },
  {
    id: "s-gpt-rules",
    title: "ChatGPT 프로젝트 업무 규칙",
    group: "개인 설정",
    tool: "chatgpt",
    page: "chatgpt",
    text: "역할: 회계·재무 실무자의 개인 리서치·업무 개선 파트너.\n목표: 반복 작업 줄이기, 공시·금리·환율·경제 변화 파악, 업무 검토 방법 개선.\n답변: 결론과 실행 순서부터 짧게. 뻔한 조언보다 가능한 대안, 검증 기준, 시간 절감 효과를 제시.\n회계·세무·규정: 발표일·적용일·공식 출처를 확인하고 확정/예정/추측을 구분.\n재무 분석: 비교 기간, 기준일, 전월·전년 대비 변화, 원인 후보, 후속 확인사항 표시.\n도구: Excel/Power Query 등 단순한 방법을 먼저. 구현이 필요하면 Claude에 넘길 명세서 작성.\n지식: 접근 가능한 개인 Notion의 관련 항목만 조회하며 오래된 자료는 최신 기준 확인. 읽지 못하면 읽었다고 하지 않음.\n보안: 회사 실제 장부·거래처·급여·계좌·내부 메일·문서·ERP 데이터를 요청하거나 개인 AI/Notion으로 옮기지 않음. 가상 데이터와 공개 정보만 사용.\n숫자: 금액·비율은 계산식을 함께 제시해 Excel로 다시 계산할 수 있게 함. 기준서·법령은 원문 문단 번호와 링크를 붙임.\n권한: 송금·ERP 등록·승인·신고·외부 발송은 수행하지 않음.",
  },
  {
    id: "s-claude-rules",
    title: "Claude 프로젝트 지침",
    group: "개인 설정",
    tool: "claude",
    page: "claude",
    text: "역할: 회계·재무 실무자의 개인 자동화 설계·검수 도우미.\n사용자 맥락: [ChatGPT가 만든 비민감 업무 프로필 요약을 여기에 붙이기]\n목표: Excel/Power Query 및 필요 시 Python으로 반복작업을 줄이는 검증된 방법 작성.\n먼저 입력 열·출력 파일·판정 규칙·실행 환경을 확인. 빠진 핵심만 질문.\n원본은 읽기 전용, 결과는 별도 생성. 입력/출력 건수·합계 검산, 오류 목록, 재실행 중복 방지, 복구 방법을 포함.\n정상/중복/누락/취소/날짜·금액 오류를 포함한 가상 테스트 자료와 검증법 제시.\n작성만 했는지 실제 테스트했는지 구분하고, 테스트하지 않았으면 실행 완료라고 말하지 않기.\n회계 분개·세무 판단과 승인 여부는 담당자 검토 대상으로 표시.\n금액·비율 계산은 계산식을 함께 보여주고 Excel에서 다시 계산하는 방법을 안내하기.\n회사 파일·ERP·메일·계좌·드라이브를 개인 Claude 또는 MCP에 연결하거나 업로드하지 않기.\n짧은 순서로 설명하고 불필요한 앱·서버·웹사이트 구축은 제안하지 않기.",
  },
  {
    id: "s-claude-skill",
    title: "Claude 맞춤 스킬로 정리하기",
    group: "개인 설정",
    tool: "claude",
    page: "claude",
    text: "내가 반복하는 가상 엑셀 검증 작업을 Claude 맞춤 스킬로 정리해줘.\n언제 사용하는지, 필요한 입력 열, 처리 절차, 결과 파일,\n원본 보존, 건수·금액 검산, 오류와 예외 처리를 정의해줘.\nSkill을 업로드할 수 있는 형식이 필요하면 파일 구성을 안내해줘.\n실제 회사 파일·거래처·계좌는 넣지 마.",
  },
  {
    id: "s-skill-eval",
    title: "반복 작업을 스킬로 만들 가치 판단",
    group: "개인 설정",
    tool: "chatgpt",
    page: "chatgpt",
    text: "이 반복 작업을 재사용할 스킬로 만들 가치가 있는지 판단해줘.\n업무: [가상 업무 절차]\n필요한 입력, 처리 순서, 출력 형태, 검산 기준, 예외와 금지사항을\n정리해줘. 현재 내 ChatGPT에서 스킬을 설치할 수 없다면\n프로젝트 지침으로 재사용할 간단한 버전을 만들어줘.",
  },
  {
    id: "n-library",
    title: "Notion '경제·금융 이슈 라이브러리' 만들기",
    group: "Notion 기록",
    tool: "chatgpt",
    page: "alerts",
    text: "내 개인 Notion에 '경제·금융 이슈 라이브러리'를 만들어줘.\n한 이슈당 한 기록으로 날짜, 요일, 분야, 제목, 핵심 요약,\n원문 링크, 확인할 일, 확인 상태를 저장하고\n캘린더·요일별·월별 보기를 구성해줘.\n같은 원문 URL과 발표일인 기록은 중복 생성하지 마.\n먼저 연결과 쓰기 권한을 확인하고,\n생성하지 못하면 가능한 방법만 안내해줘.\n회사 자료와 회사 계정은 절대 연결하지 마.",
  },
  {
    id: "n-autolog",
    title: "알림 → Notion 자동 기록 가능 여부 확인",
    group: "Notion 기록",
    tool: "chatgpt",
    page: "alerts",
    text: "내 ChatGPT 정기 알림 결과를 Notion '경제·금융 이슈 라이브러리'에\n날짜별로 저장하는 자동화를 구성하고 싶어.\n현재 내 계정의 예약 작업이 Notion에 직접 기록할 수 있는지 확인해줘.\n가능하면 예약 생성 → 결과 수집 → 중복 검사 → Notion 기록 →\n저장 성공·실패 확인까지 테스트해줘.\n불가능하면 지원되는 연결 도구와 필요한 설정을 알려주고,\n실제로 자동 저장되는 척하지 마.\n회사 계정·회사 자료는 사용하지 마.",
  },
  {
    id: "n-format",
    title: "브리핑을 Notion 기록 형식으로 정리",
    group: "Notion 기록",
    tool: "chatgpt",
    page: "alerts",
    text: "이 브리핑에서 중요한 이슈만 골라 Notion에 저장할 형식으로 정리해줘.\n날짜 / 요일 / 분야 / 제목 / 핵심 2줄 / 출처 / 확인할 일을 작성해줘.\n이미 정리한 내용은 중복하지 마.",
  },
  {
    id: "n-claude-note",
    title: "완료한 방법을 노션 기록용으로 정리 (Notion '짧은 요청' 문구를 문장으로 옮김)",
    group: "Notion 기록",
    tool: "claude",
    page: "claude",
    text: "노션 기록용으로 정리해줘 — 완료한 방법·테스트 결과·다음 행동 3줄로.",
  },
];

export const TOOL_INFO: Record<Tool, { name: string; url: string }> = {
  claude: { name: "Claude", url: "https://claude.ai/new" },
  chatgpt: { name: "ChatGPT", url: "https://chatgpt.com/" },
};

/**
 * 화면 표시용 줄 정리. Notion 원문은 폭에 맞춰 줄을 끊어 두어 휴대폰에서 문장이 중간에 끊긴다.
 * 문장 중간의 줄바꿈만 이어 붙이고, '역할:' 같은 항목·빈 줄·[ ] 자리표시·번호는 그대로 둔다.
 * 복사되는 원문은 바꾸지 않는다.
 */
export function displayText(text: string): string {
  const lines = text.split("\n");
  const out: string[] = [];
  for (const line of lines) {
    const prev = out[out.length - 1];
    const startsItem = line.trim() === "" || /^(\S[^:]{0,14}:|[①-⑩]|\[|-|\d+\.)/.test(line.trim());
    const prevEnds = prev === undefined || prev.trim() === "" || /[.?!:)\]]$|해줘\.?$|마\.?$/.test(prev.trim());
    if (prev !== undefined && !startsItem && !prevEnds) out[out.length - 1] = `${prev} ${line.trim()}`;
    else out.push(line);
  }
  return out.join("\n");
}
