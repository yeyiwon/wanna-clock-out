"use client";

import { useRef, useState } from "react";
import { reconcile, summarize, type ReconRow, type Verdict } from "@/lib/recon";
import { aiPrompt, briefing, nextActions } from "@/lib/recon-advice";
import { InputError, toReconInput } from "@/lib/recon-input";
import { readXlsx } from "@/lib/xlsx-read";
import { Handoff } from "./Handoff";
import { Icon } from "./Icon";

// 전표·증빙·은행 대사 도구. 파일은 이 브라우저 메모리에서만 읽고 계산한다 — 서버 전송·저장 없음.

type Result = { source: string; mine: boolean; rows: ReconRow[]; sum: ReturnType<typeof summarize> };
type Phase = { kind: "idle" } | { kind: "busy"; msg: string } | { kind: "error"; problems: string[] } | { kind: "done"; r: Result };

const won = (n: number) => n.toLocaleString("ko-KR");
const tone = (v: Verdict) => (v === "미일치" ? "bad" : v === "검토 필요" ? "warn" : "ok");
const ORDER: Record<Verdict, number> = { 미일치: 0, "검토 필요": 1, "정상 일치": 2 };

function toCsv(rows: ReconRow[]) {
  const head = ["전표ID", "내용", "최종 판정", "전표 사유", "은행 사유", "은행예상액", "은행합계", "원본행ID"];
  const q = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;
  return "﻿" + [head, ...rows.map((r) => [r.voucher, r.desc, r.final, r.voucherReason, r.bankReason, r.expected, r.bankTotal, r.sourceRow])].map((l) => l.map(q).join(",")).join("\r\n");
}

