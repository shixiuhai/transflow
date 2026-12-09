/* Lightweight UI localization.
 *
 * The extension keeps Chinese as the source UI language. English is applied
 * to rendered text/attributes so new pages don't need a second JSX tree. User
 * content (translations, wordbook terms, glossary) is explicitly skipped.
 */
export type UiLang = 'auto' | 'zh' | 'en';

const STORAGE_KEY = 'tf:uiLang';
let preferred: UiLang = 'auto';

const EN: Record<string, string> = {
  '译': 'T',
  '译流设置': 'Settings',
  '译流 TransFlow': 'TransFlow',
  '复习单词 · 译流 TransFlow': 'Review · TransFlow',
  '单词本管理 · 译流 TransFlow': 'Wordbook · TransFlow',
  '密钥只保存在本机浏览器，不会上传到任何服务器。': 'Keys stay in this browser. They are never uploaded to our servers.',
  '复习': 'Review',
  '单词本管理': 'Wordbook',
  '同步': 'Sync',
  '翻译渠道': 'Providers',
  '阅读与划词': 'Reading & selection',
  '单词本': 'Wordbook',
  '用量': 'Usage',
  '关于': 'About',
  '默认使用火山引擎；没有密钥时可先用本地模拟渠道体验。': 'Volcengine is the default. You can try the local demo without a key.',
  '火山引擎': 'Volcengine',
  '每月前 200 万字符免费 · 超出 49 元/百万': '2M chars/month free · then ¥49/M',
  '百度翻译': 'Baidu Translate',
  '高级版每月 100 万字符免费 · 超出 49 元/百万': 'Advanced: 1M chars/month free · then ¥49/M',
  'OpenAI 兼容': 'OpenAI-compatible',
  'DeepSeek / GLM / Qwen 等，按 token 计费': 'DeepSeek / GLM / Qwen, billed per token',
  '本地模拟': 'Local demo',
  '无需密钥，仅用于离线演示': 'No key needed; offline demo',
  '获取密钥：': 'Get a key:',
  '保存': 'Save',
  '测试连接': 'Test connection',
  '阅读偏好': 'Reading',
  '译文样式立即作用于已翻译页面；目标语言用于划词与整页翻译。': 'Translation style applies immediately. Target language applies to selection and full-page translation.',
  '目标语言': 'Target language',
  '简体中文': 'Chinese (Simplified)',
  '繁体中文': 'Chinese (Traditional)',
  '英语': 'English',
  '日语': 'Japanese',
  '韩语': 'Korean',
  '法语': 'French',
  '德语': 'German',
  '西班牙语': 'Spanish',
  '俄语': 'Russian',
  '葡萄牙语': 'Portuguese',
  '意大利语': 'Italian',
  '阿拉伯语': 'Arabic',
  '泰语': 'Thai',
  '越南语': 'Vietnamese',
  '印尼语': 'Indonesian',
  '土耳其语': 'Turkish',
  '印地语': 'Hindi',
  '译文样式': 'Translation style',
  '融入 · 左细线（推荐）': 'Inline · hairline (recommended)',
  '轻卡片 · 彩色底': 'Card · tinted',
  '遮罩 · 悬停显形': 'Mask · reveal on hover',
  '仅译文 · 替换原文': 'Translation only · replace original',
  '保存偏好': 'Save preferences',
  '划词与快捷键': 'Selection & shortcuts',
  '选中文本后按你设置的键，译文会直接出现在选区旁边；也可以保留「译」浮标。': 'Select text and press your shortcut. The translation appears next to it; you can also keep the “T” bubble.',
  '触发方式': 'Trigger',
  '浮标 + 快捷键': 'Bubble + shortcut',
  '仅浮标按钮': 'Bubble only',
  '仅快捷键': 'Shortcut only',
  '快捷键': 'Shortcut',
  '气泡样式': 'Bubble style',
  '暖纸 · 护眼（推荐）': 'Warm paper · easy on eyes (recommended)',
  '跟随页面 · 自动深浅': 'Match page · auto light/dark',
  '毛玻璃 · 轻透': 'Frosted glass · translucent',
  '高对比 · 深色': 'High contrast · dark',
  '启用整页翻译 / 还原快捷键': 'Enable full-page translate / restore shortcut',
  '整页翻译 / 还原': 'Full-page translate / restore',
  '当前规则': 'Current behavior',
  '有选中文本：只翻译选区；无选中文本：按 Alt + T 翻译，再按一次取消/还原。': 'With a selection: translate it. Without one: press Alt+T, then press again to cancel/restore.',
  '有选中文本：只翻译选区；无选中文本：按': 'With a selection: translate it. Without one: press',
  '翻译，再按一次取消/还原。': 'to translate, then press again to cancel/restore.',
  '保存划词设置': 'Save selection settings',
  '术语表': 'Glossary',
  '每行一条「原文=译文」，大小写不敏感，长词优先。翻译前会替换为占位符，译后还原。': 'One “source=target” per line, case-insensitive, longer terms first. Replaced with placeholders before translation and restored after.',
  '保存术语表': 'Save glossary',
  '本月用量': 'This month',
  '字符数只在本机统计，不上传；官方消费通过火山费用中心接口查询，需要账单只读权限。': 'Character counts are local only. Official usage is fetched from Volcengine Billing with read-only permission.',
  '字符': 'characters',
  '本月还没有翻译记录': 'No translations this month.',
  '百度翻译开放平台未提供用量/消费查询 API；百度渠道仅保留本机统计。': 'Baidu does not expose a usage/billing API; only local counts are shown.',
  '火山引擎官方账单': 'Volcengine official billing',
  '查询官方账单': 'Check billing',
  '需要火山 AK 具备': 'The Volcengine AK needs',
  '（费用中心全部只读）。': ' (Billing Center read-only).',
  'OpenAI / DeepSeek 官方数据': 'OpenAI / DeepSeek official data',
  '按 Base URL 识别': 'Detected from Base URL',
  '查询官方数据': 'Check official data',
  '配置 OpenAI 兼容渠道后可查询：OpenAI 官方返回 token 用量/费用；DeepSeek 返回官方余额；GLM/Qwen 等请在服务商控制台查看。': 'Configure an OpenAI-compatible provider to query: OpenAI returns token usage/cost; DeepSeek returns balance; check GLM/Qwen in their consoles.',
  '版本检查': 'Version check',
  'Chrome 不会自动合并不同 ID 的旧版本。若同时看到 1.1.x 和 1.2.x，可在这里移除旧版。': 'Chrome does not merge different extension IDs. If you see both 1.1.x and 1.2.x, remove the old one here.',
  '检查旧版本': 'Check old versions',
  '移除后请保留当前 1.2.x（ID 以 hpdl 开头），旧版 ID 以 dnag 开头。': 'Keep the current 1.2.x (ID starts with hpdl); older IDs start with dnag.',
  '划词气泡或翻译弹窗里的「＋单词本」会保存到这里；UUID 是跨设备恢复的唯一凭证。': '“+ Wordbook” in the bubble or popup saves here. The UUID is the only key for cross-device restore.',
  '同步会经过作者自建的': 'Sync uses the author-hosted',
  '服务，仅用于跨设备恢复；实现较简单，不保证稳定性或永久存储，重要词库请定期导出 JSON。': 'service for cross-device restore only. It is a simple implementation with no uptime or permanent-storage guarantee; export JSON regularly.',
  '复制 UUID': 'Copy UUID',
  '修改': 'Edit',
  '条 ·': 'items ·',
  '待复习': 'due',
  '自动同步': 'Auto sync',
  '每 1 小时': 'Every hour',
  '每 6 小时（推荐）': 'Every 6 hours (recommended)',
  '每 12 小时': 'Every 12 hours',
  '每 24 小时': 'Every 24 hours',
  '仅手动': 'Manual only',
  '开始复习': 'Start review',
  '开始复习 ·': 'Start review ·',
  '管理单词本': 'Manage wordbook',
  '立即同步': 'Sync now',
  '尚未同步': 'Not synced yet',
  '恢复 UUID、导入导出、批量删除、删除云端在「管理单词本」里。': 'Restore UUID, import/export, bulk delete, and cloud delete are under “Manage wordbook”.',
  '当前渠道：': 'Current provider:',
  '译流 TransFlow · 一个快速、开源的双语阅读层': 'TransFlow · a fast, open-source bilingual reading layer',
  '只保存在本机': 'Stored locally',
  '划词触发快捷键': 'Selection shortcut',
  '整页翻译或还原快捷键': 'Full-page shortcut',
  'Transformer=变换器\nRAG=检索增强生成': 'Transformer=Transformer\nRAG=Retrieval-Augmented Generation',
  '译流': 'TransFlow',
  '模拟渠道': 'Demo provider',
  '扩展页面': 'Extension page',
  '自动检测': 'Auto-detect',
  '翻译': 'Translate',
  '译文会显示在这里': 'Translation appears here',
  '当前是模拟渠道，仅用于演示。': 'You are using the demo provider.',
  '配置火山引擎': 'Configure Volcengine',
  '整页': 'Full page',
  '词库': 'Wordbook',
  '设置': 'Settings',
  '页面未注入': 'Page script not loaded',
  '源语言': 'Source language',
  '交换语言': 'Swap languages',
  '输入或选中要翻译的文本…': 'Type or select text to translate…',
  'TransFlow 快捷导航': 'TransFlow shortcuts',
  '← 返回设置': '← Settings',
  '译流 · 复习': 'TransFlow · Review',
  '今日': 'Today',
  '· 待复习': '· due',
  '把今天查过的词，': "Turn today's lookups",
  '变成明天还记得的词。': 'into tomorrow’s words.',
  '今天没有到期单词。可以复习全部，或去阅读页划词添加。': 'No words are due today. Review all, or add words while reading.',
  '今日目标': 'Daily goal',
  '复习全部': 'Review all',
  '回设置': 'Back to settings',
  '← 设置': '← Settings',
  '全部': 'All',
  '新词': 'New',
  '已掌握': 'Mastered',
  '全部标签': 'All tags',
  '最近更新': 'Recently updated',
  '复习时间': 'Review time',
  '字母顺序': 'Alphabetical',
  '＋ 添加': '+ Add',
  '导入': 'Import',
  '导出 JSON': 'Export JSON',
  '导出 CSV': 'Export CSV',
  '同步设置': 'Sync settings',
  '全选': 'Select all',
  '条': 'items',
  '没有符合条件的单词。': 'No matching words.',
  '添加第一个': 'Add the first word',
  '搜索原文、译文、笔记或标签…': 'Search term, translation, note, or tag…',
  '标签筛选': 'Filter by tag',
  '排序': 'Sort',
  '编辑单词': 'Edit word',
  '添加单词': 'Add word',
  '原文': 'Source',
  '译文': 'Translation',
  '原句/上下文': 'Context',
  '笔记': 'Note',
  '语言': 'Language',
  '目标': 'Target',
  '标签（逗号分隔）': 'Tags (comma-separated)',
  '取消': 'Cancel',
  '删除所选': 'Delete selected',
  '加载单词本…': 'Loading wordbook…',
  '拆出这句话的单词': 'Break this sentence into words',
  '删除云端': 'Delete cloud',
  '上次同步：': 'Last sync: ',
  '恢复': 'Restore',
  '已复制 ✓': 'Copied ✓',
  '已复制': 'Copied',
  '删除': 'Delete',
  '编辑': 'Edit',
  '不认识': 'Again',
  '模糊': 'Hard',
  '认识': 'Good',
  '很简单': 'Easy',
  '有 N 个单词到期。先回想，再翻面看释义。': 'N words are due. Recall first, then flip to see the meaning.',
  '开始复习 · N': 'Start review · N',
  '掌握度': 'Mastery',
  '先在心里回想释义，按空格或点击翻面': 'Recall the meaning, then press Space or click to flip.',
  'Space 翻面/认识 · 1–4 评分 · Z 撤销 · Esc 退出': 'Space flip/Good · 1–4 grade · Z undo · Esc exit',
  '显示释义': 'Show meaning',
  '撤销': 'Undo',
  '结束复习': 'End review',
  '复习完成。': 'Review complete.',
  '再复习一轮': 'Review another round',
  '返回设置': 'Back to settings',
  '10 分钟': '10 minutes',
  '记住的会间隔更久再出现，不认识的 10 分钟后回到队列。': 'Known words return later; missed words return in 10 minutes.',
  '界面语言': 'Interface language',
  '自动 · Auto': 'Auto',
  '中文': 'Chinese',
  'English': 'English',
  '怎么用': 'How to use',
  '使用说明': 'Guide',
  '快速配置': 'Quick setup',
  '还没有配置翻译渠道': 'No provider configured yet',
  '推荐火山引擎：每月前 200 万字符免费，国内直连。': 'Recommended: Volcengine, 2M free characters/month, direct access in China.',
  '3 步完成配置': 'Set up in 3 steps',
  '选一个翻译渠道。之后可以随时在设置里切换。': 'Choose a provider. You can switch anytime in Settings.',
  '密钥只保存在本机浏览器。可先点「测试连接」验证。': 'Keys stay in this browser. Use “Test connection” to verify them.',
  '选择默认目标语言。划词、整页、输入框都会使用它。': 'Choose the default target language for selection, page, and input translation.',
  '上一步': 'Back',
  '下一步': 'Next',
  '完成': 'Finish',
  '完成并保存': 'Finish and save',
  '稍后配置': 'Set up later',
  '快速、开源的双语网页阅读层。没有账号、没有遥测；译文只发送到你选择的翻译渠道。': 'A fast, open-source bilingual reading layer. No account and no telemetry; translated text goes only to the provider you choose.',
  '版本': 'Version',
  '许可': 'License',
  '当前渠道': 'Provider',
  '隐私政策': 'Privacy',
  '问题反馈': 'Issues',
  '选中文本按': 'Select text and press ',
  '选中文本按 ': 'Select text and press ',
  '；整页按': '; full page: ',
  '；整页按 ': '; full page: ',
  '；输入框双击空格。': '; input: double-space.',
  '；输入框双击空格': '; input: double-space',
  '填写该渠道的必填密钥后即可测试连接。': "Fill in this provider's required key to test.", 
  // Content-script UI
  '加入单词本': 'Add to wordbook',
  '已在单词本': 'In wordbook',
  '朗读原文': 'Read source',
  '朗读译文': 'Read target',
  '复制': 'Copy',
  '关闭': 'Close',
  '停止': 'Stop',
  '拆词': 'Words',
  '＋单词本': '+ Wordbook',
  '拖动': 'Drag',
  '⠿ 拖动': '⠿ Drag',
  '这句话的单词': 'Words in this sentence',
  '上一页': 'Previous',
  '下一页': 'Next',
  '翻译中…': 'Translating…',
  '翻译失败': 'Translation failed',
  '重试': 'Retry',
  '没有可拆分的单词': 'No words to break down',
  '整页已翻译；按': 'Page translated; press',
  '整页翻译中；按': 'Translating page; press',
  '还原': 'Restore',
  '复制失败': 'Copy failed',
  '展开原文': 'Show source',
  '收起原文': 'Hide source',
  '已还原原文': 'Original restored',
  '没有可还原的内容': 'Nothing to restore',
  '正在翻译中…': 'Translating…',
  '页面已翻译，请先还原': 'Page is already translated; restore it first',
  '页面中没有可翻译的内容': 'No translatable content on this page',
  '已取消整页翻译，按 t 可还原': 'Full-page translation cancelled; press t to restore',
  '请先聚焦一个输入框': 'Focus an input first',
  '输入内容超过 5000 字': 'Input exceeds 5,000 characters',
  '翻译失败：': 'Translation failed: ',
  '已翻译 · ⌘Z 撤销': 'Translated · ⌘Z to undo',
  '已撤销': 'Undone',
  '请先选中要翻译的文本': 'Select text to translate first',
  '朗读失败': 'Read-aloud failed',
  '这个词还没有译文': 'This word has no translation yet',
  '单词本已更新': 'Wordbook updated',
  '已加入单词本': 'Added to wordbook',
  '加入失败': 'Could not add',
  '已翻译': 'Translated',
  '已停止': 'Stopped',
  '停止朗读': 'Stop reading',
  '朗读': 'Read aloud',
  '显示译文': 'Show translation',
  '点击显示译文': 'Click to show translation',
  '整页翻译中…': 'Translating page…',
  '页面已翻译': 'Page translated',
  '已还原': 'Restored',
  '没有可翻译的内容': 'No translatable content',
  '正在翻译': 'Translating',
  '已取消': 'Cancelled',
};

