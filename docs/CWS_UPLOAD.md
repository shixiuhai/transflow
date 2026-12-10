# Chrome Web Store 上传

## 为什么单独打 CWS 包

现有 CWS 条目 `fjbdpcmhkfilgbnlpnfbcpbplpbekooj` 已有自己的公钥；GitHub 构建的 `manifest.key` 是另一个 ID（`hpdl...`）的公钥，直接上传会报：

```
清单中“key”字段的值与当前内容不符。
```

`scripts/pack-cws.sh` 只移除 manifest 的 `key`，让 CWS 使用条目自己的公钥，其他文件不变。

```bash
pnpm exec wxt zip
pnpm pack:cws
# -> .output/transflow-<version>-cws.zip
```

## 上传步骤

1. 打开 CWS 开发者信息中心 → 译流 TransFlow → 文件包。
2. 上传 `.output/transflow-<version>-cws.zip`。
3. 商品详情：类别选「工具」/「生产工具」，语言中文（简体）。
4. 截图使用 `docs/store-browser/*.jpg`（1280×800，真实 Chrome 窗口：popup 浮于页面、设置、复习、单词本、气泡/整页翻译）。
5. 隐私权：说明翻译文本会发送到用户选择的翻译渠道；同步服务为作者自建 `transflow.yizhiweb.top`，仅存词库 JSON；无遥测。
6. 分发：公开、免费。
7. 提交审核。

## 注意

CWS 条目使用条目自己的公钥，安装后的扩展 ID 是 `fjbd...`，与 GitHub 构建的 `hpdl...` 不是同一个 ID。切换 ID 会失去原扩展本地存储；词库可通过 UUID 恢复。


## Release 位置

CWS 专用包不再挂在主 Release，避免普通用户误下。单独预发布：

https://github.com/shixiuhai/transflow/releases/tag/v1.21.0-cws

主 Release 只保留普通安装包 `transflow-<version>-chrome.zip` 与 `.crx`。

## 当前状态（2026-12-10）

- 已发布版本：`1.24.1`（公开发布）
- 待审核版本：`1.25.3`（已提交审核，开启通过后自动发布）
- 条目 ID：`gcipikmjjaoenammbcmhcekhnikcdlmd`
- 商品说明为中英双语。
- 新截图位于 `docs/screenshots-browser/`，商店尺寸图位于 `docs/store-browser/`。
