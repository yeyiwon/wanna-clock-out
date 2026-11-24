// 아주 작은 xlsx 읽기 — 브라우저(또는 Node 18+) 안에서만 동작. 외부 라이브러리·네트워크 없음.
// xlsx = zip(+deflate) 안의 XML. 시트 이름별로 셀 값을 2차원 배열로 돌려준다 (수식은 저장된 값만 읽음).

export type CellValue = string | number | null;
export type Sheets = Record<string, CellValue[][]>;

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const ds = new DecompressionStream("deflate-raw");
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** zip 중앙 디렉터리를 읽어 파일 이름 → 내용 */
async function unzip(buf: ArrayBuffer): Promise<Map<string, Uint8Array>> {
  const u8 = new Uint8Array(buf);
  const dv = new DataView(buf);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("xlsx(zip) 형식이 아니에요");
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const files = new Map<string, Uint8Array>();
  const dec = new TextDecoder();
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error("zip 목록을 읽지 못했어요");
    const method = dv.getUint16(p + 10, true);
    const csize = dv.getUint32(p + 20, true);
    const nlen = dv.getUint16(p + 28, true);
    const xlen = dv.getUint16(p + 30, true);
    const clen = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
    const lnlen = dv.getUint16(local + 26, true);
    const lxlen = dv.getUint16(local + 28, true);
    const start = local + 30 + lnlen + lxlen;
    const raw = u8.subarray(start, start + csize);
    if (name.endsWith(".xml") || name.endsWith(".rels")) {
      files.set(name, method === 8 ? await inflateRaw(raw) : method === 0 ? raw : new Uint8Array());
    }
    p += 46 + nlen + xlen + clen;
  }
  return files;
}

// 정규식 기반 XML 읽기 (서버·브라우저 공통, DOMParser 없이)
const decodeXml = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d))).replace(/&amp;/g, "&");
const textOf = (xml: string) => [...xml.matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)].map((m) => decodeXml(m[1])).join("");
const colIndex = (ref: string) => {
  const letters = ref.replace(/\d+/g, "");
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
};

export async function readXlsx(buf: ArrayBuffer): Promise<Sheets> {
  const files = await unzip(buf);
  const dec = new TextDecoder();
  const get = (n: string) => {
    const f = files.get(n);
    return f ? dec.decode(f) : "";
  };
  const wb = get("xl/workbook.xml");
  if (!wb) throw new Error("Excel 통합 문서(workbook)를 찾지 못했어요");
  const rels = get("xl/_rels/workbook.xml.rels");
  const relMap = new Map([...rels.matchAll(/<(?:\w+:)?Relationship\b[^>]*>/g)].map((m) => [m[0].match(/Id="([^"]+)"/)?.[1] ?? "", m[0].match(/Target="([^"]+)"/)?.[1] ?? ""]));
  const shared = [...get("xl/sharedStrings.xml").matchAll(/<(?:\w+:)?si>([\s\S]*?)<\/(?:\w+:)?si>/g)].map((m) => textOf(m[1]));
  const out: Sheets = {};
  for (const m of wb.matchAll(/<(?:\w+:)?sheet\b[^>]*>/g)) {
    const name = decodeXml(m[0].match(/name="([^"]+)"/)?.[1] ?? "");
    const rid = m[0].match(/r:id="([^"]+)"/)?.[1] ?? "";
    let target = relMap.get(rid) ?? "";
    target = target.startsWith("/") ? target.slice(1) : `xl/${target}`;
    const xml = get(target);
    const rows: CellValue[][] = [];
    for (const r of xml.matchAll(/<(?:\w+:)?row\b[^>]*?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?row>)/g)) {
      const rn = Number(r[0].match(/\br="(\d+)"/)?.[1] ?? rows.length + 1) - 1;
      const row: CellValue[] = [];
      for (const c of (r[1] ?? "").matchAll(/<(?:\w+:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)) {
        const attrs = c[1];
        const ref = attrs.match(/r="([A-Z]+\d+)"/)?.[1];
        if (!ref) continue;
        const t = attrs.match(/t="([^"]+)"/)?.[1];
        const inner = c[2] ?? "";
        const v = inner.match(/<(?:\w+:)?v>([\s\S]*?)<\/(?:\w+:)?v>/)?.[1];
        let val: CellValue = null;
        if (t === "s" && v !== undefined) val = shared[Number(v)] ?? "";
        else if (t === "inlineStr") val = textOf(inner);
        else if (t === "str" || t === "e") val = v !== undefined ? decodeXml(v) : null;
        else if (t === "b") val = v === "1" ? "TRUE" : "FALSE";
        else if (v !== undefined && v !== "") val = Number(v);
        row[colIndex(ref)] = val;
      }
      rows[rn] = row;
    }
    out[name] = Array.from(rows, (r) => r ?? []);
  }
  return out;
}
