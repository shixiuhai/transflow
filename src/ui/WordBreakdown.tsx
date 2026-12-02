import { useEffect, useRef, useState } from 'react';
import { extractWords, wordPage, wordPageCount } from '../core/words';
import { getWordCache, putWordCache } from '../core/words/cache';
import { useSpeech } from './useSpeech';
import './wordbreakdown.css';

interface Props {
  text: string;
  sourceLang: string;
  targetLang: string;
  savedTerms?: string[];
  onAdd?: (word: string, translation: string) => Promise<void> | void;
}

interface RuntimeResponse<T> {
  ok: boolean;
  data?: T;
  error?: { message: string };
}

const norm = (value: string) => value.trim().toLowerCase();

export default function WordBreakdown({ text, sourceLang, targetLang, savedTerms = [], onAdd }: Props) {
  const [page, setPage] = useState(0);
  const [translations, setTranslations] = useState<Map<string, string>>(new Map());
  const [saved, setSaved] = useState<Set<string>>(new Set(savedTerms.map(norm)));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const provider = useRef('');
  const speech = useSpeech();
  const seq = useRef(0);
  const cache = useRef(new Map<string, string>());

  const tokens = extractWords(text, sourceLang);
  const pages = wordPageCount(tokens);
  const pageTokens = wordPage(tokens, page);

  useEffect(() => {
    void chrome.runtime
      .sendMessage({ type: 'get-settings' })
      .then((res: RuntimeResponse<{ provider: { active: string } }>) => {
        if (res?.ok && res.data) provider.current = res.data.provider.active;
      })
      .catch(() => null);
  }, []);

  useEffect(() => {
    setPage(0);
    setTranslations(new Map());
    cache.current = new Map();
    setSaved(new Set(savedTerms.map(norm)));
  }, [text, sourceLang, targetLang]); // savedTerms intentionally handled on add

  useEffect(() => {
    let cancelled = false;
    const current = ++seq.current;
    const missing = pageTokens.filter((token) => !cache.current.has(token.key));
    setError('');
    if (!missing.length) {
      setLoading(false);
      return;
    }

    const load = async () => {
      setLoading(true);
      try {
        const from = 'auto';
        const cached = await getWordCache(provider.current || 'wordbook', from, targetLang, missing.map((t) => t.raw));
        for (const token of missing) {
          const hit = cached.get(token.raw) ?? cached.get(token.key);
          if (hit) cache.current.set(token.key, hit);
        }
        if (cancelled || current !== seq.current) return;
        const pending = pageTokens.filter((token) => !cache.current.has(token.key));
        if (pending.length) {
          const response = (await chrome.runtime.sendMessage({
            type: 'translate',
            segments: pending.map((token, index) => ({ id: `w${index}`, text: token.raw })),
            from,
            to: targetLang,
          })) as RuntimeResponse<{
            provider: string;
            results: { id: string; text: string }[];
          }>;
          if (cancelled || current !== seq.current) return;
          if (!response.ok) throw new Error(response.error?.message ?? '翻译失败');
          const pairs: { word: string; text: string }[] = [];
          for (const result of response.data?.results ?? []) {
            const index = Number(result.id.replace(/^w/, ''));
            const token = pending[index];
            if (!token || !result.text) continue;
            cache.current.set(token.key, result.text);
            pairs.push({ word: token.raw, text: result.text });
          }
          provider.current = response.data?.provider || provider.current;
          await putWordCache(provider.current || 'wordbook', from, targetLang, pairs);
        }
        if (cancelled || current !== seq.current) return;
        setTranslations(new Map(cache.current));
        setLoading(false);
      } catch (err) {
        if (cancelled || current !== seq.current) return;
        setError((err as Error).message);
        setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [text, page, sourceLang, targetLang, retry]); // pageTokens derives from these

  const add = async (token: { raw: string; key: string }) => {
    const translation = translations.get(token.key);
    if (!translation || !onAdd) return;
    try {
      await onAdd(token.raw, translation);
      setSaved((prev) => new Set(prev).add(token.key));
    } catch {
      // Parent surfaces the error toast.
    }
  };

  if (!tokens.length) return <div className="wb-empty">这句话没有可拆分的单词</div>;

  return (
    <div className="wb-words">
      <div className="wb-head">
        <b>这句话的单词</b>
        <span className="wb-count">{tokens.length} 个{loading ? ' · 翻译中…' : ''}</span>
        {pages > 1 && (
          <span className="wb-pager">
            <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page <= 0 || loading} aria-label="上一页">‹</button>
            <em>{page + 1}/{pages}</em>
            <button onClick={() => setPage((p) => Math.min(pages - 1, p + 1))} disabled={page >= pages - 1 || loading} aria-label="下一页">›</button>
          </span>
        )}
      </div>
      <div className="wb-list">
        {pageTokens.map((token) => {
          const translation = translations.get(token.key);
          const isSaved = saved.has(token.key);
          const key = `word:${token.key}`;
          const active = speech.playing === key;
          return (
            <div className="wb-row" key={token.key}>
              <div className="wb-main"><b>{token.raw}</b><span>{translation ?? '…'}</span></div>
              <button className={`wb-act ${active ? 'speaking' : ''}`} onClick={() => speech.speak(key, token.raw, sourceLang)} title={active ? '停止朗读' : '朗读'} aria-label={active ? '停止朗读' : `朗读 ${token.raw}`}>{active ? '■' : '▶'}</button>
              {onAdd && (
                <button className="wb-act" onClick={() => void add(token)} disabled={isSaved || !translation} title={isSaved ? '已在单词本' : '加入单词本'} aria-label={isSaved ? '已在单词本' : `加入单词本 ${token.raw}`}>
                  {isSaved ? '✓' : '＋'}
                </button>
              )}
            </div>
          );
        })}
      </div>
      {error && <div className="wb-error">{error}<button onClick={() => setRetry((n) => n + 1)}>重试</button></div>}
    </div>
  );
}
