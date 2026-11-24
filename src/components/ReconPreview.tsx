"use client";

import { useState } from "react";
import { reconcile, summarize, type Verdict } from "@/lib/recon";
import { BANK, EVIDENCE, GL_LINES, VOUCHERS } from "@/lib/recon-sample";
import { NEW_BANK, NEW_EVIDENCE, NEW_GL, NEW_VOUCHERS } from "@/lib/recon-sample-new";

const DATASETS = {
  base: { label: "파일에 든 17건", rows: reconcile(VOUCHERS, GL_LINES, EVIDENCE, BANK), sum: summarize(reconcile(VOUCHERS, GL_LINES, EVIDENCE, BANK), VOUCHERS, GL_LINES, EVIDENCE, BANK) },
  sample: {
    label: "샘플 30건 붙여넣은 뒤",
    rows: reconcile(NEW_VOUCHERS, NEW_GL, NEW_EVIDENCE, NEW_BANK),
    sum: summarize(reconcile(NEW_VOUCHERS, NEW_GL, NEW_EVIDENCE, NEW_BANK), NEW_VOUCHERS, NEW_GL, NEW_EVIDENCE, NEW_BANK),
  },
};
const won = (n: number) => n.toLocaleString("ko-KR");
const ORDER: Record<Verdict, number> = { 미일치: 0, "검토 필요": 1, "정상 일치": 2 };
const tone = (v: Verdict) => (v === "미일치" ? "bad" : v === "검토 필요" ? "warn" : "ok");

/** 가상 17건 판정 미리보기 — Excel '최종검토' 시트와 같은 규칙으로 브라우저에서 계산 */
export function ReconPreview() {
  const [ds, setDs] = useState<keyof typeof DATASETS>("sample");
  const [f, setF] = useState<"all" | Verdict>("all");
  const { rows: ROWS, sum: SUM } = DATASETS[ds];
  const FILTERS: { key: "all" | Verdict; label: string; n: number }[] = [
    { key: "all", label: "전체", n: SUM.total },
    { key: "미일치", label: "미일치", n: SUM.unmatched },
    { key: "검토 필요", label: "검토 필요", n: SUM.review },
    { key: "정상 일치", label: "정상 일치", n: SUM.ok },
  ];
  const rows = ROWS.filter((r) => f === "all" || r.final === f).sort((a, b) => ORDER[a.final] - ORDER[b.final] || a.voucher.localeCompare(b.voucher));
  return (
    <div className="recon">
      <div className="recon-ds" role="group" aria-label="비교할 자료">
        {(Object.keys(DATASETS) as (keyof typeof DATASETS)[]).map((k) => (
          <button key={k} type="button" aria-pressed={ds === k} onClick={() => setDs(k)}>
            {DATASETS[k].label}
          </button>
        ))}
      </div>
      <div className="recon-bar">
        <div className="recon-filter" role="group" aria-label="판정으로 거르기">
          {FILTERS.map((x) => (
            <button key={x.key} type="button" aria-pressed={f === x.key} onClick={() => setF(x.key)} className={x.key === "all" ? "" : `t-${tone(x.key)}`}>
              {x.label}
              <span className="num">{x.n}</span>
            </button>
          ))}
        </div>
        <p className="recon-note">Excel ‘결과’ 시트가 이 표와 같으면 정상 작동입니다</p>
      </div>

      <div className="recon-table" role="table" aria-label="가상 전표 판정">
        <div className="recon-tr recon-th" role="row">
          <span role="columnheader">전표</span>
          <span role="columnheader">내용</span>
          <span role="columnheader">판정</span>
          <span role="columnheader">사유</span>
          <span role="columnheader" className="r">
            예상 / 은행
          </span>
        </div>
        {rows.map((r) => {
          const reasons = [r.voucherReason, r.bankReason].filter((x) => x !== "정상");
          return (
            <div key={r.voucher} className="recon-tr" role="row">
              <span role="cell" className="mono">
                {r.voucher}
                <small>{r.sourceRow}</small>
              </span>
              <span role="cell">{r.desc}</span>
              <span role="cell">
                <b className={`verdict v-${tone(r.final)}`}>{r.final}</b>
              </span>
              <span role="cell" className="recon-why">
                {reasons.length ? reasons.join(" · ") : "—"}
              </span>
              <span role="cell" className="r num">
                {won(r.expected)}
                <small className={r.expected === r.bankTotal ? "" : "gap"}>{r.bankTotal === 0 && r.bankVerdict === "미일치" ? "은행 없음" : won(r.bankTotal)}</small>
              </span>
            </div>
          );
        })}
      </div>

      <dl className="recon-check" aria-label="검산">
        <div>
          <dt>원본 행</dt>
          <dd className="num">
            전표 {SUM.total} · 분개 {SUM.glLines} · 증빙 {SUM.evidenceLines} · 은행 {SUM.bankLines}
          </dd>
        </div>
        <div>
          <dt>차변 / 대변</dt>
          <dd className="num">
            {won(SUM.debitSum)} / {won(SUM.creditSum)} <em>차이 {won(SUM.debitSum - SUM.creditSum)}</em>
          </dd>
        </div>
        <div>
          <dt>예상 입출금 / 은행 합계</dt>
          <dd className="num">
            {won(SUM.expectedSum)} / {won(SUM.bankSum)}
          </dd>
        </div>
        <div>
          <dt>은행에만 있는 거래</dt>
          <dd className="num">{SUM.bankOnly}건 — 요약 시트에서 따로 확인</dd>
        </div>
      </dl>
    </div>
  );
}
