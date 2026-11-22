import { Masthead } from "@/components/Masthead";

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
          개인 계정·공개 데이터 전용. 회사 ERP·메일·계좌·장부·거래처·내부 자료는 연결하지 않습니다. 전표 확정·지급·신고는 담당자 검토·승인 대상입니다.
        </p>
      </footer>
    </>
  );
}
