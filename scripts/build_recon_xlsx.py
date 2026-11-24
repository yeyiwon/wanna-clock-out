"""전표·증빙·은행 대사 Excel 자동화 파일과 가상 샘플을 만든다 (개발자용 스크립트, 사용자는 결과 xlsx만 받는다).

- 표준 라이브러리만 사용. 수식 기반 — 붙여넣으면 Excel이 자동 계산 (매크로·Power Query·Python 불필요).
- 기존 MVP 수식은 17행에 범위가 고정돼 새 자료를 추가하면 계산되지 않았다 → 결과 500건, 원본 5,000행까지 계산하도록 다시 만든다.
- 판정 규칙은 기존 MVP와 같다 (빈 거래일의 주말 오판·빈 증빙번호의 중복 오판만 바로잡음).

산출물
  public/downloads/recon-automation.xlsx   자동화 파일 (기본 가상 17건 포함)
  public/downloads/recon-sample-new.xlsx   새 가상 자료 30건 (붙여넣기 연습용)
  src/lib/recon-sample-new.ts              웹 미리보기·테스트용 같은 30건
  .playwright-mcp/recon-test-*.xlsx        검증용 (붙여넣기 결과를 미리 합친 파일)
"""
import datetime as dt
import json
import os
import re
import zipfile
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES_ROWS = int(os.environ.get("RES_ROWS", 500))     # 결과 시트가 계산하는 전표 수
SRC_ROWS = int(os.environ.get("SRC_ROWS", 5000))    # 원본 시트 범위
BANK_CHECK = int(os.environ.get("BANK_CHECK", 2000))
LIGHT = os.environ.get("LIGHT") == "1"  # 검증용 가벼운 파일만 만들기 (같은 수식, 범위만 축소)

