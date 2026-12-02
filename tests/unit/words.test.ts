import { describe, expect, it } from 'vitest';
import { extractWords, wordPage, wordPageCount, WORD_PAGE_SIZE } from '../../src/core/words';

describe('word extraction', () => {
  it('filters stopwords, punctuation and duplicates', () => {
    const words = extractWords('The quick brown fox jumps over the lazy dog. The fox!', 'en');
    expect(words.map((w) => w.key)).toEqual(['quick', 'brown', 'fox', 'jumps', 'lazy', 'dog']);
  });

  it('keeps CJK words and filters common characters', () => {
    const words = extractWords('这是一个测试句子的翻译。', 'zh');
    expect(words.length).toBeGreaterThan(0);
    expect(words.map((w) => w.raw).join('')).not.toContain('的');
  });

  it('paginates twenty words per page', () => {
    const tokens = Array.from({ length: 45 }, (_, i) => ({ raw: `word${i}`, key: `word${i}` }));
    expect(WORD_PAGE_SIZE).toBe(20);
    expect(wordPageCount(tokens)).toBe(3);
    expect(wordPage(tokens, 1)).toHaveLength(20);
    expect(wordPage(tokens, 2)).toHaveLength(5);
  });
});
