# BriefDeck · briefdeck-ai

Chinese-first Anna App for turning a work brief into 4–8 editable slides. The schema 4 manifest loads a static bundle with an empty required Executa list, no external origins and no local device tools. Listing metadata lives in `app.json`. Confirm the slug **briefdeck-ai** in the staging console before distribution.

## Use

1. Enter a topic or brief (up to 3,000 characters), audience (100) and goal (200). Choose 4–8 pages. Avoid confidential material. Only submit content you can send to the user's Anna model.
2. Select **生成演示文稿**. Each valid submission makes one paid completion using the installed user's model and CU balance. No API key, model override, automatic retries or continuation. A new successful generation replaces all current edits. A failure keeps the previous deck.
3. Navigate with the arrows. Edit each title (1–24 characters) and 2–3 points (one per line, 1–42 characters each). Invalid edits block export and the hint identifies the first affected slide. Verify facts and recommendations before sharing.
4. Select **导出 PPTX**. The browser requests a local download of `BriefDeck.pptx`. The 16:9 file uses editable text boxes. If the iframe blocks downloads, expand **无法下载？展开并复制全文** and copy the outline manually. The app has no storage or autosave. Closing or refreshing loses the draft.

## Implementation

- `bundle/index.html`, `style.css` and `app.js` implement the form, responsive preview and in-memory editor. The UI uses injected `window.anna` when available, otherwise connects through the scaffold's `AnnaAppRuntime.connect()` from `/static/anna-apps/_sdk/latest/index.js`. Both paths use the same app-side LLM API. Without a compatible host, generation stays disabled.
- `bundle/deck.js` sends one text message containing JSON fields brief, audience, goal and count, plus a fixed system prompt. The call to `anna.llm.complete` requests 4,096 output tokens and a 90-second timeout. The host may apply a lower cap. A local deadline ignores late results but cannot guarantee cancellation or prevent charges. Retrying manually can consume additional CU.
- Only an assistant text response with `stopReason: "endTurn"` and at most 20,000 UTF-16 units is parsed. It must contain exactly `{"slides":[{"title":"…","bullets":["…","…"]}, …]}` with the requested count. Markdown fences, partial JSON, extra fields, control characters, invalid Unicode and invalid lengths are rejected. Truncation, filtering, quota, access and timeout failures get separate messages. The prompt cannot guarantee truth or prevent misleading content. Text is rendered through DOM text/value properties.
- `bundle/pptx.js` XML-escapes text and builds an uncompressed OOXML ZIP in memory with fixed internal relationships. No external links, macros, uploads, images or generated code. Preview wrapping and exported fonts may differ. Check long lines and font substitution in the target viewer. No slide reordering, speaker notes or theme selection.

## Offline checks

From this project root with Node 22.23.5 and Python 3.12 (standard libraries only):

```sh
node --test tests/*.test.mjs
anna-app validate --strict
```

The tests inject a fake host and minimal DOM, inspect the request and call count, exercise invalid inputs and model responses, quota and timeout handling, navigation, editing and failure recovery. Python reads the in-memory PPTX on stdin and checks CRCs, XML, part declarations, internal targets, slide order and editable text. These checks do not exercise an actual browser, Office renderer, or Anna account.

### Optional manual mock preview

The installed CLI exposes the fixture option directly. Use only mock mode for this check, with the CLI's local harness prerequisites already available.

```sh
anna-app dev --mock-llm fixtures/replies.jsonl
```

Open the local URL printed by the CLI. Verify the harness is using mock responses before submitting. Enter **TEST-DECK**, audience **管理层**, goal **确认计划**, and choose **4** pages. Expect four clearly labeled offline test slides. Edit page 2, then replace the brief with **TEST-CUT** and submit. Expect a truncation warning and the edited page to survive. Select 6 pages with **TEST-DECK** to check the count error. Check the narrow layout at 320 px and the wide layout at 1080 px. Stop with Ctrl+C. Fixtures live outside the shipped bundle.

## Real staging verification for the owner

1. After making the bundle available in staging, open the installed, enabled BriefDeck app with an account that has an active model and sufficient CU. Confirm the header shows **Anna 已连接**. This live test spends CU.
2. Enter **客户支持试点，首响从四小时缩短至一小时，下一季度考虑扩围**, **部门负责人**, **决定是否扩围** and choose **6**. Click once. Confirm loading disables the button and the host shows one completion. Verify six Chinese slides with 2–3 points each and check every claim against the supplied brief.
3. Change page 2 to **试点结果与建议**. Navigate away and back. Export and open the file in PowerPoint or Keynote. Check for repair prompts, correct order, legibility, editable title and bullet text, and the saved change. Check the copy fallback in a restricted iframe.
4. Use offline tests for quota, truncation and malformed output. There is no need to exhaust a live balance. Before release, check the listing and screenshots against observed behavior and verify the exact cut version selected for review. Local validation cannot establish staging approval or publication.

Official Anna staging references include the [App-Side LLM & Agent API](https://staging.anna.partners/developers/apps/llm-and-agent), [completion reference](https://staging.anna.partners/developers/reference/host-api-llm), [UI SDK](https://staging.anna.partners/developers/apps/app-ui-sdk), [manifest](https://staging.anna.partners/developers/apps/app-manifest), [local mocks](https://staging.anna.partners/developers/apps/local-dev-llm) and [publishing guide](https://staging.anna.partners/developers/apps/app-publish).
