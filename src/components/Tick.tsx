import { STATUS_LABEL, type RunStatus } from "@/lib/types";
import { Icon, type IconName } from "./Icon";

const ICON: Record<RunStatus, IconName> = { ok: "check", delayed: "delay", failed: "fail", holiday: "holiday", unavailable: "na" };

/** 수집 상태 표시. 기호와 글자를 함께 써서 색에만 의존하지 않는다 */
export function Tick({ status, label, hideText }: { status: RunStatus; label?: string; hideText?: boolean }) {
  return (
    <span className={`tick ${status}`} title={STATUS_LABEL[status]}>
      <Icon name={ICON[status]} size={14} />
      {label && <span className="tick-label">{label}</span>}
      {hideText ? <span className="sr-only">{STATUS_LABEL[status]}</span> : !label && <span>{STATUS_LABEL[status]}</span>}
    </span>
  );
}
