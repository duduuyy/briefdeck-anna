import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { generate, explain } from "../bundle/deck.js";
import { pptx } from "../bundle/pptx.js";

const args = {brief:"季度\n简报", audience:"管理层", goal:"确定计划", count:4};
const title = '<img src=x> & "计划"';
const deck = (count=4) => ({slides:Array.from({length:count}, (_,i) =>
  ({title, bullets:["范围 "+i,"下一步 🚀"]}))});
const reply = data => ({role:"assistant",stopReason:"endTurn",
  content:{type:"text",text:JSON.stringify(data)}});
const host = complete => ({llm:{complete}});

test("one bounded stateless completion per deck, 4 through 8", async () => {
  for (let count=4; count<=8; count++) {
    let calls = 0;
    const input = {...args,count};
    const result = await generate(host(async (request,options) => {
      calls++;
      assert.equal(request.maxTokens,4096);
      assert.equal(options.timeoutMs,90000);
      assert.equal(request.modelPreferences,undefined);
      assert.deepEqual(request.messages,[{role:"user",content:{type:"text",text:JSON.stringify(input)}}]);
      return reply(deck(count));
    }),input);
    assert.equal(calls,1);
    assert.deepEqual(result,deck(count).slides);
  }
});

test("bad input never spends CU",async () => {
  let calls = 0;
  for (const invalid of [{count:3},{count:9},{count:4.5},{brief:" "},{goal:"a".repeat(201)},{audience:null}])
    await assert.rejects(generate(host(()=>calls++),{...args,...invalid}),/INVALID_INPUT/);
  assert.equal(calls,0);
});

test("reject malformed, oversized, partial and unsafe responses without retries",async () => {
  const ok = reply(deck());
  const bad = [null, {}, {...ok,role:"user"}, {...ok,stopReason:"toolUse"},
    {...ok,content:{type:"image",text:ok.content.text}},reply(deck(5)),reply(null),
    reply({...deck(),extra:true}), ...["", "{", "[]","x".repeat(20001),"\x60\x60\x60json\n"+ok.content.text+"\n\x60\x60\x60"]
      .map(text=>({...ok,content:{type:"text",text}}))];
  for (const patch of [{extra:1},{title:" "},{title:"x".repeat(25)},{title:"\ud800"},{title:"a\u0001"},
    {title:"x\u202e"},{bullets:[1,2]},{bullets:["x"]},{bullets:["x","y","z","w"]},
    {bullets:["x","y".repeat(43)]},{bullets:["x","\n"]}]) {
    const data = deck();
    Object.assign(data.slides[3],patch);
    bad.push(reply(data));
  }
  let calls=0;
  for (const value of bad)
    await assert.rejects(generate(host(()=>{ calls++; return value; }),args),/INVALID_OUTPUT/);
  assert.equal(calls,bad.length);
});

test("even valid JSON cannot override maxTokens or contentFilter",async () => {
  for (const [stopReason,pattern] of [["maxTokens",/TRUNCATED/],["contentFilter",/FILTERED/]])
    await assert.rejects(generate(host(()=>({...reply(deck()),stopReason})),args),pattern);
});

test("host rejection and deadline never retry or echo raw errors",async t => {
  let calls=0;
  for (const [code,pattern] of [["APP_QUOTA_EXCEEDED",/额度不足/],["APP_NOT_GRANTED",/安装/],
    ["APP_PROVIDER_ERROR",/失败/],["timeout",/超时/]]) {
    await assert.rejects(generate(host(async()=>{calls++;throw {code,message:"private"};}),args),
      e => pattern.test(explain(e)) && !explain(e).includes("private"));
  }
  t.mock.method(globalThis,"setTimeout",fn => { queueMicrotask(fn); return 0; });
  await assert.rejects(generate(host(()=>{calls++;return new Promise(()=>{});}),args),/TIMEOUT/);
  assert.equal(calls,5);
});

test("UI uses injected window.anna, blocks double submit and preserves edits after failure", async () => {
    const node = () => ({style:{},setAttribute(){},append(){},replaceChildren(...children){this.children=children;}});
  const html = readFileSync(new URL("../bundle/index.html", import.meta.url),"utf8");
  const ui = Object.fromEntries([...html.matchAll(/id="(\w+)"/g)].map(m=>[m[1],node()]));
  globalThis.document = {createElement:node,getElementById:id=>ui[id]};
  let calls=0, outcome=()=>reply(deck());
  globalThis.window = {innerWidth:900,anna:host(async()=>{calls++;return outcome();})};
  for (const id of ["audience","goal","brief"]) ui[id].value=args[id];
  ui.briefForm.elements = Object.assign([ui.generate],{count:{value:"4"}});
  await import("../bundle/app.js");
  const submit = () => ui.briefForm.onsubmit({preventDefault(){}});
  const first = submit();
  assert.equal(ui.generate.disabled,true);
  await Promise.all([first,submit()]);
  assert.equal(calls,1);
    assert.ok(ui.page.children.some(n => n.textContent === title));
  ui.next.onclick();
  ui.title.value="改过的标题";
  ui.title.oninput();
  ui.bullets.value="单条";
  ui.bullets.oninput();
  ui.prev.onclick();
  assert.equal(ui.export.disabled,true);
  ui.next.onclick();
  ui.bullets.value="新的要点\n另一条";
  ui.bullets.oninput();
  for (const fail of [()=>reply(deck(5)),()=>{throw {code:"APP_QUOTA_EXCEEDED"};}]) {
    outcome=fail;
    await submit();
    assert.match(ui.notice.textContent,/已保留原稿/);
    assert.ok(ui.page.children.some(n => n.textContent === "改过的标题"));
    assert.ok(ui.page.children.some(n => n.textContent === "新的要点"));
    assert.equal(ui.export.disabled,false);
    assert.equal(ui.generate.disabled,false);
  }
  assert.match(ui.notice.textContent,/额度不足/);
  assert.equal(calls,3);
});

test("PPTX has valid CRCs, relationships, editable escaped text and page order",async()=>{
  const blob=pptx(deck(8).slides);
  const check=spawnSync("python3",["-B","tests/check_pptx.py"],{input:Buffer.from(await blob.arrayBuffer())});
  assert.equal(check.status,0,check.stderr.toString());
});
