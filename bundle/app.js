import { layout } from "./layout.js";
import { pptx } from "./pptx.js";

import { generate, valid, explain } from "./deck.js";
const el = id => document.getElementById(id);
let anna, slides = [], index = 0, busy = false;

for (let n = 4; n <= 8; n++) {
  const label = document.createElement("label");
  const radio = document.createElement("input");
  Object.assign(radio, { type:"radio", name:"count", value:String(n), checked:n === 6 });
  const number = document.createElement("span");
  number.textContent = n;
  label.append(radio, number);
  el("counts").append(label);
}

function notice(message, error = false) {
  el("notice").textContent = message;
  el("notice").className = error ? "error" : "";
}

function render() {
  const slide = slides[index];
  el("page").replaceChildren(...layout(slide, index, slides.length).map(o => { const node = document.createElement("div"); Object.assign(node.style, {position:"absolute", left:`${o.x/9.6}%`, top:`${o.y/5.4}%`, width:`${o.w/9.6}%`, height:`${o.h/5.4}%`, overflow:"hidden"}); if (o.kind === "text") { node.textContent = o.value; Object.assign(node.style, {fontFamily:'Arial, "Microsoft YaHei", sans-serif', fontSize:`${o.size/9.6}cqw`, lineHeight:"1.15", color:`#${o.color}`, fontWeight:o.bold ? "700" : "400", overflowWrap:"anywhere"}); } else { node.setAttribute("aria-hidden", "true"); node.style.backgroundColor = `#${o.color}`; if (o.kind === "ellipse") node.style.borderRadius = "50%"; } return node; }));
    el("outline").value = slides.map((s,i) =>
    [i+1 + ". " + s.title, ...s.bullets.map(p => "• " + p)].join("\n")).join("\n\n");
  const bad = slides.findIndex(s => !valid(s));
  el("export").disabled = busy || bad !== -1;
  el("hint").className = bad < 0 ? "" : "error";
  el("hint").textContent = (bad < 0 ? "" : "请检查第 " + (bad+1) + " 页。") +
    "标题 1–24 字，2–3 条要点，每条 1–42 字，仅限单行纯文本。";
}

function show(i) {
  index = i;
  el("empty").hidden = true;
  el("page").hidden = el("editor").hidden = false;
  el("title").value = slides[i].title;
  el("bullets").value = slides[i].bullets.join("\n");
  el("position").textContent = (i+1) + " / " + slides.length;
  el("prev").disabled = !i;
  el("next").disabled = i === slides.length-1;
  el("page").scrollTop = 0;
  render();
}

el("prev").onclick = () => show(index-1);
el("next").onclick = () => show(index+1);
el("title").oninput = el("bullets").oninput = () => {
  slides[index] = {title:el("title").value, bullets:el("bullets").value.split("\n")};
  render();
};

el("export").onclick = () => {
  if (!slides.length || !slides.every(valid)) return;
  try {
    const url = URL.createObjectURL(pptx(slides));
    const a = document.createElement("a");
    a.href = url;
    a.download = "BriefDeck.pptx";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    notice("已请求下载。若宿主拦截下载，请展开编辑区下方的全文并复制。");
  } catch {
    notice("无法导出，请复制编辑区下方的全文。", true);
  }
};

el("briefForm").onsubmit = async event => {
  event.preventDefault();
  if (!anna || busy) return;
  const args = {count:Number(el("briefForm").elements.count.value)};
  for (const name of ["brief","audience","goal"]) {
    args[name] = el(name).value.trim();
    if (!args[name]) {
      el(name).focus();
      return notice("请完整填写简报、受众和目标。", true);
    }
  }
  busy = true;
  for (const control of el("briefForm").elements) control.disabled = true;
  el("export").disabled = true;
  el("title").disabled = el("bullets").disabled = true;
  el("generate").textContent = "正在生成…";
  notice("Anna 正在撰写 " + args.count + " 页内容，请保持窗口打开。");
  try {
    slides = await generate(anna, args);
    show(0);
    notice("已生成 " + slides.length + " 页。请逐页核对内容并及时导出。");
    if (window.innerWidth <= 720) el("slide").scrollIntoView({block:"center"});
  } catch (e) {
    notice(explain(e) + (slides.length ? " 已保留原稿。" : ""), true);
  } finally {
    busy = false;
    el("export").disabled = !slides.length || !slides.every(valid);
    for (const control of el("briefForm").elements) control.disabled = false;
    el("title").disabled = el("bullets").disabled = false;
    el("generate").textContent = slides.length ? "重新生成并替换当前文稿" : "✦　生成演示文稿";
  }
};

async function connect() {
  try {
    let host = window.anna;
    if (typeof host?.llm?.complete !== "function") {
      const { AnnaAppRuntime } = await import("/static/anna-apps/_sdk/latest/index.js");
      host = await AnnaAppRuntime.connect();
    }
    if (typeof host?.llm?.complete !== "function") throw Error("LLM_UNAVAILABLE");
    anna = host;
    el("connection").textContent = "● Anna 已连接";
    el("generate").disabled = false;
  } catch {
    el("connection").textContent = "未连接 Anna";
    notice("请在 Anna 中打开应用，连接后才能生成。", true);
  }
}
connect();
