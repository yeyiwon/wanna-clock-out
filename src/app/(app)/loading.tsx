/** 메뉴를 누르면 서버 응답을 기다리지 않고 바로 보이는 뼈대 화면 */
export default function Loading() {
  return (
    <div className="skel" aria-busy="true" aria-label="불러오는 중">
      <div className="skel-line skel-title" />
      <div className="skel-line skel-sub" />
      <div className="skel-grid">
        <div className="skel-card" />
        <div className="skel-card" />
        <div className="skel-card skel-wide" />
      </div>
    </div>
  );
}