const PATTERNS: { re: RegExp; value: (m: RegExpMatchArray) => string }[] = [
  { re: /^复习(?: · (\d+))?$/, value: (m) => `Review${m[1] ? ` · ${m[1]}` : ''}` },
  { re: /^单词本管理(?: · (\d+))?$/, value: (m) => `Wordbook${m[1] ? ` · ${m[1]}` : ''}` },
  { re: /^第\s*(\d+)\s*步$/, value: (m) => `Step ${m[1]}` },
  { re: /^掌握度 (\d+)\/5$/, value: (m) => `Mastery ${m[1]}/5` },
  { re: /^今日 (\d+)\/(\d+) · 待复习 (\d+)$/, value: (m) => `Today ${m[1]}/${m[2]} · ${m[3]} due` },
  { re: /^开始复习 · (\d+)$/, value: (m) => `Start review · ${m[1]}` },
  { re: /^拆词 · (\d+)$/, value: (m) => `Words · ${m[1]}` },
  { re: /^删除 (.+) 个单词？删除会同步到其它设备。$/, value: (m) => `Delete ${m[1]} words? This also syncs to other devices.` },
  { re: /^已删除 (\d+) 个$/, value: (m) => `Deleted ${m[1]}` },
  { re: /^已切换到该 UUID 并合并 · (\d+) 条$/, value: (m) => `Switched UUID and merged · ${m[1]} items` },
  { re: /^导入 (\d+) 条，更新 (\d+) 条，跳过 (\d+) 条$/, value: (m) => `Imported ${m[1]}, updated ${m[2]}, skipped ${m[3]}` },
  { re: /^有 (\d+) 个单词到期。先回想，再翻面看释义。$/, value: (m) => `${m[1]} words are due. Recall first, then flip to see the meaning.` },
  { re: /^(\d+) 个词：认识 (\d+) · 模糊 (\d+) · 不认识 (\d+)。$/, value: (m) => `${m[1]} words: Good ${m[2]} · Hard ${m[3]} · Again ${m[4]}.` },
  { re: /^(\d+) 天$/, value: (m) => `${m[1]} ${m[1] === '1' ? 'day' : 'days'}` },
  { re: /^第\s*(\d+)\s*\/\s*(\d+)\s*步$/, value: (m) => `Step ${m[1]} of ${m[2]}` },
  { re: /^已加入：(.+)$/, value: (m) => `Added: ${m[1]}` },
  { re: /^已更新：(.+)$/, value: (m) => `Updated: ${m[1]}` },
  { re: /^同步成功 · (\d+) 条$/, value: (m) => `Synced · ${m[1]} items` },
  { re: /^正在翻译 · (\d+)\/(\d+) 段$/, value: (m) => `Translating · ${m[1]}/${m[2]} blocks` },
  { re: /^已翻译 (\d+) 段 · ([\d.]+)s · (.+) 还原$/, value: (m) => `Translated ${m[1]} blocks · ${m[2]}s · ${m[3]} to restore` },
  { re: /^已停止 · 保留 (\d+) 段 · (.*) 还原$/, value: (m) => `Stopped · kept ${m[1]} blocks · ${m[2]} to restore` },
  { re: /^整页翻译中；按 (.*) 取消$/, value: (m) => `Translating page; press ${m[1]} to cancel` },
  { re: /^整页已翻译；按 (.*) 还原$/, value: (m) => `Page translated; press ${m[1]} to restore` },
  { re: /^内容较多，已翻译前 (\d+) 段$/, value: (m) => `Long page: translated the first ${m[1]} blocks` },
  { re: /^同步失败：(.+)$/, value: (m) => `Sync failed: ${m[1]}` },
  { re: /^加入失败：(.+)$/, value: (m) => `Could not add: ${m[1]}` },
  { re: /^已翻译 (\d+) 段 · ([\d.]+)s · (.+) 还原$/, value: (m) => `Translated ${m[1]} blocks · ${m[2]}s · ${m[3]} to restore` },
  { re: /^已停止 · 保留 (\d+) 段 · (.+) 还原$/, value: (m) => `Stopped · kept ${m[1]} blocks · ${m[2]} to restore` },
  { re: /^(\d+) 个$/, value: (m) => `${m[1]} words` },
  { re: /^(\d+) 个 · 翻译中…$/, value: (m) => `${m[1]} words · translating…` },
  { re: /^(\d+) 条 · 待复习 (\d+)$/, value: (m) => `${m[1]} items · ${m[2]} due` },
  { re: /^今日 (\d+)\/(\d+)$/, value: (m) => `Today ${m[1]}/${m[2]}` },
  { re: /^第 (\d+) \/ (\d+) 页 · (\d+) 条$/, value: (m) => `Page ${m[1]}/${m[2]} · ${m[3]} items` },
  { re: /^(\d+) 条 · 已选 (\d+)$/, value: (m) => `${m[1]} items · ${m[2]} selected` },
];

