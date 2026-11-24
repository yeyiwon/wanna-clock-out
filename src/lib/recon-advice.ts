// 대사 결과 → 다음 행동. AI 호출 없이 규칙으로 만든다. 모든 문장은 '확인할 일'이지 오류 확정이 아니다.
import type { ReconRow, Verdict } from "./recon";

const won = (n: number) => `${Math.round(n).toLocaleString("ko-KR")}원`;
const md = (d: string | null) => (d ? `${Number(d.slice(5, 7))}/${Number(d.slice(8))}` : "날짜 없음");

/** 사유 하나에 대한 구체적 확인 행동 */
function step(reason: string, r: ReconRow): string | null {
  switch (reason) {
    case "은행 미매칭":
      return `은행 내역에서 ${won(Math.abs(r.expected))} 거래를 ${md(r.date)} 앞뒤로 찾아보고, 없으면 아직 지급·입금 전인지 확인`;
    case "은행 금액 불일치": {
      const gap = r.expected - r.bankTotal;
      if (r.bankTotal === -r.expected) return `입금·출금 방향이 반대예요 (예상 ${won(r.expected)}, 은행 ${won(r.bankTotal)}). 부호 입력 확인`;
      return `차액 ${won(Math.abs(gap))} — 수수료·부분입금·환불 여부 확인`;
    }
    case "분할 입출금":
      return `은행 ${r.bankCount}건 합계가 예상액과 같은지, 나눠 받은(낸) 근거 확인`;
    case "날짜 시차 초과":
      return `전표일(${md(r.date)})과 은행일 차이가 2일을 넘어요. 기간 귀속 확인`;
    case "거래일 누락":
      return "전표 거래일 입력";
    case "차대 불일치":
      return `차변 ${won(r.debit)} · 대변 ${won(r.credit)} — 분개 행 ${won(Math.abs(r.debit - r.credit))} 차이 확인`;
    case "증빙 누락":
      return "증빙 첨부 여부 확인";
    case "증빙번호 중복":
      return `같은 증빙번호를 쓴 전표가 ${r.docUse}건 — 이중 처리 아닌지 확인`;
    case "승인분리 오류":
      return "작성자와 승인자가 같아요. 승인 권한 확인";
    case "증빙금액 불일치":
      return `증빙금액이 전표 금액과 ${won(Math.abs(r.evidenceDiff))} 달라요`;
    case "수기/주말/역분개/환불":
      return "수기·주말·역분개·환불 표시 — 원전표와 승인 근거 확인 (이상 징후 표시일 뿐)";
    default:
      return null;
  }
}

export interface Action {
  voucher: string;
  desc: string;
  verdict: Verdict;
  amount: number;
  steps: string[];
  row: string;
}

const ORDER: Record<Verdict, number> = { 미일치: 0, "검토 필요": 1, "정상 일치": 2 };

/** 확인 순서: 미일치 → 검토 필요(금액 큰 순) */
export function nextActions(rows: ReconRow[]): Action[] {
  return rows
    .filter((r) => r.final !== "정상 일치")
    .map((r) => ({
      voucher: r.voucher,
      desc: r.desc,
      verdict: r.final,
      amount: r.expected,
      row: r.sourceRow,
      steps: [r.voucherReason, r.bankReason].filter((x) => x !== "정상").map((x) => step(x, r)).filter((x): x is string => !!x),
    }))
    .sort((a, b) => ORDER[a.verdict] - ORDER[b.verdict] || Math.abs(b.amount) - Math.abs(a.amount));
}

/** 한 문단 요약 */
export function briefing(rows: ReconRow[], bankOnly: number): string {
  const n = (v: Verdict) => rows.filter((r) => r.final === v).length;
  const reasons = new Map<string, number>();
  for (const r of rows) for (const x of [r.voucherReason, r.bankReason]) if (x !== "정상") reasons.set(x, (reasons.get(x) ?? 0) + 1);
  const top = [...reasons.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${v}건`);
  const parts = [`전표 ${rows.length}건 중 미일치 ${n("미일치")}건, 검토 필요 ${n("검토 필요")}건, 정상 일치 ${n("정상 일치")}건이에요.`];
  if (top.length) parts.push(`많은 사유는 ${top.join(", ")}.`);
  if (bankOnly) parts.push(`전표 없이 은행에만 있는 거래가 ${bankOnly}건 있어요.`);
  if (n("미일치")) parts.push("미일치부터 확인하세요.");
  else if (n("검토 필요")) parts.push("금액이 큰 검토 필요 건부터 보세요.");
  return parts.join(" ");
}

/** AI에게 이어서 물을 때: 금액·적요 없이 건수와 사유만 담는다 (실제 자료여도 내용이 나가지 않게) */
export function aiPrompt(rows: ReconRow[], bankOnly: number): string {
  const reasons = new Map<string, number>();
  for (const r of rows) for (const x of [r.voucherReason, r.bankReason]) if (x !== "정상") reasons.set(x, (reasons.get(x) ?? 0) + 1);
  const n = (v: Verdict) => rows.filter((r) => r.final === v).length;
  return [
    "전표·증빙·은행 대사 결과 요약이야. 금액과 거래 내용은 빼고 건수만 적었어.",
    `- 전체 ${rows.length}건: 미일치 ${n("미일치")}, 검토 필요 ${n("검토 필요")}, 정상 일치 ${n("정상 일치")}`,
    ...[...reasons.entries()].map(([k, v]) => `- ${k}: ${v}건`),
    `- 은행에만 있는 거래: ${bankOnly}건`,
    "",
    "이 예외들을 효율적으로 확인하는 순서와, 사유별로 확인할 증빙·질문을 정리해줘.",
    "오류 확정과 검토 후보를 구분하고, 회사 실제 자료는 요청하지 마.",
  ].join("\n");
}
