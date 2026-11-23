"use client";

import { useState } from "react";
import { reconcile, summarize, type Verdict } from "@/lib/recon";
import { BANK, EVIDENCE, GL_LINES, VOUCHERS } from "@/lib/recon-sample";

const ROWS = reconcile(VOUCHERS, GL_LINES, EVIDENCE, BANK);
const SUM = summarize(ROWS, VOUCHERS, GL_LINES, EVIDENCE, BANK);
const won = (n: number) => n.toLocaleString("ko-KR");

const FILTERS: { key: "all" | Verdict; label: string; n: number }[] = [
  { key: "all", label: "전체", n: SUM.total },
  { key: "미일치", label: "미일치", n: SUM.unmatched },
  { key: "검토 필요", label: "검토 필요", n: SUM.review },
  { key: "정상 일치", label: "정상 일치", n: SUM.ok },
];
const ORDER: Record<Verdict, number> = { 미일치: 0, "검토 필요": 1, "정상 일치": 2 };
const tone = (v: Verdict) => (v === "미일치" ? "bad" : v === "검토 필요" ? "warn" : "ok");

/** 가상 17건 판정 미리보기 — Excel '최종검토' 시트와 같은 규칙으로 브라우저에서 계산 */
export function ReconPreview() {
  const [f, setF] = useState<"all" | Verdict>("all");
  const rows = ROWS.filter((r) => f === "all" || r.final === f).sort((a, b) => ORDER[a.final] - ORDER[b.final] || a.voucher.localeCompare(b.voucher));
  return (
    <div className="recon">
      <div className="recon-bar">
        <div className="recon-filter" role="group" aria-label="판정으로 거르기">
          {FILTERS.map((x) => (
            <button key={x.key} type="button" aria-pressed={f === x.key} onClick={() => setF(x.key)} className={x.key === "all" ? "" : `t-${tone(x.key)}`}>
              {x.label}
              <span className="num">{x.n}</span>
            </button>
          ))}
        </div>
        <p className="recon-note">미일치 → 검토 필요 → 정상 일치 순으로 봅니다</p>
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
          <dd className="num">{SUM.bankOnly}건 — 17건 판정과 따로 확인</dd>
        </div>
      </dl>
    </div>
  );
}
