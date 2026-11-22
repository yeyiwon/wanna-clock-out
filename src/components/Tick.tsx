import { STATUS_LABEL, type RunStatus } from "@/lib/types";

const GLYPH: Record<RunStatus, string> = { ok: "✓", delayed: "△", failed: "✕", holiday: "‖" };

/** 감사 틱마크. 기호와 함께 항상 글자로도 상태를 적는다 (색에만 의존하지 않음) */
export function Tick({ status, label, hideText }: { status: RunStatus; label?: string; hideText?: boolean }) {
  return (
    <span className={`tick ${status}`} title={STATUS_LABEL[status]}>
      <b aria-hidden>{GLYPH[status]}</b>
      {label && <span>{label}</span>}
      {hideText ? <span className="sr-only">{STATUS_LABEL[status]}</span> : !label && <span>{STATUS_LABEL[status]}</span>}
    </span>
  );
}
