// Notion '경제·금융 이슈 라이브러리' 기록 형식 (사용자 Notion 템플릿과 같은 항목 순서)
import { fmtDate, weekday } from "./calendar";
import { fmtDelta, fmtValue, unitLabel } from "./format";
import { SOURCES } from "./registry";
import type { Comparison } from "./data";
import { FIELD_LABEL, type Issue } from "./types";

export function issueRecord(issue: Issue, view: string): string {
  return [
    `날짜: ${fmtDate(view, false)}`,
    `요일: ${weekday(view)}`,
    `분야: ${FIELD_LABEL[issue.field]}`,
    `제목: ${issue.title}`,
    `핵심: ${issue.summary}`,
    `      ${issue.updates.filter((u) => u.date <= view).at(-1)?.note ?? ""}`,
    `출처: ${issue.sourceName} ${issue.sourceUrl} (발표 ${issue.publishedAt.slice(0, 16).replace("T", " ")})`,
    `확인할 일: ${issue.todo}`,
    `확인 상태: 미확인`,
  ].join("\n");
}

export function indicatorRecord(c: Comparison, view: string): string {
  const ind = c.indicator;
  const d = fmtDelta(ind, c.delta, c.pct);
  const src = SOURCES[ind.sourceId];
  return [
    `날짜: ${fmtDate(view, false)}`,
    `요일: ${weekday(view)}`,
    `분야: ${FIELD_LABEL[ind.field]}`,
    `제목: ${ind.name} ${c.current ? fmtValue(ind, c.current.value) + unitLabel(ind) : "—"}${c.extreme ? ` (${c.extreme})` : ""}`,
    `핵심: 전일 대비 ${d.main}${d.sub ? ` (${d.sub})` : ""}, 기준일 ${c.current?.date ?? "—"}`,
    `출처: ${src.name} ${src.dataset} ${src.homepage}`,
    `확인할 일: 외화·금리 관련 평가 영향 여부 메모`,
    `확인 상태: 미확인`,
  ].join("\n");
}
