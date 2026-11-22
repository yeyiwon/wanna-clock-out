// 브리핑 '판단 패널'에 필요한 모든 내용을 직렬화 가능한 형태로 만든다.
// 변화 → 왜 중요한지 → 관련 Notion 기록 → 다음 확인 순서.
import { fmtDate, fmtShort, fmtStamp } from "./calendar";
import { compare, type Comparison, type LeadItem } from "./data";
import { fmtDelta, fmtValue, unitLabel } from "./format";
import { NOTION_PAGES, PROMPTS, type Tool } from "./prompts";
import { indicatorRecord, issueRecord } from "./record";
import { SOURCES } from "./registry";
import { FIELD_LABEL, ISSUE_STATE_LABEL, PERIOD_LABEL, STATUS_LABEL, type Field, type Indicator, type Period, type RunStatus } from "./types";

export interface DeskDiff {
  period: string;
  priorDate: string | null;
  prior: string;
  current: string;
  delta: string;
  sub: string | null;
  sign: -1 | 0 | 1;
}

export interface DeskRelated {
  title: string;
  where: string; // 어느 Notion 페이지 사본에서 왔는지
  url: string;
  prompt?: { tool: Tool; text: string; id: string };
  href?: string; // 앱 안 도구로 가는 링크
}

export interface DeskItem {
  id: string;
  rank: number;
  kind: "indicator" | "issue";
  field: string;
  title: string;
  stateLabel: string | null;
  isNew: boolean;
  importance: 1 | 2 | 3;
  figure: { value: string; unit: string; delta: string; sub: string | null; sign: -1 | 0 | 1 } | null;
  summary: string;
  source: string;
  stamp: string; // 기준시점 또는 발표 시각
  status: RunStatus;
  statusLabel: string;
  fetchedAt: string | null;
  freshness: string;
  diffs: DeskDiff[];
  spark: number[];
  timeline: { date: string; note: string }[];
  why: string;
  related: DeskRelated[];
  keywords: string[]; // 저장한 방법과 맞춰 볼 단어
  next: string[];
  record: string;
  ask: { tool: Tool; text: string };
}

const P = (id: string) => PROMPTS.find((p) => p.id === id)!;

function promptRef(id: string): DeskRelated {
  const p = P(id);
  return { title: p.title, where: `Notion · ${p.group}`, url: NOTION_PAGES[p.page], prompt: { tool: p.tool, text: p.text, id: `desk:${id}` } };
}

/** 분야별로 이미 검증해 둔 Notion 기록을 연결한다 (현재는 2026-11-22 사본 기준) */
const RELATED: Record<Field, () => DeskRelated[]> = {
  fx: () => [
    { title: "월말 결산 체크리스트 — 외화 자산·부채 환산", where: "도구함 · 결산", url: NOTION_PAGES.deep, href: "/tools#close" },
    promptRef("d4-variance"),
  ],
  rates: () => [promptRef("d3-cash13"), promptRef("b3-issues")],
  equity: () => [promptRef("b3-issues"), promptRef("n-format")],
  disclosure: () => [promptRef("n-format"), promptRef("b3-issues")],
  regulation: () => [promptRef("d5-standards"), promptRef("d2-close")],
  macro: () => [promptRef("b3-issues"), promptRef("a-weekly")],
};

const KEYWORDS: Record<Field, string[]> = {
  fx: ["환율", "환산", "외화"],
  rates: ["금리", "이자", "차입"],
  equity: ["주가", "지분", "평가"],
  disclosure: ["공시", "배당", "계약"],
  regulation: ["기준", "제도", "공시", "내부회계"],
  macro: ["금리", "물가", "경제"],
};

function indicatorWhy(ind: Indicator, c: Comparison): string {
  const base: Record<string, string> = {
    fx: "외화 매출채권·매입채무와 외화 차입금의 환산액이 바뀝니다.",
    base: "변동금리 차입 이자와 예금 이자 수익에 바로 영향을 줍니다.",
    cd91: "변동금리 대출의 기준이 되는 단기 금리입니다.",
    ktb3: "할인율과 금융상품 공정가치 평가에 쓰는 시장금리입니다.",
    ktb10: "장기 할인율과 충당부채 현재가치 계산에 쓰입니다.",
    corpaa: "회사채 발행 금리 가정의 기준이 됩니다.",
    ust10: "달러 강세·원화 약세 압력과 외화 조달 금리로 이어집니다.",
    kospi: "보유 상장 지분상품의 공정가치와 시장 분위기를 보여줍니다.",
    kosdaq: "보유 상장 지분상품의 공정가치와 시장 분위기를 보여줍니다.",
  };
  const head = ind.stockCode ? "관심 종목입니다. 공시 원문과 함께 확인하세요." : (base[ind.field === "fx" ? "fx" : ind.id] ?? "");
  const scale = ind.thresholdPct ? `${ind.thresholdPct}%` : ind.unit === "%" ? `${Math.round((ind.threshold ?? 0) * 100)}bp` : `${ind.threshold}${unitLabel(ind)}`;
  const size = c.ratio >= 1 ? ` 하루 변동이 평소 기준치(${scale})의 ${c.ratio.toFixed(1)}배입니다.` : "";
  return `${head}${size}${c.extreme ? ` ${c.extreme} 수준입니다.` : ""}`;
}

function indicatorNext(ind: Indicator): string[] {
  if (ind.field === "fx") return ["월말 환산에 쓸 매매기준율의 기준일 확정", "이번 주 외화 결제 예정 건의 환율 영향 메모"];
  if (ind.field === "rates") return ["변동금리 차입의 이자 재산정일 확인", "현금흐름 예측의 금리 가정과 비교"];
  if (ind.stockCode) return ["공시 원문에서 변동 원인 확인", "보유 여부와 평가 기준일 확인"];
  return ["보유 지분상품 평가 기준일 확인"];
}

