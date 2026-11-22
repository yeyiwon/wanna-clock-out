import { DragonNest } from "@/components/DragonNest";

export const metadata = { title: "드래곤 둥지 · AI 업무 수첩" };

export default function DragonPage() {
  return (
    <>
      <header className="page-title">
        <h1>드래곤 둥지</h1>
        <p>함께 일하는 작은 친구예요. 쓰다듬고, 일하면서 모은 간식을 주면 조금씩 자라요.</p>
      </header>
      <DragonNest />
    </>
  );
}
