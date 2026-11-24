# 퇴근하자 (wanna-clock-out)

상장사 회계·재무 실무자 1명을 위한 개인 AI 업무 허브. AI API를 쓰지 않고, 어떤 AI에 무엇을 보낼지 프롬프트를 만들어 준다.

배포: https://wanna-clock-out.vercel.app (비밀번호 로그인)

## 기능
- **프롬프트 제조기** — 10개 업무 유형. Notion 원문(`src/lib/prompts.ts`)의 지정 구절에만 입력값을 넣고(`src/lib/builder.ts`), 공통 지침·검수 기준을 합쳐 완성. 결과 수정·복사·ChatGPT/Claude 바로가기. 설정 저장 시 자유 입력은 저장하지 않음.
- **오늘 할 일** — 추가·수정·삭제·완료·중요도·마감일, 미완료 이월 (`src/lib/todo.ts`), 브라우저 저장.
- **AI 설정·가이드** — Notion 매뉴얼 사본 검색·복사. 원본 대조일 표시 (`src/lib/guide.ts`의 `NOTION_SYNC`). 자동 동기화는 미연결.
- **내 지식** — 즐겨찾는 템플릿·Notion 문장, 검증된 방법, 메모 (브라우저 저장).
- **경제** — 지수 실시간: 네이버 금융 공개 시세(코스피·코스닥·나스닥·S&P 500 + 장 마감 후에도 움직이는 나스닥100·S&P500 선물(10분 지연)·원/달러, 키 불필요·비공식, `/api/live`, 로그인 필요, 장중 10초 갱신, 실패 시 일별 확정치). 일별 확정치: 한국은행 ECOS(환율·금리·지수), 네이버 금융 일별 종가(나스닥·S&P 500·미 국채 10년 — FRED는 Vercel 서버에서 연결이 거부돼 교체). 소식: 한국은행 보도자료·연합뉴스 RSS(제목·링크만).

## Excel 자동화 (자동화 메뉴)
- `public/downloads/recon-automation.xlsx` — 전표·증빙·은행 대사 자동화 파일(수식 방식, 붙여넣으면 자동 계산, 전표 500건·원본 5,000행).
- `public/downloads/recon-sample-new.xlsx` — 붙여넣기 연습용 가상 자료 30건.
- 두 파일은 `python3 scripts/build_recon_xlsx.py`로 만든다(원본 규칙: `scripts/source/recon-mvp.xlsx`). 판정 규칙은 `src/lib/recon.ts`, 대조 테스트는 `tests/recon.test.ts`.
- 업로드 기능 없음. 실제 자료는 회사가 허용한 PC의 Excel에서만.

## 환경변수 (Vercel)
| 이름 | 필수 | 내용 |
|---|---|---|
| `APP_PASSWORD` | 예 | 로그인 비밀번호 (12자 이상) |
| `AUTH_SECRET` | 예 | 세션 서명 키 (`openssl rand -hex 32`) |
| `ECOS_API_KEY` | 권장 | 한국은행 ECOS 인증키 (무료). 없으면 한국은행 수치는 '확인 불가' |

## 개발
```bash
npm install
npm run build && npm start
npm test   # 제조기 빈칸·Notion 원문 일치, 할 일 이월 테스트
```

## 운영비
Vercel Hobby + 무료 공개 API·RSS → 0원. 유료 AI API·DB 없음. 할 일·메모·설정은 기기별 브라우저 저장(기기 간 공유 안 됨).