export function currentUiLang(): 'zh' | 'en' {
  if (preferred === 'zh') return 'zh';
  if (preferred === 'en') return 'en';
  const nav = (typeof navigator !== 'undefined' && navigator.language) || 'en';
  return nav.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

export async function loadUiLang(): Promise<UiLang> {
  try {
    const stored = (await chrome.storage.local.get(STORAGE_KEY))[STORAGE_KEY];
    preferred = stored === 'zh' || stored === 'en' ? stored : 'auto';
  } catch {
    preferred = 'auto';
  }
  return preferred;
}

export async function saveUiLang(lang: UiLang): Promise<void> {
  preferred = lang;
  await chrome.storage.local.set({ [STORAGE_KEY]: lang });
}

export function translateUi(text: string): string {
  if (currentUiLang() === 'zh') return text;
  const lead = text.match(/^\s*/)?.[0] ?? '';
  const tail = text.match(/\s*$/)?.[0] ?? '';
  const trimmed = text.trim();
  const direct = EN[trimmed];
  if (direct) return `${lead}${direct}${tail}`;
  for (const { re, value } of PATTERNS) {
    const m = trimmed.match(re);
    if (m) return `${lead}${value(m)}${tail}`;
  }
  return text;
}

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'INPUT', 'CODE', 'PRE']);
const SKIP_SELECTOR = '[data-i18n-skip],.term,.translation,.context,.uuid,.glossary,.quote,.text,.word-main,.result .text,.source,.word-modal-source';

