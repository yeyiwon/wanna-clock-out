import { Builder } from "@/components/Builder";

export const metadata = { title: "AI 도우미 · 퇴근하자" };

export default async function BuilderPage({ searchParams }: { searchParams: Promise<{ task?: string; preset?: string }> }) {
  const { task, preset } = await searchParams;
  return (
    <>
      <header className="page-title">
        <h1>AI 도우미</h1>
        <p>업무를 고르고 몇 칸만 채우면 ChatGPT·Claude에 바로 붙여넣을 요청문이 완성돼요.</p>
      </header>
      <Builder initialTask={task} initialPreset={preset} />
    </>
  );
}