# ── 기존 MVP의 가상 17건 읽기 ─────────────────────────────
def read_mvp():
    src = os.path.join(ROOT, "scripts/source/recon-mvp.xlsx")
    z = zipfile.ZipFile(src)
    import xml.etree.ElementTree as ET
    ns = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    ss = ["".join(t.text or "" for t in si.iter("{%s}t" % ns["m"])) for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si", ns)]

    def sheet(i, cols):
        x = ET.fromstring(z.read(f"xl/worksheets/sheet{i}.xml"))
        out = []
        for row in x.findall(".//m:sheetData/m:row", ns)[1:]:
            r = {}
            for c in row.findall("m:c", ns):
                v = c.find("m:v", ns)
                col = re.sub(r"\d", "", c.get("r"))
                r[col] = ss[int(v.text)] if (c.get("t") == "s" and v is not None) else (v.text if v is not None else "")
            out.append([r.get(c, "") for c in cols])
        return out

    return {
        "voucher": sheet(3, "ABCDEFGHIJK"),
        "gl": sheet(4, "ABCDE"),
        "evidence": sheet(5, "ABCD"),
        "bank": sheet(6, "ABCDEF"),
    }

# ── 새 가상 자료 30건 ─────────────────────────────────────
def serial(d):
    return (d - dt.date(1899, 12, 30)).days

def new_sample():
    base = dt.date(2026, 12, 1)  # 화요일
    V, G, E, B = [], [], [], []
    cases = [
        # id, 일 오프셋(None=누락), 증빙, 내용, 유형, 예상액, 작성, 승인, 입력, 역분개참조
        ("N001", 0, "E001", "사무용품 지급", "일반", -150000, "작성D", "승인E", "전산", ""),
        ("N002", 0, "E002", "용역대금 입금", "일반", 320000, "작성D", "승인E", "전산", ""),
        ("N003", 1, "E003", "공급사 지급 A", "일반", -210000, "작성D", "승인E", "전산", ""),
        ("N004", 1, "E003", "공급사 지급 B", "일반", -210000, "작성F", "승인E", "전산", ""),
        ("N005", None, "E005", "거래일 누락", "일반", -66000, "작성D", "승인E", "전산", ""),
        ("N006", 1, "E006", "차대 5,000원 차이", "일반", -250000, "작성D", "승인E", "전산", ""),
        ("N007", 2, "E007", "매출대금 3회 분할입금", "부분입금", 400000, "작성F", "승인E", "전산", ""),
        ("N008", 2, "E008", "반품 환불", "환불", 45000, "작성D", "승인E", "전산", ""),
        ("N009", 2, "E009", "수수료 차감 입금", "일반", 200000, "작성D", "승인E", "전산", ""),
        ("N010", 2, "E010", "선행 지급 역분개", "역분개", 150000, "작성F", "승인E", "전산", "N001"),
        ("N011", 1, "E011", "출금일 3일 시차", "일반", -98000, "작성D", "승인E", "전산", ""),
        ("N012", 1, "E012", "출금일 2일 시차(허용)", "일반", -87000, "작성D", "승인E", "전산", ""),
        ("N013", 2, "E013", "작성자=승인자", "일반", -55000, "작성D", "작성D", "전산", ""),
        ("N014", 2, "E014", "은행 기록 없음", "일반", -120000, "작성F", "승인E", "전산", ""),
        ("N015", 3, "E015", "정상 반복 거래 1", "일반", -33000, "작성D", "승인E", "전산", ""),
        ("N016", 3, "E016", "정상 반복 거래 2", "일반", -33000, "작성D", "승인E", "전산", ""),
        ("N017", 3, "E017", "수기 전표(평일)", "일반", -410000, "작성F", "승인E", "수기", ""),
        ("N018", 4, "E018", "토요일 전기", "일반", -77000, "작성D", "승인E", "전산", ""),
        ("N019", 6, "E019", "증빙 누락", "일반", -64000, "작성D", "승인E", "전산", ""),
        ("N020", 6, "E020", "입출금 부호 반대", "일반", -130000, "작성F", "승인E", "전산", ""),
        ("N021", 6, "E021", "증빙금액 2,000원 차이", "일반", -90000, "작성D", "승인E", "전산", ""),
        ("N022", 7, "E022", "고액 정상 지급", "일반", -3000000, "작성D", "승인E", "전산", ""),
        ("N023", 7, "E023", "차대 오류 + 은행 없음", "일반", -48000, "작성F", "승인E", "전산", ""),
        ("N024", 7, "E024", "정상 지급", "일반", -27000, "작성D", "승인E", "전산", ""),
        ("N025", 8, "E025", "정상 입금", "일반", 560000, "작성D", "승인E", "전산", ""),
        ("N026", 8, "E026", "증빙 2장 나눠 받음", "일반", -180000, "작성F", "승인E", "전산", ""),
        ("N027", 8, "E027", "지급 2회 분할", "일반", -300000, "작성D", "승인E", "전산", ""),
        ("N028", 9, "E028", "정상 지급", "일반", -15000, "작성D", "승인E", "전산", ""),
        ("N029", 9, "E029", "정상 입금", "일반", 72000, "작성F", "승인E", "전산", ""),
        ("N030", 9, "E030", "정상 지급", "일반", -41000, "작성D", "승인E", "전산", ""),
    ]
    gl_n = ev_n = bk_n = 0
    for i, (vid, off, doc, desc, kind, amt, mk, ap, inp, rev) in enumerate(cases, 1):
        d = base + dt.timedelta(days=off) if off is not None else None
        V.append([vid, serial(d) if d else "", doc, desc, kind, amt, mk, ap, inp, rev, f"NR-{i:03d}"])
        a = abs(amt)
        gl_n += 1; G.append([vid, "차변", "가상 계정 A", a, f"NG-{gl_n:03d}"])
        gl_n += 1; G.append([vid, "대변", "가상 계정 B", a - (5000 if vid == "N006" else 0) - (3000 if vid == "N023" else 0), f"NG-{gl_n:03d}"])
        if vid != "N019":
            if vid == "N026":
                for part in (100000, 80000):
                    ev_n += 1; E.append([doc, vid, part, f"NE-{ev_n:03d}"])
            else:
                ev_n += 1; E.append([doc, vid, a - (2000 if vid == "N021" else 0), f"NE-{ev_n:03d}"])
        bdate = d or (base + dt.timedelta(days=1))
        if vid in ("N014", "N023"):
            continue
        if vid == "N007":
            parts = [(150000, 0), (150000, 0), (100000, 1)]
        elif vid == "N027":
            parts = [(-200000, 0), (-100000, 0)]
        elif vid == "N009":
            parts = [(198500, 0)]
        elif vid == "N020":
            parts = [(-amt, 0)]
        elif vid == "N011":
            parts = [(amt, 3)]
        elif vid == "N012":
            parts = [(amt, 2)]
        else:
            parts = [(amt, 0)]
        for k, (pa, lag) in enumerate(parts):
            bk_n += 1
            B.append([f"T{bk_n:03d}", serial(bdate + dt.timedelta(days=lag)), vid, pa, desc if len(parts) == 1 else f"{desc} {k+1}", f"NB-{bk_n:03d}"])
    for desc, pa in (("이자 입금(전표 없음)", 1200), ("미확인 출금(전표 없음)", -33000)):
        bk_n += 1
        B.append([f"T{bk_n:03d}", serial(base + dt.timedelta(days=5)), "미연결", pa, desc, f"NB-{bk_n:03d}"])
    return {"voucher": V, "gl": G, "evidence": E, "bank": B}

# ── xlsx 쓰기 (최소 SpreadsheetML) ─────────────────────────
def col(n):
    s = ""
    while n:
        n, r = divmod(n - 1, 26)
        s = chr(65 + r) + s
    return s

STYLE_HEAD, STYLE_DATE, STYLE_NUM, STYLE_TITLE, STYLE_MUTED, STYLE_INPUT = 1, 2, 3, 4, 5, 6

def cell(ref, v=None, f=None, s=0):
    st = f' s="{s}"' if s else ""
    if f is not None:
        return f'<c r="{ref}"{st}><f>{escape(f)}</f></c>'
    if v is None or v == "":
        return f'<c r="{ref}"{st}/>' if s else ""
    if isinstance(v, (int, float)):
        return f'<c r="{ref}"{st}><v>{v}</v></c>'
    return f'<c r="{ref}"{st} t="inlineStr"><is><t xml:space="preserve">{escape(str(v))}</t></is></c>'

def sheet_xml(rows, widths=None, freeze=None, cf="", dv="", extra=""):
    cols = ""
    if widths:
        cols = "<cols>" + "".join(f'<col min="{i}" max="{i}" width="{w}" customWidth="1"/>' for i, w in enumerate(widths, 1)) + "</cols>"
    pane = ""
    if freeze:
        c, r = freeze
        pane = f'<sheetViews><sheetView workbookViewId="0"><pane xSplit="{c}" ySplit="{r}" topLeftCell="{col(c+1)}{r+1}" activePane="bottomRight" state="frozen"/></sheetView></sheetViews>'
    body = "".join(f'<row r="{i}">{"".join(cs)}</row>' for i, cs in rows if cs)
    return ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            f'{pane}{cols}<sheetData>{body}</sheetData>{cf}{dv}{extra}</worksheet>')

