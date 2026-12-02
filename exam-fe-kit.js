/*
 * 基本情報（FE）追加問題の作成用ヘルパー（window.FEKIT）
 * - 追加パック（exam-fe-a4.js 以降）は、正解の選択肢を「先頭」に書く。
 *   FEKIT が問題番号から決まる位置に正解を移すので、正解位置は1〜4番に均等に分かれる（解説は選択肢の文言で書くこと）
 * - 使い方：const A = FEKIT.maker('テクノロジ系');
 *           A(176, '基礎理論', '基礎', '問題文', ['正解', '誤り1', '誤り2', '誤り3'], ['結論', '詳細', 'ひっかけ'], { figure, code, exFig })
 */
(function () {
  'use strict';
  const PATTERN = [2, 0, 3, 1, 1, 3, 0, 2];
  function place(num, choices) {
    const t = PATTERN[num % PATTERN.length] % choices.length;
    const c = choices.slice();
    [c[0], c[t]] = [c[t], c[0]];
    return { choices: c, answerIndex: t };
  }
  function maker(category) {
    const isB = category.startsWith('科目B');
    return function (num, sub, difficulty, question, choices, ex, extra) {
      const p = place(num, choices);
      const q = {
        id: 'fex-' + String(num).padStart(3, '0'),
        category, feDomain: isB ? 'テクノロジ系' : category,
        sourceType: isB ? 'FE演習（科目B風）' : 'FE演習（オリジナル）',
        subCategory: sub, difficulty, question,
        choices: p.choices, answerIndex: p.answerIndex,
        explanation: { conclusion: ex[0], detail: ex[1], incident: ex[2] }
      };
      if (extra) {
        if (extra.exFig) q.explanation.figure = extra.exFig;
        for (const k of ['figure', 'figureAlt', 'code', 'codeLang']) if (extra[k]) q[k] = extra[k];
        if (extra.code && !extra.codeLang) q.codeLang = 'pseudo';
      }
      return q;
    };
  }
  function pack() { return (window.EXAM_PACKS || []).find(p => p.id === 'fe'); }
  window.FEKIT = { place, maker, pack };
})();
