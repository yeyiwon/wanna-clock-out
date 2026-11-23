import { Masthead } from "@/components/Masthead";
import { NOTION_PAGES } from "@/lib/prompts";
import { SNAPSHOT_NOTE } from "@/lib/guide";
import { Pet } from "@/components/Pet";
import { ScrollReset } from "@/components/ScrollReset";
import { PointerGlow } from "@/components/PointerGlow";
import "../shell.css";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="skip">
        본문으로 건너뛰기
      </a>
      <ScrollReset />
      <PointerGlow />
      <div className="shell">
        <Masthead />
        <div className="shell-main">
          <main id="main" className="wrap">
            {children}
          </main>
          <footer className="wrap site-foot">
        <p>
          {SNAPSHOT_NOTE}.{" "}
          <a href={NOTION_PAGES.main} target="_blank" rel="noreferrer">
            Notion 원문 보기
          </a>
        </p>
        <p>개인 계정·공개 정보 전용 — 회사 자료는 넣지 않아요.</p>
          </footer>
        </div>
      </div>
      <Pet />
    </>
  );
}