def data_sheet(header, data, kinds):
    """원본 시트: 머리글 + 값. kinds: 'd'=날짜 'n'=금액 't'=문자"""
    rows = [(1, [cell(f"{col(i)}1", h, s=STYLE_HEAD) for i, h in enumerate(header, 1)])]
    for r, rec in enumerate(data, 2):
        cs = []
        for i, (v, k) in enumerate(zip(rec, kinds), 1):
            if k in "dn" and v not in ("", None):
                v = int(float(v))
            cs.append(cell(f"{col(i)}{r}", v, s=STYLE_DATE if k == "d" else STYLE_NUM if k == "n" else 0))
        rows.append((r, cs))
    return rows

H_V = ["전표ID", "거래일", "증빙번호", "거래 설명(가상)", "유형", "은행예상액(원)", "작성자(가상)", "승인자(가상)", "입력방법", "역분개 참조", "원본행ID"]
H_G = ["전표ID", "차/대", "가상 계정", "금액(원)", "원본행ID"]
H_E = ["증빙번호", "전표ID", "증빙금액(원)", "원본행ID"]
H_B = ["거래ID", "은행거래일", "참조전표ID", "은행금액(원)", "거래 설명(가상)", "원본행ID"]

def kinds(s):
    return s.replace(" ", "")

