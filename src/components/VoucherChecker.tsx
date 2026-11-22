"use client";

import { useMemo, useState } from "react";
import { SAMPLE_VOUCHERS, checkVouchers, reviewCsv, type VStatus } from "@/lib/voucher";

const fmt = (v: number) => v.toLocaleString("ko-KR");

export function VoucherChecker() {
  const [text, setText] = useState("");
  const [ran, setRan] = useState<string | null>(null);
  const [filter, setFilter] = useState<VStatus | "all">("all");
  const res = useMemo(() => (ran === null ? null : checkVouchers(ran)), [ran]);

  const download = () => {
    if (!res || !res.ok) return;
    const blob = new Blob([reviewCsv(res)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `전표검토목록_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <div className="vc">
      <div className="field">
        <label htmlFor="vc-in">전표 붙여넣기 (엑셀에서 머리글 포함 복사 또는 CSV)</label>
        <textarea
          id="vc-in"
          className="input"
          rows={8}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"전표번호\t일자\t계정과목\t차변\t대변\t증빙번호\t적요"}
          spellCheck={false}
        />
        <p className="meta">필수 열: 전표번호 · 일자 · 계정과목 · 차변 · 대변 · 증빙번호 (적요 선택). 거래처·계좌 열은 넣지 마세요.</p>
      </div>
      <div className="btn-row">
        <button className="btn solid" type="button" onClick={() => setRan(text)} disabled={!text.trim()}>
          검사
        </button>
        <button
          className="btn quiet"
          type="button"
          onClick={() => {
            setText(SAMPLE_VOUCHERS);
            setRan(SAMPLE_VOUCHERS);
          }}
        >
          가상 샘플로 해보기
        </button>
        {ran !== null && (
          <button
            className="btn quiet"
            type="button"
            onClick={() => {
              setText("");
              setRan(null);
            }}
          >
            지우기
          </button>
        )}
      </div>

      {res && !res.ok && (
        <p className="note fail" role="alert">
          {res.error}
        </p>
      )}
      {res && res.ok && (
        <div className="vc-result" aria-live="polite">
          <table className="ledger wp vc-sum">
            <caption className="sr-only">검산 요약</caption>
            <tbody>
              <tr>
                <td>입력 행 / 전표</td>
                <td className="r num">
                  {res.inputRows}행 / {res.vouchers.length}건
                </td>
              </tr>
              <tr>
                <td>차변 합계</td>
                <td className="r num">{fmt(res.totals.debit)}</td>
              </tr>
              <tr>
                <td>대변 합계</td>
                <td className="r num">{fmt(res.totals.credit)}</td>
              </tr>
              <tr className="total">
                <td>차이</td>
                <td className={`r num ${res.totals.debit === res.totals.credit ? "" : "up"}`}>{fmt(res.totals.debit - res.totals.credit)}</td>
              </tr>
              <tr>
                <td>행 검산</td>
                <td className="r">{res.rowCheck ? "모든 입력 행이 결과에 1회씩 포함 ✓" : "행 수 불일치 — 결과를 쓰지 마세요"}</td>
              </tr>
            </tbody>
          </table>

          <div className="seg" role="group" aria-label="판정 필터">
            {(["all", "오류", "검토 필요", "정상"] as const).map((k) => (
              <button key={k} type="button" aria-current={filter === k ? "true" : undefined} onClick={() => setFilter(k)}>
                {k === "all" ? "전체" : k} <span className="num">&nbsp;{k === "all" ? res.vouchers.length : res.counts[k]}</span>
              </button>
            ))}
          </div>

          <ul className="vc-list">
            {res.vouchers
              .filter((v) => filter === "all" || v.status === filter)
              .map((v) => (
                <li key={v.no} className={`vc-item s-${v.status === "오류" ? "err" : v.status === "정상" ? "ok" : "rev"}`}>
                  <div className="vc-row">
                    <span className="vc-status">{v.status}</span>
                    <span className="num">{v.no}</span>
                    <span className="num meta">
                      차 {fmt(v.debit)} · 대 {fmt(v.credit)} · {v.rows.length}행
                    </span>
                  </div>
                  {v.reasons.length > 0 && (
                    <ul className="vc-reasons">
                      {v.reasons.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
          </ul>
          <div className="btn-row">
            <button className="btn" type="button" onClick={download}>
              검토 목록 CSV 내려받기
            </button>
            <span className="meta">원본은 바뀌지 않습니다. 판정은 후보이며 확정은 담당자가 합니다.</span>
          </div>
        </div>
      )}
    </div>
  );
}
