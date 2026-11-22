import { Builder } from "@/components/Builder";

export const metadata = { title: "프롬프트 제조기 · 퇴근하자" };

export default async function BuilderPage({ searchParams }: { searchParams: Promise<{ task?: string; preset?: string }> }) {
  const { task, preset } = await searchParams;
  return (
    <>
      <header className="page-title">
        <h1>프롬프트 제조기</h1>
        <p>작업을 고르고 빈칸 몇 개만 채우면, Notion에 정리해 둔 기본 프롬프트에 그대로 들어가 완성돼요.</p>
      </header>
      <Builder initialTask={task} initialPreset={preset} />
    </>
  );
}