export function ReconTool() {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [done, setDone] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<"all" | Verdict>("all");
  const [showAll, setShowAll] = useState(false);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const run = async (buf: ArrayBuffer, source: string, mine: boolean) => {
    setPhase({ kind: "busy", msg: "파일 읽는 중" });
    try {
      const input = toReconInput(await readXlsx(buf));
      setPhase({ kind: "busy", msg: `전표 ${input.vouchers.length}건 대사 중` });
      const rows = reconcile(input.vouchers, input.gl, input.evidence, input.bank);
      const sum = summarize(rows, input.vouchers, input.gl, input.evidence, input.bank);
      setDone(new Set());
      setFilter("all");
      setShowAll(false);
      setPhase({ kind: "done", r: { source, mine, rows, sum } });
    } catch (e) {
      setPhase({ kind: "error", problems: e instanceof InputError ? e.problems : [e instanceof Error ? e.message : "파일을 읽지 못했어요"] });
    }
  };
  const runSample = async (path: string, label: string) => {
    setPhase({ kind: "busy", msg: "샘플 불러오는 중" });
    const res = await fetch(path);
    if (!res.ok) return setPhase({ kind: "error", problems: [`샘플을 불러오지 못했어요 (HTTP ${res.status})`] });
    await run(await res.arrayBuffer(), label, false);
  };
  const runFile = async (f: File | undefined) => {
    if (!f) return;
    if (!/\.xlsx$/i.test(f.name)) return setPhase({ kind: "error", problems: ["xlsx 파일만 읽을 수 있어요 (xls·csv는 Excel에서 xlsx로 저장해 주세요)"] });
    if (f.size > 15 * 1024 * 1024) return setPhase({ kind: "error", problems: ["15MB보다 큰 파일은 브라우저에서 처리하지 않아요"] });
    await run(await f.arrayBuffer(), f.name, true);
  };

  if (phase.kind !== "done") {
    return (
      <div className="tool">
        <div
          className={`drop${drag ? " is-drag" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            runFile(e.dataTransfer.files[0]);
          }}
        >
          {phase.kind === "busy" ? (
            <p className="drop-busy" role="status">
              <span className="spin" aria-hidden /> {phase.msg}
            </p>
          ) : (
            <>
              <p className="drop-title">전표·분개·증빙·은행 시트가 든 xlsx를 놓으세요</p>
              <p className="drop-sub">이 브라우저 안에서만 읽어요. 서버로 보내지 않고, 닫으면 사라져요.</p>
              <div className="drop-actions">
                <button type="button" className="btn primary" onClick={() => runSample("/downloads/recon-sample-new.xlsx", "가상 샘플 30건")}>
                  샘플로 실행
                </button>
                <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
                  파일 선택
                </button>
                <input ref={fileRef} type="file" accept=".xlsx" hidden onChange={(e) => runFile(e.target.files?.[0])} />
              </div>
            </>
          )}
        </div>
        {phase.kind === "error" && (
          <div className="tool-error" role="alert">
            <b>실행하지 못했어요</b>
            <ul>
              {phase.problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <p>
              형식은 <a href="/downloads/recon-sample-new.xlsx" download="대사_가상자료_30건.xlsx">가상 자료</a>와 같은 시트·머리글이면 돼요.
            </p>
          </div>
        )}
        <details className="tool-format">
          <summary>입력 형식</summary>
          <dl>
            <div>
              <dt>전표원본</dt>
              <dd>전표ID · 거래일 · 증빙번호 · 거래 설명 · 유형 · 은행예상액 · 작성자 · 승인자 · 입력방법 · 원본행ID</dd>
            </div>
            <div>
              <dt>분개원본</dt>
              <dd>전표ID · 차/대 · 금액 · 원본행ID</dd>
            </div>
            <div>
              <dt>증빙원본</dt>
              <dd>증빙번호 · 전표ID · 증빙금액 · 원본행ID</dd>
            </div>
            <div>
              <dt>은행원본</dt>
              <dd>거래ID · 은행거래일 · 참조전표ID · 은행금액 · 원본행ID</dd>
            </div>
          </dl>
          <p>머리글 이름으로 열을 찾아서 순서는 달라도 돼요. 은행 거래는 ‘참조전표ID’로 전표와 연결해요.</p>
        </details>
      </div>
    );
  }

  const { r } = phase;
  const acts = nextActions(r.rows);
  const left = acts.filter((a) => !done.has(a.voucher)).length;
  const rows = r.rows.filter((x) => filter === "all" || x.final === filter).sort((a, b) => ORDER[a.final] - ORDER[b.final] || a.voucher.localeCompare(b.voucher));
  const counts: [("all" | Verdict), string, number][] = [
    ["all", "전체", r.sum.total],
    ["미일치", "미일치", r.sum.unmatched],
    ["검토 필요", "검토 필요", r.sum.review],
    ["정상 일치", "정상 일치", r.sum.ok],
  ];

  return (
    <div className="tool">
      <div className="tool-top">
        <p className="tool-source">
          <Icon name="check" size={14} /> {r.source} {r.mine && <span>· 브라우저 안에서만 처리됨</span>}
        </p>
        <button type="button" className="btn ghost" onClick={() => setPhase({ kind: "idle" })}>
          다른 파일로
        </button>
      </div>

      <p className="tool-brief">{briefing(r.rows, r.sum.bankOnly)}</p>

      <section className="todo-checks" aria-labelledby="ac-h">
        <div className="tc-head">
          <h3 id="ac-h">확인할 일</h3>
          <span className="num">
            {acts.length - left} / {acts.length} 확인
          </span>
        </div>
        {acts.length === 0 ? (
          <p className="dim">예외가 없어요. 정상 일치도 승인 전 표본 검수는 하세요.</p>
        ) : (
          <ol>
            {acts.map((a) => {
              const on = done.has(a.voucher);
              return (
                <li key={a.voucher} className={on ? "is-done" : ""}>
                  <label>
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() =>
                        setDone((s) => {
                          const n = new Set(s);
                          if (n.has(a.voucher)) n.delete(a.voucher);
                          else n.add(a.voucher);
                          return n;
                        })
                      }
                    />
                    <span className="tc-main">
                      <span className="tc-line">
                        <b className="mono">{a.voucher}</b>
                        <b className={`verdict v-${tone(a.verdict)}`}>{a.verdict}</b>
                        <span className="num tc-amt">{won(a.amount)}원</span>
                        <span className="tc-desc">{a.desc}</span>
                      </span>
                      {a.steps.map((s) => (
                        <span key={s} className="tc-step">
                          {s}
                        </span>
                      ))}
                    </span>
                  </label>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <div className="tool-actions">
        <button
          type="button"
          className="btn"
          onClick={() => {
            const url = URL.createObjectURL(new Blob([toCsv(r.rows)], { type: "text/csv;charset=utf-8" }));
            const a = document.createElement("a");
            a.href = url;
            a.download = `대사결과_${r.sum.total}건.csv`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
        >
          결과 CSV 받기
        </button>
        <Handoff tool="chatgpt" text={aiPrompt(r.rows, r.sum.bankOnly)} label="ChatGPT에 이어서 묻기" />
        <span className="dim small">AI에는 건수와 사유만 보내요. 금액·전표ID·내용은 넣지 않아요.</span>
      </div>

      <section className="tool-table" aria-labelledby="tt-h">
        <div className="recon-bar">
          <h3 id="tt-h">전체 판정</h3>
          <div className="recon-filter" role="group" aria-label="판정으로 거르기">
            {counts.map(([k, label, n]) => (
              <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} className={k === "all" ? "" : `t-${tone(k)}`}>
                {label}
                <span className="num">{n}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="recon-table" role="table" aria-label="전표별 판정">
          <div className="recon-tr recon-th" role="row">
            <span role="columnheader">전표</span>
            <span role="columnheader">내용</span>
            <span role="columnheader">판정</span>
            <span role="columnheader">사유</span>
            <span role="columnheader" className="r">
              예상 / 은행
            </span>
          </div>
          {(showAll ? rows : rows.slice(0, 12)).map((x) => {
            const why = [x.voucherReason, x.bankReason].filter((y) => y !== "정상");
            return (
              <div key={x.voucher} className="recon-tr" role="row">
                <span role="cell" className="mono">
                  {x.voucher}
                  <small>{x.sourceRow}</small>
                </span>
                <span role="cell">{x.desc}</span>
                <span role="cell">
                  <b className={`verdict v-${tone(x.final)}`}>{x.final}</b>
                </span>
                <span role="cell" className="recon-why">
                  {why.length ? why.join(" · ") : "—"}
                </span>
                <span role="cell" className="r num">
                  {won(x.expected)}
                  <small className={x.expected === x.bankTotal ? "" : "gap"}>{x.bankCount === 0 ? "은행 없음" : won(x.bankTotal)}</small>
                </span>
              </div>
            );
          })}
        </div>
        {rows.length > 12 && (
          <button type="button" className="btn ghost tool-more" onClick={() => setShowAll((v) => !v)}>
            {showAll ? "줄이기" : `${rows.length - 12}건 더 보기`}
          </button>
        )}
        <dl className="recon-check" aria-label="검산">
          <div>
            <dt>원본 행</dt>
            <dd className="num">
              전표 {r.sum.total} · 분개 {r.sum.glLines} · 증빙 {r.sum.evidenceLines} · 은행 {r.sum.bankLines}
            </dd>
          </div>
          <div>
            <dt>차변 / 대변</dt>
            <dd className="num">
              {won(r.sum.debitSum)} / {won(r.sum.creditSum)}
              {r.sum.debitSum !== r.sum.creditSum && <em>차이 {won(r.sum.debitSum - r.sum.creditSum)}</em>}
            </dd>
          </div>
          <div>
            <dt>예상 입출금 / 은행 합계</dt>
            <dd className="num">
              {won(r.sum.expectedSum)} / {won(r.sum.bankSum)}
            </dd>
          </div>
          <div>
            <dt>은행에만 있는 거래</dt>
            <dd className="num">{r.sum.bankOnly}건</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