R = lambda c, r: f"{c}{r}"
V_ = lambda c, r: f"전표원본!{c}{r}"
RNG = lambda sh, c: f"{sh}!${c}$2:${c}${SRC_ROWS + 1}"

RESULT_HEAD = ["전표ID", "내용", "최종 판정", "확인 사유", "원본행ID", "전표 판정", "전표 사유", "은행 판정", "은행 사유",
               "담당 검토", "승인 상태", "후속 조치",
               "차변", "대변", "증빙건수", "증빙번호 사용", "증빙금액 차이", "주의 신호", "은행합계", "은행건수", "시차 2일 초과"]

def result_rows():
    rows = [(1, [cell(f"{col(i)}1", h, s=STYLE_HEAD) for i, h in enumerate(RESULT_HEAD, 1)])]
    for r in range(2, RES_ROWS + 2):
        s = r  # 결과 r행 = 전표원본 r행
        A = R("A", r)
        f = {
            "A": f'IF({V_("A", s)}="","",{V_("A", s)}&"")',
            "B": f'IF({A}="","",{V_("D", s)}&"")',
            "C": f'IF({A}="","",IF({R("H", r)}="미일치","미일치",IF(OR({R("F", r)}="검토 필요",{R("H", r)}="검토 필요"),"검토 필요","정상 일치")))',
            "D": f'IF({A}="","",IF(AND({R("G", r)}="정상",{R("I", r)}="정상"),"—",IF({R("G", r)}="정상",{R("I", r)},IF({R("I", r)}="정상",{R("G", r)},{R("G", r)}&" · "&{R("I", r)}))))',
            "E": f'IF({A}="","",{V_("K", s)}&"")',
            "F": f'IF({A}="","",IF(OR({V_("B", s)}="",{R("M", r)}<>{R("N", r)},{R("O", r)}=0,{R("P", r)}>1,{V_("G", s)}={V_("H", s)},{R("Q", r)}<>0,{R("R", r)}="추가 검토"),"검토 필요","정상 일치"))',
            "G": (f'IF({A}="","",IF({V_("B", s)}="","거래일 누락",IF({R("M", r)}<>{R("N", r)},"차대 불일치",IF({R("O", r)}=0,"증빙 누락",'
                  f'IF({R("P", r)}>1,"증빙번호 중복",IF({V_("G", s)}={V_("H", s)},"승인분리 오류",IF({R("Q", r)}<>0,"증빙금액 불일치",'
                  f'IF({R("R", r)}="추가 검토","수기/주말/역분개/환불","정상"))))))))'),
            "H": f'IF({A}="","",IF({R("T", r)}=0,"미일치",IF(OR({V_("F", s)}-{R("S", r)}<>0,{R("T", r)}>1,{R("U", r)}>0),"검토 필요","정상 일치")))',
            "I": f'IF({A}="","",IF({R("T", r)}=0,"은행 미매칭",IF({V_("F", s)}-{R("S", r)}<>0,"은행 금액 불일치",IF({R("T", r)}>1,"분할 입출금",IF({R("U", r)}>0,"날짜 시차 초과","정상")))))',
            "M": f'IF({A}="","",SUMIFS({RNG("분개원본", "D")},{RNG("분개원본", "A")},{A},{RNG("분개원본", "B")},"차변"))',
            "N": f'IF({A}="","",SUMIFS({RNG("분개원본", "D")},{RNG("분개원본", "A")},{A},{RNG("분개원본", "B")},"대변"))',
            "O": f'IF({A}="","",COUNTIF({RNG("증빙원본", "B")},{A}))',
            "P": f'IF(OR({A}="",{V_("C", s)}=""),0,COUNTIF({RNG("전표원본", "C")},{V_("C", s)}))',
            "Q": f'IF({A}="","",IF({R("O", r)}=0,0,SUMIF({RNG("증빙원본", "B")},{A},{RNG("증빙원본", "C")})-ABS({V_("F", s)})))',
            "R": f'IF({A}="","",IF(OR({V_("I", s)}="수기",IF({V_("B", s)}="",FALSE,WEEKDAY({V_("B", s)},2)>5),{V_("E", s)}="역분개",{V_("E", s)}="환불"),"추가 검토","정상"))',
            "S": f'IF({A}="","",SUMIF({RNG("은행원본", "C")},{A},{RNG("은행원본", "D")}))',
            "T": f'IF({A}="","",COUNTIF({RNG("은행원본", "C")},{A}))',
            "U": (f'IF(OR({A}="",{V_("B", s)}=""),0,COUNTIFS({RNG("은행원본", "C")},{A},{RNG("은행원본", "B")},">"&({V_("B", s)}+2))'
                  f'+COUNTIFS({RNG("은행원본", "C")},{A},{RNG("은행원본", "B")},"<"&({V_("B", s)}-2)))'),
        }
        cs = []
        for i in range(1, len(RESULT_HEAD) + 1):
            c = col(i)
            if c in f:
                cs.append(cell(f"{c}{r}", f=f[c], s=STYLE_NUM if c in "MNQS" else 0))
            else:
                cs.append(cell(f"{c}{r}", s=STYLE_INPUT))  # 담당 검토·승인·후속 조치: 사람이 입력
        rows.append((r, cs))
    return rows

