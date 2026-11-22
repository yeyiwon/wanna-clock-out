import { Knowledge } from "@/components/Knowledge";

export const metadata = { title: "내 지식 · 퇴근하자" };

export default function NotesPage() {
  return (
    <>
      <header className="page-title">
        <h1>내 지식</h1>
        <p>자주 쓰는 템플릿, 즐겨찾는 Notion 문장, 직접 검증한 방법과 메모를 한곳에서 다시 꺼내 써요.</p>
      </header>
      <Knowledge />
    </>
  );
}
