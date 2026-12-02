export interface WordToken {
  raw: string;
  key: string;
}

export const WORD_PAGE_SIZE = 20;
export const WORD_MAX = 200;

const EN_STOPWORDS = new Set(
  (
    'a an the and or but if then than that this these those there here ' +
    'of to in on at by for from with without about into over after before ' +
    'is are was were be been being am do does did done have has had having ' +
    'i you he she it we they me him her us them my your his its our their ' +
    'as so not no nor too very can could should would will shall may might must ' +
    'just also only own same such what which who whom whose when where why how ' +
    'up down out off again further once all any both each few more most other some'
  ).split(/\s+/),
);

const ZH_STOPCHARS = new Set('的了和是在我你他她它们这那有就也很与及或而被把让给对从到为以于中上下'.split(''));

function wordLocale(lang: string, text: string): string {
  const value = (lang || 'auto').toLowerCase();
  if (value.startsWith('zh')) return 'zh';
  if (value.startsWith('ja')) return 'ja';
  if (value.startsWith('ko')) return 'ko';
  if (value.startsWith('en')) return 'en';
  const han = (text.match(/[\u4e00-\u9fff]/g) ?? []).length;
  const latin = (text.match(/[a-zA-Z]/g) ?? []).length;
  return han > latin ? 'zh' : 'en';
}

export function extractWords(text: string, lang = 'auto'): WordToken[] {
  const locale = wordLocale(lang, text);
  const seen = new Set<string>();
  const out: WordToken[] = [];
  const add = (raw: string) => {
    const clean = raw.replace(/^['’]+|['’]+$/g, '').trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    if (locale === 'zh') {
      if (clean.length === 1 && ZH_STOPCHARS.has(clean)) return;
      if (!/[\u4e00-\u9fff]/.test(clean)) return;
    } else {
      if (!/[a-zA-Z\u00c0-\u024f]/.test(clean)) return;
      if (EN_STOPWORDS.has(key)) return;
      // Avoid two-letter fragments left by a partial selection ("Re" from
      // "Read"), while keeping real short words/acronyms.
      if (clean.length < 3 && !/^[A-Z]{2,}$/.test(clean) && !/^(go|up|us|ai|ok)$/i.test(clean)) return;
    }
    seen.add(key);
    out.push({ raw: clean, key });
  };

  const Segmenter = (Intl as unknown as {
    Segmenter?: new (locales?: string, options?: { granularity: 'word' }) => {
      segment(input: string): Iterable<{ segment: string; isWordLike?: boolean }>;
    };
  }).Segmenter;

  if (Segmenter) {
    for (const part of new Segmenter(locale, { granularity: 'word' }).segment(text)) {
      if (part.isWordLike === false) continue;
      add(part.segment);
      if (out.length >= WORD_MAX) break;
    }
  } else {
    for (const part of text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []) {
      add(part);
      if (out.length >= WORD_MAX) break;
    }
  }
  return out;
}

export function wordPageCount(tokens: WordToken[]): number {
  return Math.max(1, Math.ceil(tokens.length / WORD_PAGE_SIZE));
}

export function wordPage(tokens: WordToken[], page: number): WordToken[] {
  const start = page * WORD_PAGE_SIZE;
  return tokens.slice(start, start + WORD_PAGE_SIZE);
}
