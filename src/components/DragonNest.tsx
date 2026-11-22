"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Dragon } from "./Dragon";
import type { Reaction } from "./Dragon3D";
import { STAGES, dailyVisit, feed, pet, rename, stageOf, useDragon } from "./dragon-store";
import { petSay } from "./pet-bus";

const Dragon3D = dynamic(() => import("./Dragon3D"), {
  ssr: false,
  loading: () => (
    <div className="nest-loading">
      <Dragon mood="think" size={120} />
      <span>둥지를 데우는 중…</span>
    </div>
  ),
});

function kstHour() {
  return new Date(Date.now() + 9 * 3600 * 1000).getUTCHours();
}

const subscribeMotion = (cb: () => void) => {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

export function DragonNest() {
  const { state, blocked } = useDragon();
  const [reaction, setReaction] = useState<Reaction>(null);
  const [awake, setAwake] = useState(false);
  const [say, setSay] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const n = useRef(0);
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia("(prefers-reduced-motion: reduce)").matches, () => false);
  const night = useSyncExternalStore(
    () => () => {},
    () => {
      const h = kstHour();
      return h >= 0 && h < 6;
    },
    () => false,
  );
  const sleeping = night && !awake;

  const talk = (t: string) => {
    setSay(t);
    setTimeout(() => setSay((cur) => (cur === t ? null : cur)), 3200);
  };
  const react = (type: NonNullable<Reaction>["type"]) => setReaction({ type, n: ++n.current });

  useEffect(() => {
    const today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
    const t = setTimeout(() => {
      if (dailyVisit(today)) talk("오늘도 와 줬네요! 간식 2개 받았어요.");
    }, 400);
    return () => clearTimeout(t);
  }, []);

  if (!state) return <div className="nest-loading" />;
  const st = stageOf(state.xp);

  const doPet = () => {
    if (sleeping) setAwake(true);
    const grew = pet();
    react(grew ? "grow" : "pet");
    const lines = ["헤헤, 간지러워요!", "기분 좋아요~", "더 쓰다듬어 주세요!", "뿌듯해요!"];
    talk(grew ? `와! ${stageOf(state.xp + 1).name}(으)로 자랐어요!` : sleeping ? "음냐… 깼어요!" : lines[n.current % lines.length]);
    if (grew) petSay("happy", "저 자랐어요!", 3000);
  };

  const doFeed = () => {
    if (sleeping) setAwake(true);
    const r = feed();
    if (r === "empty") {
      react("poke");
      talk("간식이 없어요. 프롬프트를 만들거나 복사하면 생겨요!");
      return;
    }
    react("eat");
    setTimeout(() => {
      if (r === "grew") {
        react("grow");
        talk("냠냠… 어? 몸이 커졌어요!");
      } else talk("냠냠! 맛있어요!");
    }, 900);
  };

  return (
    <div className="nest">
      <div className="nest-stage">
        {say && (
          <p className="nest-say" role="status">
            {say}
          </p>
        )}
        {sleeping && !say && <p className="nest-zzz" aria-label="자는 중">Z z z</p>}
        <Dragon3D
          scale={st.scale}
          reaction={reaction}
          sleeping={sleeping}
          reduced={reduced}
          onStroke={doPet}
          onPoke={() => {
            if (sleeping) {
              setAwake(true);
              talk("하암… 안녕하세요!");
            } else talk(["앗, 콕!", "왜요왜요?", "헤헷"][n.current % 3]);
            react("poke");
            n.current++;
          }}
          fallback={<Dragon mood="happy" size={180} title="아기 드래곤 (3D를 표시할 수 없어 그림으로 보여요)" />}
        />
        <p className="nest-hint">드래곤을 손가락이나 마우스로 문지르면 쓰다듬어요. 콕 누르면 반응해요.</p>
      </div>

      <aside className="nest-panel" aria-label="드래곤 상태">
        <div className="nest-name">
          {editing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                rename(String(new FormData(e.currentTarget).get("name") ?? ""));
                setEditing(false);
              }}
            >
              <label htmlFor="dname" className="sr-only">
                이름
              </label>
              <input id="dname" name="name" className="input" defaultValue={state.name} maxLength={12} autoFocus />
              <button className="btn" type="submit">
                저장
              </button>
            </form>
          ) : (
            <>
              <h2>{state.name}</h2>
              <button type="button" className="linklike" onClick={() => setEditing(true)}>
                이름 바꾸기
              </button>
            </>
          )}
        </div>
        <p className="stage-line">
          <span className="stage-badge">{st.name}</span>
          {st.next ? (
            <span className="dim small">다음 단계까지 {st.next - state.xp} 경험치</span>
          ) : (
            <span className="dim small">다 자랐어요!</span>
          )}
        </p>
        <div className="xpbar" role="progressbar" aria-label="성장" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(st.progress * 100)}>
          <span style={{ width: `${Math.round(st.progress * 100)}%` }} />
        </div>
        <ol className="stages" aria-label="성장 단계">
          {STAGES.map((s, i) => (
            <li key={s.name} className={i <= st.index ? "on" : undefined}>
              {s.name}
            </li>
          ))}
        </ol>

        <div className="nest-actions">
          <button type="button" className="btn primary big" onClick={doPet}>
            쓰다듬기
          </button>
          <button type="button" className="btn big" onClick={doFeed}>
            간식 주기 <span className="treats num">{state.treats}</span>
          </button>
        </div>

        <dl className="nest-stats">
          <div>
            <dt>쓰다듬기</dt>
            <dd className="num">{state.pets}</dd>
          </div>
          <div>
            <dt>먹은 간식</dt>
            <dd className="num">{state.meals}</dd>
          </div>
          <div>
            <dt>만든 프롬프트</dt>
            <dd className="num">{state.prompts}</dd>
          </div>
          <div>
            <dt>복사</dt>
            <dd className="num">{state.copies}</dd>
          </div>
        </dl>
        <p className="nest-note">
          간식은 프롬프트를 만들거나 복사할 때, 그리고 하루 첫 방문 때 생겨요. 오래 못 와도 배고파하거나 아프지 않아요. 성장 기록은 이 브라우저에 저장돼요.
        </p>
        {blocked && <p className="note warn">이 브라우저가 저장을 막고 있어 성장 기록이 남지 않아요.</p>}
      </aside>
    </div>
  );
}
