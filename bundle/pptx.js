import { layout } from "./layout.js";
// Minimal OPC package, stored ZIP entries. All part names are fixed ASCII.
const encoder = new TextEncoder();
function crc32(bytes) {
  let crc = -1;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i=0; i<8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return ~crc;
}

function zip(parts) {
  const files = [], directory = [];
  let offset = 0, size = 0;
  const u16 = n => [n & 255, n >>> 8 & 255];
  const u32 = n => [...u16(n), ...u16(n >>> 16)];
  for (const [path, xml] of Object.entries(parts)) {
    const name = encoder.encode(path);
    const data = encoder.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + xml);
    const common = [20,0, 0,0, 0,0, 0,0, 33,0, ...u32(crc32(data)),
      ...u32(data.length), ...u32(data.length), ...u16(name.length), 0,0];
    const header = new Uint8Array([80,75,3,4,...common,...name]);
    const entry = new Uint8Array([80,75,1,2,20,0,...common,...Array(10).fill(0),...u32(offset),...name]);
    files.push(header, data);
    directory.push(entry);
    size += entry.length;
    offset += header.length + data.length;
  }
  const count = u16(directory.length);
  const end = new Uint8Array([80,75,5,6,0,0,0,0,...count,...count,...u32(size),...u32(offset),0,0]);
  return new Blob([...files,...directory,end], {
    type:"application/vnd.openxmlformats-officedocument.presentationml.presentation"
  });
}

const base = "http://schemas.openxmlformats.org/";
const rel = base + "officeDocument/2006/relationships";
const ns = `xmlns:a="${base}drawingml/2006/main" xmlns:p="${base}presentationml/2006/main" xmlns:r="${rel}"`;
const rels = pairs => `<Relationships xmlns="${base}package/2006/relationships">${pairs.map(
  ([type,path],i) => `<Relationship Id="rId${i+1}" Type="${rel}/${type}" Target="${path}"/>`
).join("")}</Relationships>`;
const escape = s => s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
  .replaceAll('"',"&quot;").replaceAll("'","&apos;");
const fill = color => `<a:solidFill><a:srgbClr val="${color}"/></a:solidFill>`;
const tree = shapes => `<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name="Group"/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>${shapes}</p:spTree></p:cSld>`;

// Coordinates in points on a 960 × 540 canvas.
function box(id, text, x, y, w, h, size, color, bold=false) {
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Text ${id}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
    <p:spPr><a:xfrm><a:off x="${x*12700}" y="${y*12700}"/><a:ext cx="${w*12700}" cy="${h*12700}"/></a:xfrm>
    <a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>
    <p:txBody><a:bodyPr lIns="0" rIns="0" tIns="0" bIns="0" wrap="square"><a:normAutofit/></a:bodyPr>
    <a:lstStyle/><a:p><a:pPr><a:buNone/></a:pPr><a:r><a:rPr lang="zh-CN" sz="${size*100}" b="${+bold}">
    ${fill(color)}<a:latin typeface="Arial"/><a:ea typeface="Microsoft YaHei"/></a:rPr>
    <a:t>${escape(text)}</a:t></a:r></a:p></p:txBody></p:sp>`;
}

function shape(id, o) { return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Shape ${id}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${o.x*12700}" y="${o.y*12700}"/><a:ext cx="${o.w*12700}" cy="${o.h*12700}"/></a:xfrm><a:prstGeom prst="${o.kind}"><a:avLst/></a:prstGeom>${fill(o.color)}<a:ln><a:noFill/></a:ln></p:spPr></p:sp>`; }
function slideXml(s, i, total) { const shapes = layout(s, i, total).map((o, j) => o.kind === "text" ? box(j+2, o.value, o.x, o.y, o.w, o.h, o.size, o.color, o.bold) : shape(j+2, o)); return `<p:sld ${ns}>${tree(shapes.join(""))}<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`; }

function theme() {
  const palette = {dk1:"202844",lt1:"FFFFFF",dk2:"283260",lt2:"EEEFFF",accent1:"3946BE",
    accent2:"FF7748",accent3:"636CC0",accent4:"B2BCFC",accent5:"626980",accent6:"3341B4",
    hlink:"3946BE",folHlink:"636CC0"};
  const colors = Object.entries(palette).map(([k,c]) =>
    `<a:${k}><a:srgbClr val="${c}"/></a:${k}>`).join("");
  const font = '<a:latin typeface="Arial"/><a:ea typeface="Microsoft YaHei"/><a:cs typeface="Arial"/>';
  const paint = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
  return `<a:theme ${ns} name="BriefDeck"><a:themeElements>
    <a:clrScheme name="BriefDeck">${colors}</a:clrScheme>
    <a:fontScheme name="BriefDeck"><a:majorFont>${font}</a:majorFont><a:minorFont>${font}</a:minorFont></a:fontScheme>
    <a:fmtScheme name="BriefDeck"><a:fillStyleLst>${paint.repeat(3)}</a:fillStyleLst>
    <a:lnStyleLst>${('<a:ln w="12700">'+paint+'</a:ln>').repeat(3)}</a:lnStyleLst>
    <a:effectStyleLst>${'<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3)}</a:effectStyleLst>
    <a:bgFillStyleLst>${paint.repeat(3)}</a:bgFillStyleLst></a:fmtScheme>
    </a:themeElements></a:theme>`;
}

export function pptx(slides) {
  const parts = {};
  const types = [];
  function add(path, type, xml) {
    parts[path] = xml;
    types.push(`<Override PartName="/${path}" ContentType="application/vnd.openxmlformats-officedocument.${type}+xml"/>`);
  }
  parts["_rels/.rels"] = rels([["officeDocument","ppt/presentation.xml"]]);
  const master = "slideMasters/slideMaster1.xml", layout = "slideLayouts/slideLayout1.xml";
  parts["ppt/_rels/presentation.xml.rels"] = rels([["slideMaster",master],
    ...slides.map((_,i) => ["slide",`slides/slide${i+1}.xml`])]);
  add("ppt/presentation.xml","presentationml.presentation.main",
    `<p:presentation ${ns}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
    <p:sldIdLst>${slides.map((_,i)=>`<p:sldId id="${256+i}" r:id="rId${2+i}"/>`).join("")}</p:sldIdLst>
    <p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`);
  add("ppt/"+master,"presentationml.slideMaster",
    `<p:sldMaster ${ns}>${tree("")}<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2"
    accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5"
    accent6="accent6" hlink="hlink" folHlink="folHlink"/>
    <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`);
  parts["ppt/slideMasters/_rels/slideMaster1.xml.rels"] = rels([
    ["slideLayout","../"+layout],["theme","../theme/theme1.xml"]]);
  add("ppt/theme/theme1.xml","theme",theme());
  add("ppt/"+layout,"presentationml.slideLayout",
    `<p:sldLayout ${ns} type="blank" preserve="1">${tree("")}</p:sldLayout>`);
  parts["ppt/slideLayouts/_rels/slideLayout1.xml.rels"] = rels([["slideMaster","../"+master]]);
  slides.forEach((s,i) => {
    add(`ppt/slides/slide${i+1}.xml`,"presentationml.slide",slideXml(s,i,slides.length));
    parts[`ppt/slides/_rels/slide${i+1}.xml.rels`] = rels([["slideLayout","../"+layout]]);
  });
  parts["[Content_Types].xml"] = `<Types xmlns="${base}package/2006/content-types">
    <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
    <Default Extension="xml" ContentType="application/xml"/>${types.join("")}</Types>`;
  return zip(parts);
}
