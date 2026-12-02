# 整页翻译快捷键与选区 / iframe 交互（v1.15.0）

> 结论：单字母 `t` 只用于**选区翻译**；整页翻译/还原改用独立的 **Alt+T**。
> `Ctrl+T` 被 Chrome 占用为“新建标签页”，网页无法接收，不能作为默认键。

---

## 1. 最终交互

| 场景 | 按键 | 行为 |
|---|---|---|
| 有选中文本 | `t` | 只翻译选区，气泡显示 |
| 有选中文本 + 页面已翻译 | `t` | 仍然只翻译选区，不还原整页 |
| 无选中文本 | `t` | **不触发整页**；若页面已翻译，仅提示“按 Alt+T 还原” |
| 无选中文本 | `Alt+T` | 页面未翻译 → 开始整页；已翻译 → 还原 |
| 页面翻译中 | `Alt+T` | 取消，保留已渲染段落；再按才还原 |
| 输入框 / contenteditable | 任意 | 不触发；输入框走双击空格 / Alt+D |
| iframe 内无选区 | `Alt+T` | 通过后台转发到**主 frame**，切换主页面整页翻译 |
| iframe 内有选区 | `t` | 只翻译 iframe 内选区，气泡渲染在 iframe 内 |

整页快捷键可在设置中改：

> 阅读与划词 → 启用整页翻译 / 还原快捷键 → 录制（默认 **Alt + T**）

同时保留：

- Chrome 命令 `Alt+A`（命令名“翻译整页 / 还原”）→ 也是 toggle
- 右键“翻译/还原整页”
- 顶部进度条“还原”按钮

## 2. 为什么不用 Ctrl+T

- `Ctrl+T` 是 Chrome 的“新建标签页”，在浏览器层就被拦截，content script 收不到。
- `Ctrl+Shift+T` 是“恢复关闭的标签页”，同样不能占用。
- `Alt+T` 不被 Chrome 保留，可由 content script / keybridge 捕获，且是组合键，不会误触。
- 如果用户的系统/站点占用了 Alt+T，可在设置里改成 `Alt+Shift+T` 等。

## 3. 防误触设计

1. **单字母 `t` 永远不会启动整页**，即使没有选区。
2. 整页键必须包含修饰键（默认 Alt+T）。
3. 页面翻译中重复按键有 **150ms 去抖**，避免 keydown + MAIN-world bridge 双触发导致“开了又关”。
4. 有选区时选区优先级最高；整页快捷键不会覆盖选区翻译。
5. 页面还原/开始时关闭残留气泡，避免旧译文卡片挂着。

## 4. 选区与匹配度审计

### 4.1 选区

- 使用浏览器原生 selection，不覆盖站点 `::selection` 颜色。
- 气泡引用选区文本前 2 行；完整文本由 `Selection.toString()` 捕获。
- 选区在页面键盘处理前被清空时，MAIN-world keybridge 会先保存 `text/rect`，再交给隔离脚本，避免站点 `removeAllRanges()` 后拿不到文本。
- 输入框/textarea/contenteditable 明确忽略，避免把用户输入当网页文本。
- 跨 iframe 的选区浏览器本身不支持；选区翻译以所在 frame 为单位。

### 4.2 匹配

- 选区匹配：精确 `Selection.toString().trim()`，不做模糊匹配；模糊会翻错对象。
- 整页匹配：按段落文本精确去重；同一文本多处共享同一译文，block 级挂载。
- 不做“相似度阈值”匹配：网页段落差异大时，模糊匹配会把译文挂到错误段落，风险高于收益。
- 页面级去重只影响相同文本，不影响上下文不同的段落。

### 4.3 iframe

- content script 与 keybridge 均在所有 frame 注入：
  - `all_frames: true`
  - `match_about_blank: true`
  - `match_origin_as_fallback: true`
- 选区翻译在 iframe 自己的 document 内完成，气泡固定在 iframe 视口内。
- 整页快捷键在 iframe 内触发时，不翻译 iframe，而是 `runtime.sendMessage({type:'page-toggle'})` → 后台 → `frameId: 0` 主 frame，保证切的是整个页面。
- 当前整页 collector **不递归 iframe**（`page.includeIframes` 仍为 false）。因此：
  - 邮件正文 iframe 可以划词翻译；
  - 但“整页翻译”只翻主文档，不会自动翻邮件 iframe 正文。
  - 这是有意的，避免跨 frame 重复/错位；后续可做“包含 iframe”选项。
- 跨域 iframe：有 host 权限时各 frame 独立注入；气泡不会浮到父页面外。
- `sandbox` 禁止脚本的 iframe、Chrome PDF viewer：浏览器不允许注入，扩展无法绕过。

## 5. 代码位置

- 快捷键分流：`src/entrypoints/content.ts` → `handleShortcutPayload`
- 整页 toggle：`togglePageTranslation`
- 去抖：`lastPageToggleAt`（150ms）
- iframe 桥：`src/entrypoints/keybridge.content.ts` + 后台 `page-toggle`
- 设置：`selection.pageToggle` / `selection.pageToggleKeys`
- 命令：`translate-page`（Alt+A）→ `page-toggle`

## 6. 验证

- 40/40 冒烟：
  - 无选区单 `t` 不翻整页
  - `Alt+T` 开始整页（7 段）
  - 页面已翻译时单 `t` 不还原
  - 再按 `Alt+T` 还原（0 段）
  - 慢请求中第二次 `Alt+T` 取消（0 段）
  - iframe 内选区 + `t` 弹气泡
  - 设置导航/单词本/复习/官方用量等回归
- 51 单测。
