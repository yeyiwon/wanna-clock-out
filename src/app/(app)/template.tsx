// 화면을 옮길 때마다 본문이 살짝 떠오르며 바뀐다 (reduced-motion 이면 생략)
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
