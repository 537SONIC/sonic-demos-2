// 中文換行修正（首頁、作品索引、3D 校園共用）。
// 2026-10-18：瀏覽器預設會在任兩個漢字之間換行，標題常被斷成「研究與實｜務並進」。
// 做法：用瀏覽器內建的 Intl.Segmenter 把中文切成詞，只在詞與詞之間插入 <wbr>，
// 並把頁面設成 word-break: keep-all（漢字之間不再任意換行）；過長的詞仍可在必要時斷開，不會撐破版面。
// 不支援 Intl.Segmenter 的舊瀏覽器維持原本行為。動態載入的內容（作品、Blog 卡片）由 MutationObserver 補處理。
(() => {
  if (typeof Intl === 'undefined' || typeof Intl.Segmenter !== 'function') return;
  const segmenter = new Intl.Segmenter('zh-Hant', { granularity: 'word' });
  const CJK = /[㐀-鿿豈-﫿]/;
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'CODE', 'PRE', 'KBD', 'SAMP', 'SVG', 'CANVAS', 'IFRAME', 'NOSCRIPT', 'TITLE']);
  // 不可拆開的專有名詞與常用詞（分詞器偶爾會切開）
  const KEEP = [
    '吳相勳', '吳相勲', '元智大學', '終身教育部', '管理學院', '國立臺灣大學', '臺灣大學', '獨立董事', '副教授', '教授',
    '策略管理', '組織理論', '商業模式', '數位轉型', '管理教育', '個案教學', '行動學習', '企業訓練', '企業顧問', '生成式',
    '知識庫', '私有知識庫', '教學實踐', '影響力', '實務', '並進', '研究與實務', '工作坊', '作品索引', '課程頁', '短片',
  ];
  const done = new WeakSet();

  function protectedRanges(text) {
    const ranges = [];
    KEEP.forEach((term) => {
      let index = text.indexOf(term);
      while (index !== -1) {
        ranges.push([index, index + term.length]);
        index = text.indexOf(term, index + 1);
      }
    });
    return ranges;
  }

  function processText(node) {
    if (done.has(node)) return;
    done.add(node);
    const text = node.nodeValue;
    if (!text || text.length < 2 || !CJK.test(text)) return;
    const parent = node.parentElement;
    if (!parent || SKIP.has(parent.tagName) || parent.closest('[data-cjk-wrap="off"], [contenteditable="true"], .cjk-nowrap')) return;
    const keep = protectedRanges(text);
    const breaks = [];
    for (const { index } of segmenter.segment(text)) {
      if (index === 0) continue;
      if (!CJK.test(text[index - 1]) || !CJK.test(text[index])) continue;
      if (keep.some(([start, end]) => index > start && index < end)) continue;
      breaks.push(index);
    }
    if (!breaks.length) return;
    const fragment = document.createDocumentFragment();
    let last = 0;
    breaks.forEach((at) => {
      const piece = document.createTextNode(text.slice(last, at));
      done.add(piece);
      fragment.append(piece, document.createElement('wbr'));
      last = at;
    });
    const tail = document.createTextNode(text.slice(last));
    done.add(tail);
    fragment.append(tail);
    node.replaceWith(fragment);
  }

  function processTree(root) {
    if (!root) return;
    if (root.nodeType === Node.TEXT_NODE) { processText(root); return; }
    if (root.nodeType !== Node.ELEMENT_NODE || SKIP.has(root.tagName)) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(processText);
  }

  const style = document.createElement('style');
  style.textContent = 'html.cjk-wrap body{word-break:keep-all;overflow-wrap:anywhere;line-break:strict}html.cjk-wrap .cjk-nowrap{white-space:nowrap}';
  document.head.append(style);
  document.documentElement.classList.add('cjk-wrap');

  const pending = new Set();
  let scheduled = false;
  function flush() {
    scheduled = false;
    pending.forEach(processTree);
    pending.clear();
  }
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === 'characterData') pending.add(mutation.target);
      mutation.addedNodes.forEach((node) => pending.add(node));
    });
    if (!scheduled && pending.size) {
      scheduled = true;
      requestAnimationFrame(flush);
    }
  });

  function start() {
    processTree(document.body);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
