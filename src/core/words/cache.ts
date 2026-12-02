const KEY = 'tf:wordcache:v1';
const TTL = 30 * 86400000;
const MAX_ENTRIES = 3000;

interface CacheEntry {
  text: string;
  at: number;
}

type Cache = Record<string, CacheEntry>;

function cacheKey(provider: string, from: string, to: string, word: string): string {
  return `${provider}|${from}|${to}|${word.toLowerCase()}`;
}

export async function getWordCache(
  provider: string,
  from: string,
  to: string,
  words: string[],
): Promise<Map<string, string>> {
  const stored = (await chrome.storage.local.get(KEY))[KEY] as Cache | undefined;
  const out = new Map<string, string>();
  if (!stored) return out;
  const now = Date.now();
  for (const word of words) {
    const hit = stored[cacheKey(provider, from, to, word)];
    if (hit && now - hit.at < TTL) out.set(word, hit.text);
  }
  return out;
}

export async function putWordCache(
  provider: string,
  from: string,
  to: string,
  pairs: { word: string; text: string }[],
): Promise<void> {
  if (!pairs.length) return;
  const stored = ((await chrome.storage.local.get(KEY))[KEY] as Cache | undefined) ?? {};
  const now = Date.now();
  for (const pair of pairs) {
    stored[cacheKey(provider, from, to, pair.word)] = { text: pair.text, at: now };
  }
  const entries = Object.entries(stored)
    .filter(([, entry]) => now - entry.at < TTL)
    .sort((a, b) => b[1].at - a[1].at)
    .slice(0, MAX_ENTRIES);
  await chrome.storage.local.set({ [KEY]: Object.fromEntries(entries) });
}
