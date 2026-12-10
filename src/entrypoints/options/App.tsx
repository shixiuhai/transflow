import { useEffect, useState } from 'react';
import type { ProviderConfig } from '../../core/provider/types';
import type { Settings } from '../../core/settings/schema';
import type { RuntimeMessage, RuntimeResponse } from '../../core/messages';
import { LANGUAGES } from '../../core/lang';
import { formatGlossary, parseGlossary } from '../../core/glossary';
import { estimateCost, getUsage } from '../../core/usage';
import { fetchVolcBilling, type BillingResult } from '../../core/usage/billing';
import { fetchOfficialUsage, type OfficialUsage } from '../../core/usage/openai';
import { copyText } from '../../core/clipboard';
import { formatShortcut, normalizeShortcut } from '../../core/shortcut';
import {
  dueVocabItems,
  isVocabUuid,
  loadVocab,
  normalizeUuidInput,
  saveVocab,
  setVocabUuid,
} from '../../core/vocab/store';
import type { VocabState } from '../../core/vocab/types';
import type { PageMode } from '../../core/settings/schema';
import { currentUiLang, loadUiLang, saveUiLang, type UiLang } from '../../core/i18n';
import Select from '../../ui/Select';

const send = <T,>(message: RuntimeMessage) =>
  chrome.runtime.sendMessage(message) as Promise<RuntimeResponse<T>>;

interface ProviderInfo {
  id: string;
  name: string;
  free: string;
  keyUrl?: string;
  fields: { key: keyof ProviderConfig; label: string; placeholder?: string; secret?: boolean }[];
}

const PROVIDERS: ProviderInfo[] = [
  {
    id: 'volc',
    name: '火山引擎',
    free: '每月前 200 万字符免费 · 超出 49 元/百万',
    keyUrl: 'https://console.volcengine.com/iam/user',
    fields: [
      { key: 'accessKey', label: 'Access Key ID', placeholder: 'AKLT…' },
      { key: 'secretKey', label: 'Secret Access Key', placeholder: '只保存在本机', secret: true },
    ],
  },
  {
    id: 'baidu',
    name: '百度翻译',
    free: '高级版每月 100 万字符免费 · 超出 49 元/百万',
    keyUrl: 'https://fanyi-api.baidu.com/access/0/1',
    fields: [
      { key: 'appId', label: 'APPID', placeholder: '2024…' },
      { key: 'apiKey', label: '密钥', placeholder: '只保存在本机', secret: true },
    ],
  },
  {
    id: 'openai',
    name: 'OpenAI 兼容',
    free: 'DeepSeek / GLM / Qwen 等，按 token 计费',
    fields: [
      { key: 'baseUrl', label: 'Base URL', placeholder: 'https://api.deepseek.com/v1' },
      { key: 'apiKey', label: 'API Key', placeholder: 'sk-…', secret: true },
      { key: 'model', label: 'Model', placeholder: 'deepseek-chat' },
    ],
  },
  {
    id: 'mock',
    name: '本地模拟',
    free: '无需密钥，仅用于离线演示',
    fields: [],
  },
];

function ShortcutRecorder({ value, onChange, ariaLabel = '划词触发快捷键' }: { value: string; onChange: (value: string) => void; ariaLabel?: string }) {
  const [recording, setRecording] = useState(false);
  return (
    <input
      className="shortcut-input"
      readOnly
      value={recording ? '按下按键…' : formatShortcut(value)}
      onFocus={() => setRecording(true)}
      onBlur={() => setRecording(false)}
      onKeyDown={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (event.key === 'Escape') {
          setRecording(false);
          (event.target as HTMLInputElement).blur();
          return;
        }
        const shortcut = normalizeShortcut(event);
        if (shortcut) {
          onChange(shortcut);
          setRecording(false);
          (event.target as HTMLInputElement).blur();
        }
      }}
      aria-label={ariaLabel}
    />
  );
}

type Section = 'provider' | 'reading' | 'vocab' | 'usage' | 'about';

