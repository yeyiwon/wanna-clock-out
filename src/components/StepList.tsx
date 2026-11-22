import type { SetupStep } from "@/lib/guide";
import { PROMPTS } from "@/lib/prompts";
import { CopyBlock } from "./CopyBlock";
import { Icon } from "./Icon";

export function StepList({ steps }: { steps: SetupStep[] }) {
  return (
    <ol className="steplist">
      {steps.map((s, i) => {
        const p = s.promptId ? PROMPTS.find((x) => x.id === s.promptId) : undefined;
        return (
          <li key={s.id} className="step">
            <span className="step-n" aria-hidden>
              {i + 1}
            </span>
            <div className="step-body">
              <h3>{s.title}</h3>
              {s.lead && <p className="step-lead">{s.lead}</p>}
              {s.bullets && (
                <ul className="bullets">
                  {s.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
              {p && <CopyBlock p={p} />}
              {s.note && <p className="hint-note">{s.note}</p>}
              {s.links && (
                <p className="links">
                  {s.links.map((l) => (
                    <a key={l.url} href={l.url} target="_blank" rel="noreferrer">
                      {l.label} <Icon name="external" size={13} />
                    </a>
                  ))}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
