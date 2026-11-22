import { Masthead } from "@/components/Masthead";
import { Pet } from "@/components/Pet";
import { NOTION_PAGES } from "@/lib/prompts";
import { SNAPSHOT_NOTE } from "@/lib/guide";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="skip">
        본문으로 건너뛰기
      </a>
      <Masthead />
      <main id="main" className="wrap">
        {children}
      </main>
      <footer className="wrap site-foot">
        <p>
          내용의 원본은 Notion입니다 ({SNAPSHOT_NOTE}, 자동 동기화는 설정 필요).{" "}
          <a href={NOTION_PAGES.main} target="_blank" rel="noreferrer">
            Notion 원문 보기
          </a>
        </p>
        <p>개인 계정·공개 정보 전용 — 회사 자료는 넣지 않아요.</p>
      </footer>
      <Pet />
    </>
  );
}