export default function App() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [active, setActive] = useState('volc');
  const [target, setTarget] = useState('zh');
  const [mode, setMode] = useState<PageMode>('blend');
  const [selectionTrigger, setSelectionTrigger] = useState<'button' | 'shortcut' | 'both'>('both');
  const [selectionKeys, setSelectionKeys] = useState('t');
  const [bubbleStyle, setBubbleStyle] = useState<'auto' | 'paper' | 'glass' | 'contrast'>('paper');
  const [uiLang, setUiLang] = useState<UiLang>('auto');
  const [pageToggle, setPageToggle] = useState(true);
  const [pageToggleKeys, setPageToggleKeys] = useState('alt+t');
  const [section, setSection] = useState<Section>('provider');
  const [others, setOthers] = useState<{ id: string; name: string; version: string }[]>([]);
  const [manageState, setManageState] = useState<'unknown' | 'ready' | 'denied'>('unknown');
  const [vocab, setVocab] = useState<VocabState | null>(null);
  const [vocabBusy, setVocabBusy] = useState(false);
  // 同步 UUID 可改：换设备时手里那个 ID 可能来自旧机器，或者用户想自己指定。
  const [editingUuid, setEditingUuid] = useState(false);
  const [uuidDraft, setUuidDraft] = useState('');
  const [uuidCopied, setUuidCopied] = useState(false);
  const [uuidError, setUuidError] = useState('');
  const [glossaryText, setGlossaryText] = useState('');
  const [usage, setUsage] = useState<{ total: number; byProvider: Record<string, number> } | null>(null);
  const [billing, setBilling] = useState<BillingResult | null>(null);
  const [billingError, setBillingError] = useState('');
  const [billingBusy, setBillingBusy] = useState(false);
  const [official, setOfficial] = useState<OfficialUsage | null>(null);
  const [officialError, setOfficialError] = useState('');
  const [officialBusy, setOfficialBusy] = useState(false);
  const [configs, setConfigs] = useState<Record<string, ProviderConfig>>({});
  const [status, setStatus] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [wizardStep, setWizardStep] = useState<number | null>(null);
  const [wizardDone, setWizardDone] = useState(true);

  useEffect(() => {
    void (async () => {
      setUiLang(await loadUiLang());
      const response = await send<Settings>({ type: 'get-settings' });
      if (response.ok) {
        setSettings(response.data);
        setActive(response.data.provider.active === 'mock' ? 'volc' : response.data.provider.active);
        setConfigs(response.data.provider.configs);
        setTarget(response.data.language.target);
        setMode(response.data.page.mode);
        setSelectionTrigger(response.data.selection.trigger);
        setSelectionKeys(response.data.selection.keys);
        setBubbleStyle(response.data.selection.bubbleStyle ?? 'paper');
        setPageToggle(response.data.selection.pageToggle ?? true);
        setPageToggleKeys(response.data.selection.pageToggleKeys ?? 'alt+t');
        setGlossaryText(formatGlossary(response.data.glossary.entries));
      }
      const current = await getUsage();
      setUsage({ total: current.total, byProvider: current.byProvider });
      setVocab(await loadVocab());

      const done = await chrome.storage.local.get('tf:wizardDone');
      const isDone = Boolean(done['tf:wizardDone']);
      setWizardDone(isDone);
      if (!isDone) setWizardStep(0);
      if (!isDone) setWizardStep(0);
    })();
  }, []);

  const current = PROVIDERS.find((p) => p.id === active) ?? PROVIDERS[0];
  const config = configs[active] ?? {};

  const update = (key: keyof ProviderConfig, value: string) => {
    setStatus(null);
    setConfigs((prev) => ({ ...prev, [active]: { ...prev[active], [key]: value } }));
  };

  const providerReady =
    active === 'mock' ||
    (active === 'volc' && Boolean(config.accessKey?.trim() && config.secretKey?.trim())) ||
    (active === 'baidu' && Boolean(config.appId?.trim() && config.apiKey?.trim())) ||
    (active === 'openai' && Boolean(config.baseUrl?.trim() && config.apiKey?.trim() && config.model?.trim()));

  const finishWizard = async () => {
    setBusy(true);
    try {
      const response = await send<Settings>({
        type: 'save-settings',
        patch: {
          provider: { active, fallback: [], configs },
          language: { ...(settings?.language ?? { source: 'auto', target }), target },
          selection: {
            ...(settings?.selection ?? { enabled: true, target, trigger: selectionTrigger, keys: selectionKeys }),
            target,
          },
        } as unknown as Partial<Settings>,
      });
      if (response.ok) setSettings(response.data);
      await chrome.storage.local.set({ 'tf:wizardDone': true });
      setWizardDone(true);
      setWizardStep(null);
      setStatus({ kind: 'ok', text: '配置完成' });
    } catch (error) {
      setStatus({ kind: 'err', text: (error as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const skipWizard = async () => {
    await chrome.storage.local.set({ 'tf:wizardDone': true });
    setWizardDone(true);
    setWizardStep(null);
  };

  const scanOthers = async () => {
    const all = await chrome.management.getAll();
    setOthers(
      all
        .filter((item) => item.id !== chrome.runtime.id && /译流|TransFlow/i.test(item.name))
        .map((item) => ({ id: item.id, name: item.name, version: item.version })),
    );
    setManageState('ready');
  };

  const enableManage = async () => {
    const granted = await chrome.permissions.request({ permissions: ['management'] });
    if (granted) await scanOthers();
    else setManageState('denied');
  };

  const removeOther = async (id: string) => {
    try {
      await chrome.management.uninstall(id, { showConfirmDialog: true });
      await scanOthers();
      setStatus({ kind: 'ok', text: '已移除旧版本' });
    } catch (error) {
      setStatus({ kind: 'err', text: (error as Error).message });
    }
  };

  useEffect(() => {
    void (async () => {
      const granted = await chrome.permissions.contains({ permissions: ['management'] });
      if (granted) await scanOthers();
    })();
  }, []);

  const notify = (text: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ kind, text });
    window.setTimeout(() => setToast(null), 3200);
  };

  const saveUuid = async () => {
    if (!vocab) return;
    const next = normalizeUuidInput(uuidDraft);
    if (!isVocabUuid(next)) {
      const message = '需要 v4 UUID（同步服务只接受 v4）：550e8400-e29b-41d4-a716-446655440000。';
      setUuidError(message);
      notify(message, 'err');
      return;
    }
    setUuidError('');
    if (next === vocab.uuid) {
      setEditingUuid(false);
      notify('UUID 未变化');
      return;
    }
    const ok = window.confirm(
      `切换到 ${next}？\n\n` +
        `· 本机 ${vocab.items.length} 条词条会合并到新 ID 下\n` +
        `· 新 ID 在云端已有的词条会拉下来（更新时间新者优先）\n` +
        `· 当前 ID ${vocab.uuid} 的云端数据不会删除，但之后不再自动同步\n` +
        `· 它会留在「最近使用」里，可以一键切回`,
    );
    if (!ok) return;
    setVocabBusy(true);
    try {
      await setVocabUuid(next);
      setVocab(await loadVocab());
      setEditingUuid(false);
      notify('UUID 已切换，正在同步…');
      try {
        const response = await send<{ items: number; lastSyncAt: number }>({ type: 'vocab-sync-now' });
        if (!response.ok) throw new Error(response.error.message);
        setVocab(await loadVocab());
        notify(`已切换到新 UUID 并同步 · ${response.data.items} 条`);
      } catch (error) {
        setVocab(await loadVocab());
        notify(`UUID 已保存，但同步失败：${(error as Error).message}`, 'err');
      }
    } catch (error) {
      notify(`保存 UUID 失败：${(error as Error).message}`, 'err');
    } finally {
      setVocabBusy(false);
    }
  };

  const syncVocabNow = async () => {
    if (vocabBusy) return;
    setVocabBusy(true);
    try {
      const response = await send<{ items: number; lastSyncAt: number }>({ type: 'vocab-sync-now' });
      if (!response.ok) throw new Error(response.error.message);
      setVocab(await loadVocab());
      notify(`同步成功 · ${response.data.items} 条`, 'ok');
    } catch (error) {
      const message = `同步失败：${(error as Error).message}`;
      notify(message, 'err');
    } finally {
      setVocabBusy(false);
    }
  };

  const updateVocabSchedule = async (auto: boolean, intervalMinutes: number) => {
    const next = await loadVocab();
    next.sync.auto = auto;
    next.sync.intervalMinutes = intervalMinutes;
    await saveVocab(next);
    setVocab(next);
  };

  const queryBilling = async () => {
    setBillingBusy(true);
    setBillingError('');
    try {
      setBilling(await fetchVolcBilling(configs.volc ?? {}));
    } catch (error) {
      setBillingError((error as Error).message);
    } finally {
      setBillingBusy(false);
    }
  };

  const queryOfficial = async () => {
    setOfficialBusy(true);
    setOfficialError('');
    try {
      setOfficial(await fetchOfficialUsage(configs.openai ?? {}));
    } catch (error) {
      setOfficialError((error as Error).message);
    } finally {
      setOfficialBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const response = await send<Settings>({
        type: 'save-settings',
        patch: {
          provider: { active, fallback: [], configs },
          language: { ...(settings?.language ?? { source: 'auto', target }), target },
          page: { ...(settings?.page ?? { mode, autoTranslate: false, maxSegments: 2000, includeIframes: false, rules: [] }), mode },
          selection: {
            ...(settings?.selection ?? { enabled: true, target, trigger: selectionTrigger, keys: selectionKeys }),
            target,
            trigger: selectionTrigger,
            keys: selectionKeys,
            bubbleStyle,
            pageToggle,
            pageToggleKeys,
          },
          glossary: { entries: parseGlossary(glossaryText) },
        } as unknown as Partial<Settings>,
      });
      if (!response.ok) throw new Error(response.error.message);
      setSettings(response.data);
      setStatus({ kind: 'ok', text: '已保存' });
    } catch (error) {
      setStatus({ kind: 'err', text: (error as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const test = async () => {
    setBusy(true);
    setStatus({ kind: 'info', text: '正在测试…' });
    try {
      const response = await send<{ ok: boolean; latencyMs: number; detail?: string }>({
        type: 'test-provider',
        id: active,
        config,
      });
      if (!response.ok) throw new Error(response.error.message);
      setStatus({
        kind: response.data.ok ? 'ok' : 'err',
        text: response.data.ok
          ? `连接成功 · ${response.data.latencyMs} ms · ${response.data.detail ?? ''}`
          : '连接失败',
      });
    } catch (error) {
      setStatus({ kind: 'err', text: (error as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`page ${wizardStep !== null ? 'wizard-open' : ''}`} data-section={section}>
      <header className="pagehead">
        <div className="wrap">
          <div className="head">
            <div className="head-text">
              <div className="titlerow">
                <span className="mark" aria-hidden="true">译</span>
                <h1>译流设置</h1>
              </div>
              <p>密钥只保存在本机浏览器，不会上传到任何服务器。</p>
            </div>
            <div className="head-actions">
              <Select
                className="ui-lang-select"
                ariaLabel="界面语言"
                value={uiLang}
                options={[
                  { value: 'auto', label: '自动 · Auto' },
                  { value: 'zh', label: '中文' },
                  { value: 'en', label: 'English' },
                ]}
                onChange={async (next) => {
                  setUiLang(next as UiLang);
                  await saveUiLang(next as UiLang);
                  location.reload();
                }}
              />
              {wizardDone && (
                <>
                  <button
                    className="quick primary"
                    onClick={() => void chrome.tabs.create({ url: chrome.runtime.getURL('review.html') })}
                  >
                    复习{vocab && dueVocabItems(vocab.items).length ? ` · ${dueVocabItems(vocab.items).length}` : ''}
                  </button>
                  <button
                    className="quick"
                    onClick={() => void chrome.tabs.create({ url: chrome.runtime.getURL('vocab.html') })}
                  >
                    单词本管理{vocab ? ` · ${vocab.items.length}` : ''}
                  </button>
                  <button className="quick" onClick={() => void syncVocabNow()} disabled={vocabBusy}>
                    {vocabBusy ? '同步中…' : '同步'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <nav className="sectionnav">
        <div className="wrap navrow">
        {([
          ['provider', '翻译渠道'],
          ['reading', '阅读与划词'],
          ['vocab', '单词本'],
          ['usage', '用量'],
          ['about', '关于'],
        ] as [Section, string][]).map(([id, label]) => (
          <button
            key={id}
            className={section === id ? 'on' : ''}
            aria-current={section === id ? 'page' : undefined}
            onClick={() => {
              setSection(id);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            {label}
          </button>
        ))}
        </div>
      </nav>

      <div className="wrap content">

      {wizardDone && <div className="usage-strip">
        <div className="usage-copy">
          <b>怎么用</b>
          <span>选中文本按 <kbd>t</kbd>；整页按 <kbd>Alt + T</kbd>；输入框双击空格。</span>
        </div>
        <a className="quick" href="https://shixiuhai.github.io/transflow/usage.html" target="_blank" rel="noreferrer">使用说明</a>
      </div>}

      {!wizardDone && wizardStep === null && (
        <div className="banner">
          <div>
            <b>还没有配置翻译渠道</b>
            <span>推荐火山引擎：每月前 200 万字符免费，国内直连。</span>
          </div>
          <button className="btn primary" onClick={() => setWizardStep(0)}>3 步完成配置</button>
        </div>
      )}

      {wizardStep !== null && (
        <div className="card wizard">
          <div className="wizard-top">
            <div>
              <b>快速配置</b>
              <span>{currentUiLang() === 'en' ? `Step ${wizardStep + 1} of 3` : `第 ${wizardStep + 1} / 3 步`}</span>
            </div>
            <div className="wizard-dots">
              {[0, 1, 2].map((step) => (
                <i key={step} className={step <= wizardStep ? 'on' : ''} />
              ))}
            </div>
          </div>

          {wizardStep === 0 && (
            <>
              <p className="desc">选一个翻译渠道。之后可以随时在设置里切换。</p>
              <div className="providers">
                {PROVIDERS.filter((provider) => provider.id !== 'mock').map((provider) => (
                  <div
                    key={provider.id}
                    className={`provider ${active === provider.id ? 'sel' : ''}`}
                    onClick={() => setActive(provider.id)}
                  >
                    <div className="name">
                      {provider.name}
                      <span className="radio" />
                    </div>
                    <div className="free">{provider.free}</div>
                  </div>
                ))}
              </div>
            </>
          )}

          {wizardStep === 1 && (
            <>
              <p className="desc">密钥只保存在本机浏览器。可先点「测试连接」验证。</p>
              <div className="grid2">
                {current.fields.map((field) => (
                  <div className="field" key={String(field.key)} style={{ marginTop: 0 }}>
                    <label htmlFor={`wizard-${String(field.key)}`}>{field.label}</label>
                    <input
                      id={`wizard-${String(field.key)}`}
                      type={field.secret ? 'password' : 'text'}
                      placeholder={field.placeholder}
                      value={String(config[field.key] ?? '')}
                      onChange={(e) => update(field.key, e.target.value)}
                    />
                  </div>
                ))}
              </div>
              {current.keyUrl && (
                <div className="hint">
                  获取密钥：<a href={current.keyUrl} target="_blank" rel="noreferrer">{current.keyUrl}</a>
                </div>
              )}
              <div className="actions">
                <button className="btn" onClick={() => void test()} disabled={busy}>测试连接</button>
                {status && <span className={`status ${status.kind}`}>{status.text}</span>}
              </div>
            </>
          )}

          {wizardStep === 2 && (
            <>
              <p className="desc">选择默认目标语言。划词、整页、输入框都会使用它。</p>
              <div className="field" style={{ marginTop: 0, maxWidth: 260 }}>
                <label htmlFor="wizard-target">目标语言</label>
                <Select
                  id="wizard-target"
                  ariaLabel="目标语言"
                  value={target}
                  options={LANGUAGES.filter((lang) => lang.code !== 'auto').map((lang) => ({ value: lang.code, label: lang.name }))}
                  onChange={setTarget}
                />
              </div>
            </>
          )}

          <div className="wizard-actions">
            {wizardStep > 0 && <button className="btn" onClick={() => setWizardStep((wizardStep ?? 0) - 1)}>上一步</button>}
            {wizardStep < 2 && (
              <button className="btn primary" onClick={() => setWizardStep((wizardStep ?? 0) + 1)} disabled={busy}>
                下一步
              </button>
            )}
            {wizardStep === 2 && (
              <button className="btn primary" onClick={() => void finishWizard()} disabled={busy}>
                完成并保存
              </button>
            )}
            <button className="skip" onClick={() => void skipWizard()}>稍后配置</button>
          </div>
        </div>
      )}

      <div className="card" data-section="provider">
        <h2>翻译渠道</h2>
        <p className="desc">默认使用火山引擎；没有密钥时可先用本地模拟渠道体验。</p>
        <div className="providers">
          {PROVIDERS.map((provider) => (
            <div
              key={provider.id}
              className={`provider ${active === provider.id ? 'sel' : ''}`}
              onClick={() => {
                setActive(provider.id);
                setStatus(null);
              }}
            >
              <div className="name">
                {provider.name}
                <span className="radio" />
              </div>
              <div className="free">{provider.free}</div>
            </div>
          ))}
        </div>

        {current.fields.length > 0 && (
          <div className={current.fields.length > 1 ? 'grid2' : ''} style={{ marginTop: 6 }}>
            {current.fields.map((field) => (
              <div className="field" key={String(field.key)}>
                <label htmlFor={String(field.key)}>{field.label}</label>
                <input
                  id={String(field.key)}
                  type={field.secret ? 'password' : 'text'}
                  placeholder={field.placeholder}
                  value={String(config[field.key] ?? '')}
                  onChange={(e) => update(field.key, e.target.value)}
                />
              </div>
            ))}
          </div>
        )}

        {current.keyUrl && (
          <div className="hint">
            获取密钥：<a href={current.keyUrl} target="_blank" rel="noreferrer">{current.keyUrl}</a>
          </div>
        )}

        <div className="actions">
          <button className="btn primary" onClick={() => void save()} disabled={busy}>
            保存
          </button>
          <button className="btn" onClick={() => void test()} disabled={busy}>
            测试连接
          </button>
          {status && <span className={`status ${status.kind}`}>{status.text}</span>}
        </div>
      </div>

      <div className="card" data-section="reading">
        <h2>阅读偏好</h2>
        <p className="desc">译文样式立即作用于已翻译页面；目标语言用于划词与整页翻译。</p>
        <div className="grid2">
          <div className="field" style={{ marginTop: 0 }}>
            <label htmlFor="targetLang">目标语言</label>
            <Select
              id="targetLang"
              ariaLabel="目标语言"
              value={target}
              options={LANGUAGES.filter((lang) => lang.code !== 'auto').map((lang) => ({ value: lang.code, label: lang.name }))}
              onChange={setTarget}
            />
          </div>
          <div className="field" style={{ marginTop: 0 }}>
            <label htmlFor="pageMode">译文样式</label>
            <Select
              id="pageMode"
              ariaLabel="译文样式"
              value={mode}
              onChange={(next) => setMode(next as PageMode)}
              options={[
                { value: 'blend', label: '融入 · 左细线（推荐）' },
                { value: 'card', label: '轻卡片 · 彩色底' },
                { value: 'mask', label: '遮罩 · 悬停显形' },
                { value: 'replace', label: '仅译文 · 替换原文' },
              ]}
            />
          </div>
        </div>
        <div className="actions">
          <button className="btn primary" onClick={() => void save()} disabled={busy}>保存偏好</button>
          {status && <span className={`status ${status.kind}`}>{status.text}</span>}
        </div>
      </div>


      <div className="card" data-section="reading">
        <h2>划词与快捷键</h2>
        <p className="desc">选中文本后按你设置的键，译文会直接出现在选区旁边；也可以保留「译」浮标。</p>
        <div className="grid2">
          <div className="field" style={{ marginTop: 0 }}>
            <label htmlFor="selectionTrigger">触发方式</label>
            <Select
              id="selectionTrigger"
              ariaLabel="触发方式"
              value={selectionTrigger}
              onChange={(next) => setSelectionTrigger(next as 'button' | 'shortcut' | 'both')}
              options={[
                { value: 'both', label: '浮标 + 快捷键' },
                { value: 'button', label: '仅浮标按钮' },
                { value: 'shortcut', label: '仅快捷键' },
              ]}
            />
          </div>
          <div className="field" style={{ marginTop: 0 }}>
            <label htmlFor="selectionKeys">快捷键</label>
            <ShortcutRecorder value={selectionKeys} onChange={setSelectionKeys} />
          </div>
          <div className="field" style={{ marginTop: 0 }}>
            <label htmlFor="bubbleStyle">气泡样式</label>
            <Select
              id="bubbleStyle"
              ariaLabel="气泡样式"
              value={bubbleStyle}
              onChange={(next) => setBubbleStyle(next as typeof bubbleStyle)}
              options={[
                { value: 'paper', label: '暖纸 · 护眼（推荐）' },
                { value: 'auto', label: '跟随页面 · 自动深浅' },
                { value: 'glass', label: '毛玻璃 · 轻透' },
                { value: 'contrast', label: '高对比 · 深色' },
              ]}
            />
          </div>
        </div>
        <label className="checkline">
          <input type="checkbox" checked={pageToggle} onChange={(e) => setPageToggle(e.target.checked)} />
          启用整页翻译 / 还原快捷键
        </label>
        <div className="grid2">
          <div className="field" style={{ marginTop: 0 }}>
            <label htmlFor="pageToggleKeys">整页翻译 / 还原</label>
            <ShortcutRecorder
              value={pageToggleKeys}
              onChange={setPageToggleKeys}
              ariaLabel="整页翻译或还原快捷键"
            />
          </div>
          <div className="field" style={{ marginTop: 0 }}>
            <label>当前规则</label>
            <div className="hint" style={{ marginTop: 8 }}>
              有选中文本：只翻译选区；无选中文本：按 <b>Alt + T</b> 翻译，再按一次取消/还原。
            </div>
          </div>
        </div>
        <div className="hint">选中文本按 <b>t</b>；整页按 <b>Alt + T</b>。</div>
        <div className="actions">
          <button className="btn primary" onClick={() => void save()} disabled={busy}>保存划词设置</button>
          {status && <span className={`status ${status.kind}`}>{status.text}</span>}
        </div>
      </div>

      <div className="card" data-section="reading">
        <h2>术语表</h2>
        <p className="desc">每行一条「原文=译文」，大小写不敏感，长词优先。翻译前会替换为占位符，译后还原。</p>
        <textarea
          className="glossary"
          value={glossaryText}
          onChange={(e) => setGlossaryText(e.target.value)}
          placeholder={"Transformer=变换器\nRAG=检索增强生成"}
          spellCheck={false}
        />
        <div className="actions">
          <button className="btn primary" onClick={() => void save()} disabled={busy}>保存术语表</button>
          {status && <span className={`status ${status.kind}`}>{status.text}</span>}
        </div>
      </div>

      <div className="card" data-section="usage">
        <h2>本月用量</h2>
        <p className="desc">字符数只在本机统计，不上传；官方消费通过火山费用中心接口查询，需要账单只读权限。</p>
        {usage ? (
          <div className="usage">
            <div className="usage-total">{usage.total.toLocaleString()} 字符</div>
            {Object.entries(usage.byProvider).map(([id, chars]) => (
              <div className="usage-row" key={id}>
                <span>{PROVIDERS.find((p) => p.id === id)?.name ?? id}</span>
                <span>{chars.toLocaleString()} 字符</span>
                <span>{estimateCost(id, chars) > 0 ? `本机估算 ¥${estimateCost(id, chars).toFixed(2)}` : '免费额度内（估算）'}</span>
              </div>
            ))}
            {Object.keys(usage.byProvider).length === 0 && <div className="hint">本月还没有翻译记录</div>}
          </div>
        ) : (
          <div className="hint">加载中…</div>
        )}

        <div className="hint">百度翻译开放平台未提供用量/消费查询 API；百度渠道仅保留本机统计。</div>

        <div className="billing">
          <div className="billing-head">
            <div>
              <b>火山引擎官方账单</b>
              <span>{billing?.month ?? new Date().toISOString().slice(0, 7)}</span>
            </div>
            <button
              className="btn"
              onClick={() => void queryBilling()}
              disabled={billingBusy || !configs.volc?.accessKey || !configs.volc?.secretKey}
            >
              {billingBusy ? '查询中…' : billing ? '刷新账单' : '查询官方账单'}
            </button>
          </div>
          {billing ? (
            <div className="billing-body">
              <div className="billing-total">账户本月实付 ¥{billing.total.toFixed(2)}</div>
              <div className="billing-row">
                <span>机器翻译</span>
                <span>{billing.hasTranslationLine ? `¥${billing.translationTotal.toFixed(2)}` : '暂无计费（可能在免费额度内）'}</span>
              </div>
              <div className="billing-row">
                <span>账单产品数</span>
                <span>{billing.lines.length} 个</span>
              </div>
              {billing.lines.length > 0 && (
                <details className="billing-details">
                  <summary>查看账单明细</summary>
                  {billing.lines.map((line) => (
                    <div className="billing-line" key={`${line.product}-${line.productZh}`}>
                      <span>{line.productZh || line.product}</span>
                      <span>¥{line.amount.toFixed(2)}</span>
                    </div>
                  ))}
                </details>
              )}
              <div className="hint">
                官方账单包含账户所有产品；免费额度内的翻译字符不会产生账单，字符数仍以本机统计为准。账单数据延迟 1–4 小时。
              </div>
            </div>
          ) : billingError ? (
            <div className="status err">{billingError}</div>
          ) : (
            <div className="hint">
              需要火山 AK 具备 <code>BillingCenterReadOnlyAccess</code>（费用中心全部只读）。
            </div>
          )}
        </div>

        <div className="billing">
          <div className="billing-head">
            <div>
              <b>OpenAI / DeepSeek 官方数据</b>
              <span>按 Base URL 识别</span>
            </div>
            <button
              className="btn"
              onClick={() => void queryOfficial()}
              disabled={officialBusy || !configs.openai?.apiKey}
            >
              {officialBusy ? '查询中…' : official ? '刷新' : '查询官方数据'}
            </button>
          </div>
          {official ? (
            <div className="billing-body">
              {official.kind === 'usage' ? (
                <>
                  <div className="billing-total">
                    {official.inputTokens?.toLocaleString() ?? 0} 输入 / {official.outputTokens?.toLocaleString() ?? 0} 输出 tokens
                  </div>
                  <div className="billing-row"><span>请求数</span><span>{official.requests?.toLocaleString() ?? 0}</span></div>
                  <div className="billing-row"><span>官方费用</span><span>{official.cost == null ? '需 costs 权限' : `$${official.cost.toFixed(2)} ${official.currency?.toUpperCase() ?? 'USD'}`}</span></div>
                  <div className="hint">OpenAI 组织用量接口需要 Admin key（sk-admin_…）；数据按 UTC 自然月汇总。</div>
                </>
              ) : (
                <>
                  <div className="billing-total">
                    账户余额 {official.balances?.[0] ? `${official.balances[0].currency} ${official.balances[0].total}` : '—'}
                  </div>
                  {official.balances?.map((balance) => (
                    <div className="billing-row" key={balance.currency}>
                      <span>{balance.currency} · 充值 / 赠金</span>
                      <span>{balance.toppedUp} / {balance.granted}</span>
                    </div>
                  ))}
                  <div className="hint">DeepSeek 公开的是余额接口，没有月度用量 API；余额为官方实时数据。</div>
                </>
              )}
            </div>
          ) : officialError ? (
            <div className="status err">{officialError}</div>
          ) : (
            <div className="hint">
              配置 OpenAI 兼容渠道后可查询：OpenAI 官方返回 token 用量/费用；DeepSeek 返回官方余额；GLM/Qwen 等请在服务商控制台查看。
            </div>
          )}
        </div>
      </div>


      <div className="card" data-section="usage">
        <h2>版本检查</h2>
        <p className="desc">Chrome 不会自动合并不同 ID 的旧版本。若同时看到 1.1.x 和 1.2.x，可在这里移除旧版。</p>
        {manageState === 'ready' ? (
          others.length > 0 ? (
            others.map((item) => (
              <div className="ext-row" key={item.id}>
                <div>
                  <b>{item.name}</b>
                  <span>{item.version} · {item.id}</span>
                </div>
                <button className="btn" onClick={() => void removeOther(item.id)}>移除旧版</button>
              </div>
            ))
          ) : (
            <div className="hint">未检测到其它版本的译流扩展。</div>
          )
        ) : (
          <button className="btn" onClick={() => void enableManage()}>检查旧版本</button>
        )}
        {manageState === 'denied' && <div className="status err">未授予权限。也可手动打开 chrome://extensions 移除旧版。</div>}
        <div className="hint">移除后请保留当前 1.2.x（ID 以 hpdl 开头），旧版 ID 以 dnag 开头。</div>
      </div>


      <div className="card" data-section="vocab">
        <h2>单词本</h2>
        <p className="desc">划词气泡或翻译弹窗里的「＋单词本」会保存到这里；UUID 是跨设备恢复的唯一凭证。</p>
        <p className="desc" style={{ color: 'var(--tf-warn)' }}>
          同步会经过作者自建的 <code>transflow.yizhiweb.top</code> 服务，仅用于跨设备恢复；实现较简单，不保证稳定性或永久存储，重要词库请定期导出 JSON。
        </p>

        <div className="vocab-uuid">
          {editingUuid ? (
            <>
              <input
                className={`uuid-input${uuidError ? ' invalid' : ''}`}
                value={uuidDraft}
                aria-invalid={uuidError ? true : undefined}
                aria-describedby={uuidError ? 'uuid-error' : undefined}
                onChange={(event) => {
                  setUuidDraft(event.target.value);
                  if (uuidError) setUuidError('');
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') void saveUuid();
                  if (event.key === 'Escape') { setEditingUuid(false); setUuidError(''); }
                }}
                placeholder="550e8400-e29b-41d4-a716-446655440000"
                aria-label="同步 UUID"
                spellCheck={false}
                autoComplete="off"
              />
              <button
                className="btn"
                onClick={() => {
                  setUuidDraft(crypto.randomUUID());
                  setUuidError('');
                }}
              >
                生成一个
              </button>
              <button className="btn primary" disabled={vocabBusy} onClick={() => void saveUuid()}>
                保存
              </button>
              <button className="btn" onClick={() => { setEditingUuid(false); setUuidError(''); }}>
                取消
              </button>
            </>
          ) : (
            <>
              <code>{vocab?.uuid ?? '加载中…'}</code>
              <button
                className={`btn${uuidCopied ? ' btn-copied' : ''}`}
                aria-live="polite"
                onClick={async () => {
                  if (!vocab) return;
                  const ok = await copyText(vocab.uuid);
                  if (ok) {
                    setUuidCopied(true);
                    window.setTimeout(() => setUuidCopied(false), 1600);
                  }
                  notify(ok ? 'UUID 已复制' : '复制失败，请手动选中 UUID', ok ? 'ok' : 'err');
                }}
              >
                {uuidCopied ? '已复制 ✓' : '复制 UUID'}
              </button>
              <button
                className="btn"
                onClick={() => {
                  setUuidDraft(vocab?.uuid ?? '');
                  setEditingUuid(true);
                }}
              >
                修改
              </button>
            </>
          )}
        </div>
        {editingUuid && uuidError && (
          <p className="uuid-error" id="uuid-error" role="alert">
            {uuidError}
          </p>
        )}
        {editingUuid && (
          <p className="desc" style={{ fontSize: 11.5, marginTop: -6 }}>
            必须是 v4 UUID——同步服务只接受 v4（换用 v7 会被服务端拒绝）。粘贴时可带花括号或省略短横线，
            会自动规范化；没有现成的就点「生成一个」。保存后本机词条会合并到新 ID，旧 ID 的云端数据保留在
            「最近使用」里，可切回。
          </p>
        )}
        {!editingUuid && (vocab?.uuidHistory?.length ?? 0) > 0 && (
          <p className="desc uuid-history" style={{ fontSize: 11.5 }}>
            最近使用：
            {vocab!.uuidHistory!.slice(0, 3).map((id) => (
              <button
                key={id}
                type="button"
                className="uuid-chip"
                title={`切回 ${id}`}
                disabled={vocabBusy}
                onClick={() => {
                  if (!window.confirm(`切回 ${id}？\n\n本机词条会合并回那个 ID，云端数据按更新时间取新者。`)) return;
                  setUuidDraft(id);
                  setEditingUuid(false);
                  void (async () => {
                    setVocabBusy(true);
                    try {
                      await setVocabUuid(id);
                      setVocab(await loadVocab());
                      notify('已切回，正在同步…');
                      try {
                        const response = await send<{ items: number; lastSyncAt: number }>({ type: 'vocab-sync-now' });
                        if (!response.ok) throw new Error(response.error.message);
                        setVocab(await loadVocab());
                        notify(`已切回并同步 · ${response.data.items} 条`);
                      } catch (error) {
                        notify(`已切回，但同步失败：${(error as Error).message}`, 'err');
                      }
                    } catch (error) {
                      notify(`切回失败：${(error as Error).message}`, 'err');
                    } finally {
                      setVocabBusy(false);
                    }
                  })();
                }}
              >
                {id.slice(0, 8)}…
              </button>
            ))}
          </p>
        )}

        <div className="vocab-summary">
          <span><b>{vocab?.items.length ?? 0}</b> 条 · <b>{vocab ? dueVocabItems(vocab.items).length : 0}</b> 待复习</span>
          <label htmlFor="vocabSchedule">自动同步
            <Select
              id="vocabSchedule"
              ariaLabel="自动同步"
              value={vocab?.sync.auto ? String(vocab.sync.intervalMinutes) : 'manual'}
              onChange={(value) => {
                if (value === 'manual') void updateVocabSchedule(false, 360);
                else void updateVocabSchedule(true, Number(value));
              }}
              options={[
                { value: '60', label: '每 1 小时' },
                { value: '360', label: '每 6 小时（推荐）' },
                { value: '720', label: '每 12 小时' },
                { value: '1440', label: '每 24 小时' },
                { value: 'manual', label: '仅手动' },
              ]}
            />
          </label>
        </div>

        <div className="vocab-actions">
          <button
            className="btn primary"
            onClick={() => void chrome.tabs.create({ url: chrome.runtime.getURL('review.html') })}
            disabled={!vocab?.items.length}
          >
            开始复习{(vocab ? dueVocabItems(vocab.items).length : 0) > 0 ? ` · ${dueVocabItems(vocab!.items).length}` : ''}
          </button>
          <button
            className="btn"
            onClick={() => void chrome.tabs.create({ url: chrome.runtime.getURL('vocab.html') })}
          >
            管理单词本
          </button>
          <button className="btn" onClick={() => void syncVocabNow()} disabled={vocabBusy}>立即同步</button>
        </div>
        <div className="hint">
          {vocab?.sync.lastSyncAt ? `上次同步：${new Date(vocab.sync.lastSyncAt).toLocaleString()}` : '尚未同步'}
          {vocab?.sync.lastError ? ` · ${vocab.sync.lastError}` : ''}
          {' · '}恢复 UUID、导入导出、批量删除、删除云端在「管理单词本」里。
        </div>
      </div>

      <div className="card" data-section="about">
        <h2>关于</h2>
        <p className="desc">快速、开源的双语网页阅读层。没有账号、没有遥测；译文只发送到你选择的翻译渠道。</p>
        <div className="about-meta">
          <span>版本 <b>{chrome.runtime.getManifest().version}</b></span>
          <span>许可 <b>MIT</b></span>
          <span>当前渠道 <b>{PROVIDERS.find((provider) => provider.id === active)?.name ?? active}</b></span>
        </div>
        <div className="about-links">
          <a href="https://shixiuhai.github.io/transflow/usage.html" target="_blank" rel="noreferrer">使用说明</a>
          <a href="https://shixiuhai.github.io/transflow/privacy.html" target="_blank" rel="noreferrer">隐私政策</a>
          <a href="https://github.com/shixiuhai/transflow" target="_blank" rel="noreferrer">GitHub</a>
          <a href="https://github.com/shixiuhai/transflow/issues" target="_blank" rel="noreferrer">问题反馈</a>
        </div>
      </div>

      <div className="footer">译流 TransFlow · 一个快速、开源的双语阅读层</div>
      {toast && (
        <div className={`toast ${toast.kind}`} role="status" aria-live="polite">
          {toast.text}
        </div>
      )}
      </div>
    </div>
  );
}
