"use client";

import { useActionState } from "react";
import type { Settings } from "@/lib/settings";
import { FIELD_LABEL, PERIOD_LABEL, type Field, type Period } from "@/lib/types";
import { saveSettings, type SaveState } from "./actions";

export function SettingsForm({ s, stocks }: { s: Settings; stocks: { code: string; name: string }[] }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(saveSettings, { saved: null, error: null });
  // 오류로 돌아온 경우 제출값을, 아니면 저장된 설정을 기본값으로 쓴다
  const v = state.values;
  const str = (name: string, saved: string | number) => (v ? (v[name] ?? "") : String(saved));
  const chk = (name: string, saved: boolean) => (v ? v[name] === "on" : saved);
  return (
    <form action={action} className="settings" key={v ? JSON.stringify(v) : "saved"}>
      <fieldset>
        <legend>관심 종목</legend>
        <div className="field">
          <label htmlFor="watch">종목코드 (쉼표 또는 줄바꿈으로 구분, 최대 20개)</label>
          <textarea id="watch" name="watchlist" className="input" rows={2} defaultValue={str("watchlist", s.watchlist.join(", "))} />
          <p className="meta">
            가상 종목(시세 표시됨): {stocks.map((x) => `${x.name} ${x.code}`).join(" · ")}. 실제 6자리 종목코드도 저장되지만, 실데이터 연결 전에는 시세가 표시되지 않습니다.
          </p>
        </div>
      </fieldset>

      <fieldset>
        <legend>관심 분야</legend>
        <div className="checks">
          {(Object.keys(FIELD_LABEL) as Field[]).map((f) => (
            <label key={f}>
              <input type="checkbox" name={`f_${f}`} defaultChecked={chk(`f_${f}`, s.fields[f])} /> {FIELD_LABEL[f]}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>정보 중요도와 표시 방식</legend>
        <div className="grid2">
          <div className="field">
            <label htmlFor="imp">브리핑에 올릴 최소 중요도</label>
            <select id="imp" name="importanceMin" className="input" defaultValue={str("importanceMin", s.importanceMin)}>
              <option value={1}>1 — 보통 이상 모두</option>
              <option value={2}>2 — 중요 이상</option>
              <option value={3}>3 — 매우 중요만</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="lc">‘오늘 달라진 것’ 최대 개수</label>
            <select id="lc" name="leadCount" className="input" defaultValue={str("leadCount", s.leadCount)}>
              {[3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}개
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="cd">변화 추적 기본 비교</label>
            <select id="cd" name="compareDefault" className="input" defaultValue={str("compareDefault", s.compareDefault)}>
              {(["D", "W", "M"] as Period[]).map((p) => (
                <option key={p} value={p}>
                  {PERIOD_LABEL[p]} 대비
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="dn">표 간격</label>
            <select id="dn" name="density" className="input" defaultValue={str("density", s.density)}>
              <option value="comfortable">여유</option>
              <option value="compact">촘촘</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="th">화면 밝기</label>
            <select id="th" name="theme" className="input" defaultValue={str("theme", s.theme)}>
              <option value="system">기기 설정 따름</option>
              <option value="light">밝게 (종이)</option>
              <option value="dark">어둡게 (야간)</option>
            </select>
          </div>
        </div>
      </fieldset>

      <fieldset>
        <legend>알림 주기</legend>
        <p className="note warn">
          이 앱은 아직 알림을 보내지 않습니다. 선택한 알림은 아래 ‘ChatGPT 예약 문장’ 목록에 표시되며, ChatGPT 예약 작업으로 등록해 받는 방식입니다 (Notion 매뉴얼 권장 방식).
        </p>
        <div className="checks">
          <label>
            <input type="checkbox" name="a_daily08" defaultChecked={chk("a_daily08", s.alerts.daily08)} /> 매일 08:00 경제·환율·금리·증시
          </label>
          <label>
            <input type="checkbox" name="a_close18" defaultChecked={chk("a_close18", s.alerts.close18)} /> 거래일 18:00 관심 종목·공시
          </label>
          <label>
            <input type="checkbox" name="a_weeklyMon" defaultChecked={chk("a_weeklyMon", s.alerts.weeklyMon)} /> 월요일 08:30 금융당국·세무기관 발표
          </label>
          <label>
            <input type="checkbox" name="a_monthly1" defaultChecked={chk("a_monthly1", s.alerts.monthly1)} /> 매월 1일 09:00 회계·세무 제도 변경
          </label>
        </div>
      </fieldset>

      <div className="save-bar">
        <button className="btn solid" type="submit" disabled={pending}>
          {pending ? "저장 중…" : "설정 저장"}
        </button>
        <span className="meta" aria-live="polite">
          {state.error ? <span className="up">{state.error}</span> : state.saved ? `${state.saved} 저장됨 — 이 브라우저에 적용` : "설정은 이 브라우저(쿠키)에 저장됩니다"}
        </span>
      </div>
    </form>
  );
}