def bank_check_rows():
    rows = [(1, [cell("A1", "거래ID", s=STYLE_HEAD), cell("B1", "참조전표ID", s=STYLE_HEAD), cell("C1", "전표 연결", s=STYLE_HEAD)])]
    for r in range(2, BANK_CHECK + 2):
        rows.append((r, [
            cell(f"A{r}", f=f'IF(은행원본!A{r}="","",은행원본!A{r}&"")'),
            cell(f"B{r}", f=f'IF(A{r}="","",은행원본!C{r}&"")'),
            cell(f"C{r}", f=f'IF(A{r}="","",IF(COUNTIF({RNG("전표원본", "A")},은행원본!C{r})=0,"전표 없음","연결"))'),
        ]))
    return rows

def summary_rows():
    rr = f"결과!$C$2:$C${RES_ROWS + 1}"
    items = [
        ("전체 전표", f'COUNTIF(결과!$A$2:$A${RES_ROWS + 1},"?*")'),
        ("미일치", f'COUNTIF({rr},"미일치")'),
        ("검토 필요", f'COUNTIF({rr},"검토 필요")'),
        ("정상 일치", f'COUNTIF({rr},"정상 일치")'),
        ("", None),
        ("원본 전표 행", f'COUNTA({RNG("전표원본", "A")})'),
        ("분개 행", f'COUNTA({RNG("분개원본", "A")})'),
        ("증빙 행", f'COUNTA({RNG("증빙원본", "A")})'),
        ("은행 행", f'COUNTA({RNG("은행원본", "A")})'),
        ("은행에만 있는 거래", f'COUNTIF(은행확인!$C$2:$C${BANK_CHECK + 1},"전표 없음")'),
        ("", None),
        ("차변 합계", f'SUMIF({RNG("분개원본", "B")},"차변",{RNG("분개원본", "D")})'),
        ("대변 합계", f'SUMIF({RNG("분개원본", "B")},"대변",{RNG("분개원본", "D")})'),
        ("은행예상액 합계", f'SUM({RNG("전표원본", "F")})'),
        ("은행 거래 합계", f'SUM({RNG("은행원본", "D")})'),
        ("", None),
        ("계산 범위 확인", f'IF(COUNTA({RNG("전표원본", "A")})>{RES_ROWS},"전표가 {RES_ROWS}건을 넘어 일부가 계산되지 않음","정상 — 전표 {RES_ROWS}건까지 계산")'),
    ]
    rows = [(1, [cell("A1", "전표·증빙·은행 대사 — 요약", s=STYLE_TITLE)]),
            (2, [cell("A2", "‘정상 일치’는 규칙 검사 통과이지 회계 승인이 아닙니다. 미일치 → 검토 필요 → 정상 일치 순서로 확인하세요.", s=STYLE_MUTED)])]
    for i, (label, f) in enumerate(items, 4):
        if not label:
            continue
        rows.append((i, [cell(f"A{i}", label), cell(f"B{i}", f=f, s=STYLE_NUM)]))
    return rows

