import type { Field, Period } from "./types";

export type AlertKey = "daily08" | "close18" | "weeklyMon" | "monthly1";

export interface Settings {
  watchlist: string[];
  fields: Record<Field, boolean>;
  alerts: Record<AlertKey, boolean>;
  importanceMin: 1 | 2 | 3;
  leadCount: 3 | 4 | 5;
  compareDefault: Period;
  density: "comfortable" | "compact";
  theme: "system" | "light" | "dark";
}

export const DEFAULT_SETTINGS: Settings = {
  watchlist: [],
  fields: { fx: true, rates: true, equity: true, disclosure: true, regulation: true, macro: true },
  alerts: { daily08: true, close18: true, weeklyMon: true, monthly1: false },
  importanceMin: 1,
  leadCount: 4,
  compareDefault: "D",
  density: "comfortable",
  theme: "dark",
};

export const SETTINGS_COOKIE = "pfi_settings";

const CODE_RE = /^[A-Z0-9]{6}$/;

/** 쿠키 값은 사용자가 조작할 수 있으므로 항목별로 검증한다 */
export function parseSettings(raw: string | undefined): Settings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const v = JSON.parse(raw);
    const s: Settings = structuredClone(DEFAULT_SETTINGS);
    if (Array.isArray(v.watchlist)) {
      s.watchlist = v.watchlist
        .map((c: unknown) => String(c).toUpperCase().trim())
        .filter((c: string) => CODE_RE.test(c) && !/^M\d{5}$/.test(c)) // 예전 가상 종목 코드 제거
        .slice(0, 20);
    }
    if (v.fields && typeof v.fields === "object") {
      for (const k of Object.keys(s.fields) as Field[]) if (typeof v.fields[k] === "boolean") s.fields[k] = v.fields[k];
    }
    if (v.alerts && typeof v.alerts === "object") {
      for (const k of Object.keys(s.alerts) as AlertKey[]) if (typeof v.alerts[k] === "boolean") s.alerts[k] = v.alerts[k];
    }
    if ([1, 2, 3].includes(v.importanceMin)) s.importanceMin = v.importanceMin;
    if ([3, 4, 5].includes(v.leadCount)) s.leadCount = v.leadCount;
    if (["D", "W", "M"].includes(v.compareDefault)) s.compareDefault = v.compareDefault;
    if (["comfortable", "compact"].includes(v.density)) s.density = v.density;
    if (["system", "light", "dark"].includes(v.theme)) s.theme = v.theme;
    return s;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export const ALERT_META: Record<AlertKey, { label: string; when: string; prompt: string }> = {
  daily08: {
    label: "경제·환율·금리·증시 브리핑",
    when: "매일 오전 8시",
    prompt:
      "한국시간 매일 오전 8시에 경제·환율·금리·증시 핵심 브리핑을 보내줘.\n새롭고 중요한 이슈 5개 이내로 압축해줘.\n각 항목마다 기준 날짜·시간, 확인된 수치, 원문 출처,\n핵심 변화와 실무적 의미를 한 줄씩 알려줘.\n전날과 같은 내용은 새로운 변화가 없다면 반복하지 마.",
  },
  close18: {
    label: "관심 종목·공시",
    when: "국내 증시 거래일 오후 6시",
    prompt:
      "국내 증시 거래일 한국시간 오후 6시에 관심 종목\n[종목]의 종가, 등락, 주요 공시와 뉴스를 확인해줘.\n공시 원문과 발표 시각을 우선하고, 확인된 사실과 추정은 구분해줘.\n휴장일은 휴장이라고 알려줘. 매매 판단은 대신하지 마.",
  },
  weeklyMon: {
    label: "금융당국·세무기관 발표",
    when: "매주 월요일 오전 8시 30분",
    prompt:
      "매주 월요일 한국시간 오전 8시 30분에 지난 7일간\n금융위원회·금융감독원·국세청·한국거래소의 공식 발표 중\n회계·재무 실무에 중요한 변경사항 최대 5개를 정리해줘.\n발표일·시행일·공식 링크·확인할 일만 적고,\n중요한 새 내용이 없으면 '주요 변경 없음'이라고 알려줘.",
  },
  monthly1: {
    label: "회계·세무 제도 변경",
    when: "매월 1일 오전 9시",
    prompt:
      "매월 1일 한국시간 오전 9시에 지난달 공개된 국내 주요\n회계·세무 제도 변경사항을 공식 자료 중심으로 요약해줘.\n확정·시행·예고·검토 중인 사항을 구분하고\n발표일, 시행일, 실무에 미치는 영향, 원문 링크를 표시해줘.",
  },
};
