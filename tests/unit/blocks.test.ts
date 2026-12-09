// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { collectBlocks } from '../../src/core/segment/collector';
import { clearBlocks, renderBlock } from '../../src/core/render/blocks';

describe('block rendering', () => {
  it('inserts a sibling block in blend mode and can be removed', () => {
    document.documentElement.innerHTML = '<body><p id="a">Hello</p></body>';
    const { blocks } = collectBlocks();
    renderBlock(blocks[0]!, '你好', 'blend');
    expect(document.querySelector('.tf-block')?.textContent).toBe('你好');
    expect(document.getElementById('a')?.nextElementSibling?.className).toBe('tf-block');
    expect(clearBlocks()).toBeGreaterThan(0);
    expect(document.querySelector('.tf-block')).toBeNull();
  });

  it('restores inline markup after replace mode', () => {
    document.documentElement.innerHTML = '<body><p id="a">Read <a href="/x"><strong>this</strong></a> now.</p></body>';
    const { blocks } = collectBlocks();
    renderBlock(blocks[0]!, '现在读这个。', 'replace');
    expect(document.getElementById('a')?.textContent).toBe('现在读这个。');
    clearBlocks();
    expect(document.querySelector('#a a')?.getAttribute('href')).toBe('/x');
    expect(document.querySelector('#a strong')?.textContent).toBe('this');
  });

  it('renders list translations inside the list item', () => {
    document.documentElement.innerHTML = '<body><ul><li id="i">Read the original.</li></ul></body>';
    const { blocks } = collectBlocks();
    renderBlock(blocks[0]!, '阅读原文。', 'blend');
    expect(document.querySelector('#i .tf-block')?.textContent).toBe('阅读原文。');
  });

  it('keeps table cell translations inside the cell', () => {
    document.documentElement.innerHTML = '<body><table><tbody><tr><td id="c">Hello</td></tr></tbody></table></body>';
    const { blocks } = collectBlocks();
    expect(blocks.length).toBeGreaterThan(0);
    renderBlock(blocks[0]!, '你好', 'card');
    expect(document.querySelector('#c .tf-block')?.textContent).toBe('你好');
    expect(document.querySelectorAll('#c .tf-block').length).toBe(1);
  });

  it('makes mask blocks keyboard/click revealable', () => {
    document.documentElement.innerHTML = '<body><p id="a">Hello</p></body>';
    const { blocks } = collectBlocks();
    renderBlock(blocks[0]!, '你好', 'mask');
    const block = document.querySelector('.tf-block') as HTMLElement;
    expect(block.tabIndex).toBe(0);
    expect(block.getAttribute('role')).toBe('button');
    block.click();
    expect(block.classList.contains('is-revealed')).toBe(true);
  });

  it('replaces text and restores it', () => {
    document.documentElement.innerHTML = '<body><p id="a">Hello</p></body>';
    const { blocks } = collectBlocks();
    renderBlock(blocks[0]!, '你好', 'replace');
    expect(document.getElementById('a')?.textContent).toBe('你好');
    clearBlocks();
    expect(document.getElementById('a')?.textContent).toBe('Hello');
  });
});