def guide_rows():
    lines = [
        ("전표·증빙·은행 대사 자동화 (가상 데이터 연습용)", STYLE_TITLE),
        ("1. 원본 4개 시트(전표원본·분개원본·증빙원본·은행원본)의 2행부터 자료를 붙여넣습니다. 머리글과 열 순서는 그대로 둡니다.", 0),
        ("    새 자료로 바꿀 때는 기존 2행 아래 내용을 지운 뒤 붙여넣고, 이어 붙일 때는 마지막 행 아래에 붙여넣습니다.", STYLE_MUTED),
        ("2. 계산은 자동입니다. 값이 바뀌지 않으면 수식 → 계산 옵션을 ‘자동’으로 바꾸거나 F9를 누릅니다.", 0),
        ("3. ‘결과’ 시트에서 최종 판정을 미일치 → 검토 필요 → 정상 일치 순서로 보고, 담당 검토·승인 상태·후속 조치(J~L열)는 직접 적습니다.", 0),
        ("", 0),
        ("판정: 정상 일치 = 설정된 검사 모두 통과 / 검토 필요 = 예외가 하나 이상 / 미일치 = 맞는 은행 거래가 없음", 0),
        ("검사: 거래일 누락, 차대 불일치, 증빙 누락, 증빙번호 중복, 작성자=승인자, 증빙금액 차이, 수기·주말·역분개·환불, 은행 금액 차이, 분할 입출금, 2일 넘는 시차", 0),
        (f"범위: 전표 {RES_ROWS}건, 원본 각 {SRC_ROWS}행, 은행 연결 확인 {BANK_CHECK}행까지. 은행 거래는 ‘참조전표ID’로 전표와 연결합니다(자동 매칭 아님).", STYLE_MUTED),
        ("주의: 실제 회사 자료는 회사가 허용한 PC·Excel 안에서만 다루고, 개인 AI·클라우드·웹사이트에 올리지 마세요. 자동 판정은 승인이 아닙니다.", STYLE_MUTED),
    ]
    return [(i, [cell(f"A{i}", t, s=s)]) for i, (t, s) in enumerate(lines, 1) if t]

