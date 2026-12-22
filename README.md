# BriefDeck · briefdeck-ai

BriefDeck 是一款中文优先的 Anna App，可将工作简述转换为 4–8 页可编辑幻灯片。schema 4 清单加载静态 bundle，所需 Executa 列表为空，没有外部来源或本地设备工具。应用列表元数据位于 `app.json`。分发前请在 staging 控制台确认 slug **briefdeck-ai**。

## 使用方法

**1.** 输入主题或简述（最多 3,000 字符）、受众（最多 100 字符）和目标（最多 200 字符），选择 4–8 页。避免提交机密材料；只提交可以发送给用户的 Anna 模型的内容。

**2.** 选择 **生成演示文稿**。每次有效提交使用已安装用户的模型和 CU 余额进行一次付费补全。不使用 API key、模型覆盖、自动重试或续写。新生成成功后会替换当前所有编辑；失败时保留上一份演示文稿。

**3.** 使用箭头导航。可编辑每页标题（1–24 字符）和 2–3 个要点（每行一个，每个 1–42 字符）。无效编辑会阻止导出，提示会指出第一个受影响的幻灯片。分享前请核实事实和建议。

**4.** 选择 **导出 PPTX**。浏览器会请求在本地下载 `BriefDeck.pptx`。该 16:9 文件使用可编辑文本框。如果 iframe 阻止下载，可展开 **无法下载？展开并复制全文**，手动复制大纲。应用没有存储或自动保存功能，关闭或刷新页面会丢失草稿。

## 实现方式

`bundle/index.html`、`style.css` 和 `app.js` 实现表单、响应式预览和内存中的编辑器。UI 优先使用注入的 `window.anna`；否则通过 `/static/anna-apps/_sdk/latest/index.js` 中脚手架的 `AnnaAppRuntime.connect()` 连接。两种路径使用相同的应用侧 LLM API。没有兼容的宿主时，生成保持禁用。

`bundle/deck.js` 发送一条文本消息，其中包含 brief、audience、goal 和 count 的 JSON 字段，以及固定系统提示词。调用 `anna.llm.complete` 请求 4,096 个输出 token 和 90 秒超时，宿主可能施加更低的上限。本地截止时间会忽略迟到的结果，但不能保证取消请求或避免收费。手动重试可能消耗额外 CU。

仅解析 `stopReason: "endTurn"` 且不超过 20,000 个 UTF-16 代码单元的 assistant 文本响应。响应必须严格包含 `{"slides":[{"title":"…","bullets":["…","…"]}, …]}`，且页数与请求一致。Markdown 代码围栏、不完整 JSON、多余字段、控制字符、无效 Unicode 和无效长度均会被拒绝。截断、过滤、配额、访问及超时失败分别显示不同消息。提示词不能保证内容真实或不具误导性。文本通过 DOM 的 text/value 属性渲染。

`bundle/pptx.js` 对文本进行 XML 转义，并在内存中构建具有固定内部关系的未压缩 OOXML ZIP。不含外部链接、宏、上传、图片或生成的代码。预览换行和导出字体可能不同，请在目标查看器中检查长行和字体替换。不支持幻灯片重新排序、演讲者备注或主题选择。

## 离线检查

在项目根目录中使用 Node 22.23.5 和 Python 3.12（仅使用标准库）运行：

```sh
node --test tests/*.test.mjs
anna-app validate --strict
```

测试注入模拟宿主和最小 DOM，检查请求和调用次数，并测试无效输入与模型响应、配额和超时处理、导航、编辑及失败恢复。Python 从标准输入读取内存中的 PPTX，检查 CRC、XML、部件声明、内部目标、幻灯片顺序和可编辑文本。这些检查不会运行真实浏览器、Office 渲染器或 Anna 账户。

## 可选的手动模拟预览

已安装的 CLI 直接提供 fixture 选项。此检查仅使用 mock 模式，并需提前具备 CLI 本地 harness 的前置条件。

```sh
anna-app dev --mock-llm fixtures/replies.jsonl
```

打开 CLI 输出的本地 URL。提交前确认 harness 使用模拟响应。输入 **TEST-DECK**，受众填 **管理层**，目标填 **确认计划**，选择 4 页。应出现四页明确标注的离线测试幻灯片。编辑第 2 页，再将简述替换为 **TEST-CUT** 并提交；应出现截断警告，且编辑过的页面保留。使用 **TEST-DECK** 选择 6 页，检查页数错误。检查 320 px 的窄布局和 1080 px 的宽布局。按 Ctrl+C 停止。Fixture 位于发布的 bundle 之外。

## 面向所有者的真实 staging 验证

**1.** 将 bundle 提供到 staging 后，用有活动模型和足够 CU 的账户打开已安装并启用的 BriefDeck 应用。确认页眉显示 **Anna 已连接**。此真实测试会消耗 CU。

**2.** 输入 **客户支持试点，首响从四小时缩短至一小时，下一季度考虑扩围**、**部门负责人**、**决定是否扩围**，选择 **6** 页。点击一次，确认加载期间按钮被禁用且宿主显示一次补全。验证六页中文幻灯片各有 2–3 个要点，并对照所提供的简述检查每一项表述。

**3.** 将第 2 页改为 **试点结果与建议**。切换到其他页再切回，导出并在 PowerPoint 或 Keynote 中打开文件。检查是否出现修复提示、顺序是否正确、是否清晰易读、标题和要点文本是否可编辑，以及修改是否保存。在受限制的 iframe 中检查复制兜底方案。

**4.** 使用离线测试检查配额、截断和格式错误的输出，无需耗尽真实余额。发布前，对照观察到的行为检查应用列表和截图，并核实选送审核的准确 cut 版本。本地验证不能证明 staging 审核通过或已发布。

官方 Anna staging 参考资料包括： [App-Side LLM & Agent API](https://staging.anna.partners/developers/apps/llm-and-agent), [completion reference](https://staging.anna.partners/developers/reference/host-api-llm), [UI SDK](https://staging.anna.partners/developers/apps/app-ui-sdk), [manifest](https://staging.anna.partners/developers/apps/app-manifest), [local mocks](https://staging.anna.partners/developers/apps/local-dev-llm) 和 [publishing guide](https://staging.anna.partners/developers/apps/app-publish).
