import { Masthead } from "@/components/Masthead";
import { DATA_MODE } from "@/lib/data";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {DATA_MODE === "mock" && (
        <div className="mock-band" role="note">
          <div className="wrap">
            <b>가상 데이터</b> 실제 시세·공시·발표가 아닙니다. 공식 API 연결 전 시험 버전이며, 종목도 가상 종목입니다.
          </div>
        </div>
      )}
      <Masthead />
      <main className="wrap">{children}</main>
      <footer className="wrap site-foot">
        <p className="meta">
          개인 계정·공개 데이터 전용. 회사 ERP·메일·계좌·장부·거래처·내부 자료는 연결하지 않습니다. 전표 확정·지급·신고는 담당자 검토·승인 대상입니다.
        </p>
      </footer>
    </>
  );
}
