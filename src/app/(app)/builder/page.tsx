import { Builder } from "@/components/Builder";

export const metadata = { title: "프롬프트 제조기 · AI 업무 수첩" };

export default function BuilderPage() {
  return (
    <>
      <header className="page-title">
        <h1>프롬프트 제조기</h1>
        <p>작업을 고르고 빈칸만 채우면 ChatGPT·Claude에 바로 붙여넣을 프롬프트가 완성돼요. AI를 부르지 않고 이 화면에서 바로 조립해요.</p>
      </header>
      <Builder />
    </>
  );
}
