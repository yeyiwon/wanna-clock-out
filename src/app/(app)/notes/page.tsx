import { NotesBoard } from "@/components/NotesBoard";
import { NOTION_PAGES } from "@/lib/prompts";

export const metadata = { title: "노트 · 퇴근하자" };

// Notion에 있는 내용은 여기서 다시 만들지 않고 링크로 연다
const NOTION = [
  { title: "메인 가이드", href: NOTION_PAGES.main },
  { title: "실무 프롬프트", href: NOTION_PAGES.best6 },
  { title: "경제·회계 알림", href: NOTION_PAGES.alerts },
  { title: "ChatGPT 개인 설정", href: NOTION_PAGES.chatgpt },
  { title: "Claude 개인 설정", href: NOTION_PAGES.claude },
];

export default function NotesPage() {
  return (
    <>
      <header className="page-title">
        <h1>노트</h1>
        <p>자주 쓰는 지침·체크리스트·링크. 이 브라우저에만 저장돼요.</p>
      </header>
      <NotesBoard notion={NOTION} />
    </>
  );
}