function diffsFor(ind: Indicator, view: string): DeskDiff[] {
  return (["D", "W", "M"] as Period[]).map((p) => {
    const c = compare(ind, view, p);
    const d = fmtDelta(ind, c.delta, c.pct);
    return {
      period: PERIOD_LABEL[p],
      priorDate: c.prior ? fmtShort(c.prior.date) : null,
      prior: c.prior ? fmtValue(ind, c.prior.value) : "—",
      current: c.current ? fmtValue(ind, c.current.value) : "—",
      delta: d.main,
      sub: d.sub,
      sign: d.sign,
    };
  });
}

export function toDeskItems(items: LeadItem[], view: string): DeskItem[] {
  return items.map((it, i): DeskItem => {
    if (it.kind === "indicator") {
      const c = it.cmp;
      const ind = c.indicator;
      const d = fmtDelta(ind, c.delta, c.pct);
      const src = SOURCES[ind.sourceId];
      const field = ind.field as Field;
      return {
        id: ind.id,
        rank: i + 1,
        kind: "indicator",
        field: ind.stockCode ? "관심 종목" : FIELD_LABEL[field],
        title: c.extreme ? `${ind.name}, ${c.extreme}` : ind.name,
        stateLabel: null,
        isNew: false,
        importance: it.importance,
        figure: c.current ? { value: fmtValue(ind, c.current.value), unit: unitLabel(ind), delta: d.main, sub: d.sub, sign: d.sign } : null,
        summary: `전일 대비 ${d.main}${d.sub ? ` (${d.sub})` : ""}`,
        source: `${src.name} · ${src.dataset.split(" — ")[0]}`,
        stamp: c.current ? `${fmtDate(c.current.date)} 기준` : "자료 없음",
        status: c.avail.display,
        statusLabel: STATUS_LABEL[c.avail.display],
        fetchedAt: c.avail.fetchedAt,
        freshness: src.freshness,
        diffs: diffsFor(ind, view),
        spark: c.spark,
        timeline: [],
        why: indicatorWhy(ind, c),
        related: RELATED[field](),
        keywords: [...KEYWORDS[field], ind.name],
        next: indicatorNext(ind),
        record: indicatorRecord(c, view),
        ask: {
          tool: "chatgpt",
          text: `${ind.name}이(가) ${c.current?.date} 기준 전일 대비 ${d.main}${d.sub ? ` (${d.sub})` : ""} 움직였어. 상장사 재무팀이 확인할 실무 영향만 공식 출처 중심으로 정리해줘. 확인된 사실과 추정을 구분해줘.`,
        },
      };
    }
    const { issue, state, latest } = it;
    return {
      id: issue.id,
      rank: i + 1,
      kind: "issue",
      field: FIELD_LABEL[issue.field],
      title: issue.title,
      stateLabel: ISSUE_STATE_LABEL[state],
      isNew: state === "new",
      importance: issue.importance,
      figure: null,
      summary: state === "new" ? issue.summary : `갱신 — ${latest}`,
      source: `${issue.sourceName} · ${issue.kind}`,
      stamp: `발표 ${fmtStamp(issue.publishedAt)}${issue.effectiveDate ? ` · 시행·예정 ${fmtDate(issue.effectiveDate, false)}` : ""}`,
      status: "ok",
      statusLabel: STATUS_LABEL.ok,
      fetchedAt: null,
      freshness: "",
      diffs: [],
      spark: [],
      timeline: issue.updates.filter((u) => u.date <= view).map((u) => ({ date: fmtShort(u.date), note: u.note })),
      why: issue.why,
      related: RELATED[issue.field](),
      keywords: KEYWORDS[issue.field],
      next: issue.todo
        .split(/,\s*/)
        .map((s) => s.trim())
        .filter((s) => s && s !== "없음"),
      record: issueRecord(issue, view),
      ask: {
        tool: "chatgpt",
        text: `아래 공개 이슈가 상장사 재무팀 실무에 주는 영향을 정리해줘. 확정/예정/추측을 구분하고 공식 원문을 먼저 확인해줘.\n\n제목: ${issue.title}\n발표: ${issue.sourceName}, ${issue.publishedAt.slice(0, 10)}${issue.effectiveDate ? `\n시행·예정일: ${issue.effectiveDate}` : ""}\n요약: ${issue.summary}`,
      },
    };
  });
}

export interface StripCell {
  id: string;
  label: string;
  value: string;
  unit: string;
  delta: string;
  sub: string | null;
  sign: -1 | 0 | 1;
  spark: number[];
  status: RunStatus;
  stale: boolean;
  asOf: string;
  fetchedAt: string | null;
  note: string;
}

export function toStrip(rows: Comparison[]): StripCell[] {
  return rows.map((c) => {
    const ind = c.indicator;
    const d = fmtDelta(ind, c.delta, c.pct);
    return {
      id: ind.id,
      label: ind.short,
      value: c.current ? fmtValue(ind, c.current.value) : "—",
      unit: unitLabel(ind),
      delta: d.main,
      sub: d.sub,
      sign: d.sign,
      spark: c.spark,
      status: c.avail.display,
      stale: c.avail.stale,
      asOf: c.current ? `${fmtShort(c.current.date)} 기준` : "확인 불가",
      fetchedAt: c.avail.fetchedAt,
      note: c.avail.message,
    };
  });
}
