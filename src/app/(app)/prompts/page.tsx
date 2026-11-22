import { PromptSearch } from "@/components/PromptSearch";
import { SNAPSHOT_NOTE } from "@/lib/guide";

export const metadata = { title: "프롬프트 · AI 업무 수첩" };

export default async function PromptsPage({ searchParams }: { searchParams: Promise<{ q?: string; g?: string }> }) {
  const { q, g } = await searchParams;
  return (
    <>
      <header className="page-title">
        <h1>업무별 프롬프트</h1>
        <p>찾아서 펼치고, 복사하거나 바로 ChatGPT·Claude로 보내세요. 실제 회사 자료 대신 가상 데이터·공개 자료로 써요.</p>
        <p className="source-note">{SNAPSHOT_NOTE} · 검색은 이 화면 안에서만 돼요</p>
      </header>
      <PromptSearch initialQ={q ?? ""} initialG={g ?? ""} />

    </>
  );
}
