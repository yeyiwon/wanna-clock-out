"use client";

import { cash13Csv, varianceCsv } from "@/lib/templates";

function save(name: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function Downloads() {
  return (
    <div className="btn-row">
      <button className="btn" type="button" onClick={() => save("13주_현금흐름_양식.csv", cash13Csv())}>
        13주 현금흐름 양식 (CSV)
      </button>
      <button className="btn" type="button" onClick={() => save("예산실적_차이분석_양식.csv", varianceCsv())}>
        예산·실적 차이 양식 (CSV)
      </button>
    </div>
  );
}