STYLES = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/></numFmts>
<fonts count="4"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="14"/><name val="맑은 고딕"/></font><font><sz val="10"/><color rgb="FF6B7280"/><name val="맑은 고딕"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEEF2F6"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFFBEA"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FFCBD5E1"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="7">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="0" fillId="3" borderId="0" xfId="0" applyFill="1"/>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
<dxfs count="3">
<dxf><font><b/><color rgb="FF166534"/></font><fill><patternFill><bgColor rgb="FFDCFCE7"/></patternFill></fill></dxf>
<dxf><font><b/><color rgb="FF854D0E"/></font><fill><patternFill><bgColor rgb="FFFEF3C7"/></patternFill></fill></dxf>
<dxf><font><b/><color rgb="FF991B1B"/></font><fill><patternFill><bgColor rgb="FFFEE2E2"/></patternFill></fill></dxf>
</dxfs>
</styleSheet>"""

def verdict_cf(rng):
    first = rng.split(":")[0].replace("$", "")
    return (f'<conditionalFormatting sqref="{rng}">'
            f'<cfRule type="cellIs" dxfId="0" priority="1" operator="equal"><formula>"정상 일치"</formula></cfRule>'
            f'<cfRule type="cellIs" dxfId="1" priority="2" operator="equal"><formula>"검토 필요"</formula></cfRule>'
            f'<cfRule type="cellIs" dxfId="2" priority="3" operator="equal"><formula>"미일치"</formula></cfRule>'
            f'</conditionalFormatting>')

def write_book(path, data):
    sheets = [
        ("사용법", sheet_xml(guide_rows(), widths=[120])),
        ("결과", sheet_xml(result_rows(), widths=[10, 22, 11, 30, 11, 11, 18, 11, 16, 12, 10, 16, 12, 12, 9, 11, 12, 11, 12, 9, 11], freeze=(1, 1),
                           cf=verdict_cf(f"C2:C{RES_ROWS + 1}") + verdict_cf(f"F2:F{RES_ROWS + 1}") + verdict_cf(f"H2:H{RES_ROWS + 1}"),
                           dv=(f'<dataValidations count="2">'
                               f'<dataValidation type="list" allowBlank="1" sqref="J2:J{RES_ROWS + 1}"><formula1>"미확인,검토 중,확인 완료"</formula1></dataValidation>'
                               f'<dataValidation type="list" allowBlank="1" sqref="K2:K{RES_ROWS + 1}"><formula1>"미승인,보류,승인"</formula1></dataValidation>'
                               f'</dataValidations>'))),
        ("요약", sheet_xml(summary_rows(), widths=[22, 30])),
        ("전표원본", sheet_xml(data_sheet(H_V, data["voucher"], kinds("tdttt n tttt")), widths=[9, 12, 10, 24, 9, 14, 11, 11, 9, 11, 10], freeze=(0, 1))),
        ("분개원본", sheet_xml(data_sheet(H_G, data["gl"], kinds("ttt n t")), widths=[9, 8, 14, 12, 10], freeze=(0, 1))),
        ("증빙원본", sheet_xml(data_sheet(H_E, data["evidence"], kinds("tt n t")), widths=[10, 9, 13, 10], freeze=(0, 1))),
        ("은행원본", sheet_xml(data_sheet(H_B, data["bank"], kinds("t d t n tt")), widths=[9, 12, 11, 13, 24, 10], freeze=(0, 1))),
        ("은행확인", sheet_xml(bank_check_rows(), widths=[10, 12, 12])),
    ]
    write_package(path, sheets, calc=True)

def write_sample(path, data):
    sheets = [
        ("전표원본", sheet_xml(data_sheet(H_V, data["voucher"], kinds("tdttt n tttt")), widths=[9, 12, 10, 24, 9, 14, 11, 11, 9, 11, 10], freeze=(0, 1))),
        ("분개원본", sheet_xml(data_sheet(H_G, data["gl"], kinds("ttt n t")), widths=[9, 8, 14, 12, 10], freeze=(0, 1))),
        ("증빙원본", sheet_xml(data_sheet(H_E, data["evidence"], kinds("tt n t")), widths=[10, 9, 13, 10], freeze=(0, 1))),
        ("은행원본", sheet_xml(data_sheet(H_B, data["bank"], kinds("t d t n tt")), widths=[9, 12, 11, 13, 24, 10], freeze=(0, 1))),
    ]
    write_package(path, sheets, calc=False)

def write_package(path, sheets, calc):
    n = len(sheets)
    ct = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
          '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
          '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
          + "".join(f'<Override PartName="/xl/worksheets/sheet{i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' for i in range(1, n + 1))
          + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>')
    rels = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
            '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>')
    core = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" '
            'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">'
            '<dc:title>전표·증빙·은행 대사 (가상 데이터)</dc:title><dc:creator>퇴근하자</dc:creator></cp:coreProperties>')
    wb = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
          '<sheets>' + "".join(f'<sheet name="{escape(name)}" sheetId="{i}" r:id="rId{i}"/>' for i, (name, _) in enumerate(sheets, 1)) + '</sheets>'
          + ('<calcPr calcId="191029" fullCalcOnLoad="1" calcMode="auto"/>' if calc else '') + '</workbook>')
    wrels = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
             + "".join(f'<Relationship Id="rId{i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet{i}.xml"/>' for i in range(1, n + 1))
             + f'<Relationship Id="rId{n + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", ct)
        z.writestr("_rels/.rels", rels)
        z.writestr("docProps/core.xml", core)
        z.writestr("xl/workbook.xml", wb)
        z.writestr("xl/_rels/workbook.xml.rels", wrels)
        z.writestr("xl/styles.xml", STYLES)
        for i, (_, xml) in enumerate(sheets, 1):
            z.writestr(f"xl/worksheets/sheet{i}.xml", xml)

def to_ts(data):
    def d(s):
        return (dt.date(1899, 12, 30) + dt.timedelta(days=int(float(s)))).isoformat() if s not in ("", None) else None
    V = [dict(id=r[0], date=d(r[1]), doc=r[2], desc=r[3], kind=r[4], expected=int(r[5]), maker=r[6], approver=r[7], input=r[8], reverses=r[9] or None, row=r[10]) for r in data["voucher"]]
    G = [dict(voucher=r[0], side=r[1], amount=int(r[3]), row=r[4]) for r in data["gl"]]
    E = [dict(doc=r[0], voucher=r[1], amount=int(r[2]), row=r[3]) for r in data["evidence"]]
    B = [dict(id=r[0], date=d(r[1]), voucher=r[2], amount=int(r[3]), desc=r[4], row=r[5]) for r in data["bank"]]
    j = lambda x: json.dumps(x, ensure_ascii=False)
    return ("// 자동 생성(scripts/build_recon_xlsx.py): 새 가상 자료 30건 — recon-sample-new.xlsx 와 같은 내용.\n"
            'import type { SampleBank, SampleEvidence, SampleGL, SampleVoucher } from "./recon-sample";\n'
            f"export const NEW_VOUCHERS: SampleVoucher[] = {j(V)};\n"
            f"export const NEW_GL: SampleGL[] = {j(G)};\n"
            f"export const NEW_EVIDENCE: SampleEvidence[] = {j(E)};\n"
            f"export const NEW_BANK: SampleBank[] = {j(B)};\n")

if __name__ == "__main__" and LIGHT:
    mvp, new = read_mvp(), new_sample()
    for name, data in (("light-base", mvp), ("light-replace", new), ("light-append", {k: mvp[k] + new[k] for k in mvp})):
        write_book(os.path.join(ROOT, f".playwright-mcp/recon-{name}.xlsx"), data)
    print("light ok", RES_ROWS, SRC_ROWS)
elif __name__ == "__main__":
    mvp = read_mvp()
    new = new_sample()
    write_book(os.path.join(ROOT, "public/downloads/recon-automation.xlsx"), mvp)
    write_sample(os.path.join(ROOT, "public/downloads/recon-sample-new.xlsx"), new)
    with open(os.path.join(ROOT, "src/lib/recon-sample-new.ts"), "w", encoding="utf-8") as fh:
        fh.write(to_ts(new))
    # 검증용: 사용자가 ‘새 자료로 바꿔 붙여넣기’ / ‘이어 붙이기’ 한 결과와 같은 파일
    write_book(os.path.join(ROOT, ".playwright-mcp/recon-test-replace.xlsx"), new)
    write_book(os.path.join(ROOT, ".playwright-mcp/recon-test-append.xlsx"), {k: mvp[k] + new[k] for k in mvp})
    print("ok", {k: len(v) for k, v in new.items()})