function skipped(el: Element | null): boolean {
  if (!el) return true;
  if (SKIP_TAGS.has(el.tagName)) return true;
  if ((el as HTMLElement).isContentEditable) return true;
  return Boolean(el.closest(SKIP_SELECTOR));
}

function localizeNode(node: Node): void {
  if (node.nodeType === Node.TEXT_NODE) {
    const el = node.parentElement;
    if (skipped(el)) return;
    const value = node.nodeValue ?? '';
    if (!/[\u4e00-\u9fff]/.test(value)) return;
    const next = translateUi(value);
    if (next !== value) node.nodeValue = next;
    return;
  }
  if (!(node instanceof Element)) return;
  for (const attr of ['placeholder', 'title', 'aria-label', 'alt']) {
    const value = node.getAttribute(attr);
    if (!value || !/[\u4e00-\u9fff]/.test(value)) continue;
    const next = translateUi(value);
    if (next !== value) node.setAttribute(attr, next);
  }
  for (const child of Array.from(node.childNodes)) localizeNode(child);
}

const observed = new WeakSet<Element>();

export function localizeDom(root: Element = document.body): void {
  if (currentUiLang() !== 'en') return;
  localizeNode(root);
  if (observed.has(root)) return;
  observed.add(root);
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'characterData') localizeNode(mutation.target);
      else for (const node of Array.from(mutation.addedNodes)) localizeNode(node);
      if (mutation.type === 'attributes') localizeNode(mutation.target);
    }
  });
  observer.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label', 'alt'] });
}

export async function initI18n(root: Element = document.body): Promise<void> {
  await loadUiLang();
  document.title = translateUi(document.title);
  localizeDom(root);
}
