/*
 * 基本情報（FE）追加パック④：学ぶ（図・新しい項目）とシラバス対応表
 * - 既存の項目に「図で理解する」を追加し、シラバスの中分類のうち項目がなかった分野（ハードウェア、応用数学、
 *   ヒューマンインタフェース、マルチメディア、システム企画、技術戦略、ビジネスインダストリなど）の項目を追加
 * - 既存の問題の解説にも図を追加
 * - syllabus：IPA の基本情報技術者試験シラバスの23の中分類 ＋ 科目B。学ぶ画面の「シラバス対応表」で問題数を集計する
 */
(function () {
  'use strict';
  const P = (window.EXAM_PACKS || []).find(p => p.id === 'fe');
  const F = window.FIG;
  if (!P || !F) return;
  const C = F.C;

  const theme = (id) => P.themes.find(t => t.id === id);
  const sec = (themeId, title) => {
    const t = theme(themeId);
    const s = t && t.sections.find(x => x.title === title);
    if (!s) console.warn('学ぶの項目が見つかりません:', themeId, title);
    return s || {};
  };
  const insertAfter = (themeId, afterTitle, ...sections) => {
    const t = theme(themeId);
    if (!t) return;
    const i = afterTitle ? t.sections.findIndex(x => x.title === afterTitle) : t.sections.length - 1;
    t.sections.splice(i < 0 ? t.sections.length : i + 1, 0, ...sections);
  };
  const Q = (id) => P.questions.find(q => q.id === id) || { explanation: {} };

  /* ================================================================
   * 図
   * ================================================================ */
  const figComplement = F.table({
    cols: ['手順', '8ビットの2進数'],
    rows: [['＋5', '0000 0101'], ['① ビットを反転する', '1111 1010'], ['② 1を加える → −5', '1111 1011'], ['検算：＋5 と足す', '1 0000 0000（9ビット目を捨てると0）']],
    hl: [{ r: 2 }], mono: false
  });
  const figTruth = F.table({
    title: '論理演算の真理値表',
    cols: ['A', 'B', 'A AND B', 'A OR B', 'A XOR B', 'A NAND B', 'A NOR B'],
    rows: [[0, 0, 0, 0, 0, 1, 1], [0, 1, 0, 1, 1, 1, 0], [1, 0, 0, 1, 1, 1, 0], [1, 1, 1, 1, 0, 0, 0]]
  });
  const figParity = F.table({
    title: '偶数パリティの例（1の個数を偶数にする）',
    cols: ['データ（7ビット）', '1の個数', 'パリティビット', '送るデータ（8ビット）'],
    rows: [['101 1011', '5（奇数）', '1', '1011 0111'], ['110 0011', '4（偶数）', '0', '1100 0110']],
    mono: false
  });
  const figStackQueue = F.combine([
    { label: 'スタック（後入れ先出し）', svg: F.cells({ values: ['1', '3', '4'], vertical: true, pointers: [{ i: 2, text: '最後に入れた4から出る' }], hl: [2] }) },
    { label: 'キュー（先入れ先出し）', svg: F.cells({ values: ['1', '3', '4'], noIndex: true, hl: [0], pointers: [{ i: 0, text: '先頭（最初に出る）' }, { i: 2, text: '末尾（ここに入る）' }] }) }
  ]);
  const figList = (() => {
    const vals = ['A', 'B', 'C'];
    let b = F.text(28, 57, '先頭', { size: 12, weight: 700 }) + F.line(48, 57, 68, 57);
    vals.forEach((v, i) => {
      const x = 70 + i * 120;
      b += F.box(x, 40, 50, 34, v, { rx: 0, fill: C.blue }) + F.box(x + 50, 40, 32, 34, i < vals.length - 1 ? '●' : '／', { rx: 0 });
      if (i < vals.length - 1) b += F.line(x + 66, 57, x + 118, 57);
      b += F.text(x + 25, 88, 'データ', { size: 10.5, fill: C.muted }) + F.text(x + 66, 88, '次', { size: 10.5, fill: C.muted });
    });
    b += F.text(210, 16, '単方向リスト：各要素が「次の要素への参照（ポインタ）」を持つ', { size: 12 });
    return F.svg(420, 100, b);
  })();
  const figBinSearch = F.cells({ label: 'data', values: [3, 8, 12, 17, 25, 31, 40], hl: [3], pointers: [{ i: 0, text: 'low' }, { i: 3, text: 'mid' }, { i: 6, text: 'high' }] });
  const figHeap = F.tree({ label: 9, children: [{ label: 7, children: [{ label: 3 }, { label: 5 }] }, { label: 8, children: [{ label: 6 }, { label: 4 }] }] }, { caption: '配列 {9, 7, 8, 3, 5, 6, 4}：要素番号 i の子は 2i と 2i＋1、親は i÷2 の商' });
  const figMemory = (() => {
    const items = [['レジスタ', 110], ['キャッシュメモリ（SRAM）', 200], ['主記憶（DRAM）', 260], ['SSD・HDD（補助記憶）', 320]];
    let b = '';
    items.forEach(([label, w], i) => { b += F.box(200 - w / 2, 12 + i * 44, w, 36, label, { fill: [C.red, C.amber, C.blue, C.green][i] }); });
    b += F.line(390, 168, 390, 18) + F.text(398, 26, '高速・小容量・高価', { anchor: 'start', size: 12 }) + F.text(398, 160, '低速・大容量・安価', { anchor: 'start', size: 12 });
    return F.svg(530, 190, b);
  })();
  const figRaid = F.combine([
    { label: 'RAID1（ミラーリング）', svg: F.table({ cols: ['ディスク1', 'ディスク2'], rows: [['A', 'A'], ['B', 'B'], ['C', 'C']] }) },
    { label: 'RAID5（パリティ分散）', svg: F.table({ cols: ['ディスク1', 'ディスク2', 'ディスク3'], rows: [['A1', 'A2', 'P(A)'], ['B1', 'P(B)', 'B2'], ['P(C)', 'C1', 'C2']], hl: [{ r: 0, c: 2, fill: C.purple }, { r: 1, c: 1, fill: C.purple }, { r: 2, c: 0, fill: C.purple }] }) }
  ]);
  const figAvail = (() => {
    let b = F.text(130, 14, '直列：すべてが動く必要がある', { weight: 700, size: 12 });
    b += F.poly([[10, 60], [40, 60]]) + F.box(40, 42, 70, 36, 'A：0.9') + F.poly([[110, 60], [150, 60]]) + F.box(150, 42, 70, 36, 'B：0.9') + F.poly([[220, 60], [250, 60]]);
    b += F.text(130, 100, '0.9 × 0.9 ＝ 0.81', { size: 12.5, fill: C.blueS, weight: 700 });
    const o = 300;
    b += F.text(o + 105, 14, '並列：どちらか1台が動けばよい', { weight: 700, size: 12 });
    b += F.poly([[o, 60], [o + 30, 60]]) + F.poly([[o + 30, 38], [o + 30, 82]]) + F.poly([[o + 30, 38], [o + 60, 38]]) + F.poly([[o + 30, 82], [o + 60, 82]]);
    b += F.box(o + 60, 24, 80, 28, 'A：0.9') + F.box(o + 60, 68, 80, 28, 'B：0.9');
    b += F.poly([[o + 140, 38], [o + 170, 38]]) + F.poly([[o + 140, 82], [o + 170, 82]]) + F.poly([[o + 170, 38], [o + 170, 82]]) + F.poly([[o + 170, 60], [o + 200, 60]]);
    b += F.text(o + 100, 116, '1 −（1 − 0.9）×（1 − 0.9）＝ 0.99', { size: 12.5, fill: C.blueS, weight: 700 });
    return F.svg(520, 130, b);
  })();
  const figProcess = F.graph({
    w: 440, h: 170,
    nodes: [{ id: 'r', x: 70, y: 100, w: 100, label: '実行可能' }, { id: 'x', x: 220, y: 100, w: 80, label: '実行', fill: C.blue }, { id: 'w', x: 370, y: 100, w: 80, label: '待ち' }],
    edges: [
      { from: 'r', to: 'x', label: 'ディスパッチ', curve: -26 }, { from: 'x', to: 'r', label: 'タイムスライス\n終了', curve: -26 },
      { from: 'x', to: 'w', label: '入出力要求' }, { from: 'w', to: 'r', label: '入出力完了', curve: -96 }
    ]
  });
  const figGates = (() => {
    const types = [['AND', '論理積', 'どちらも1なら1'], ['OR', '論理和', 'どちらかが1なら1'], ['NOT', '否定', '0と1を反転'], ['NAND', '否定論理積', 'ANDの結果を反転'], ['NOR', '否定論理和', 'ORの結果を反転'], ['XOR', '排他的論理和', '異なれば1']];
    let b = '';
    types.forEach(([t, name, desc], i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = 14 + col * 280, y = 14 + row * 64;
      b += F.gate(t, x, y).svg + F.text(x + 76, y + 12, `${t}（${name}）`, { anchor: 'start', size: 12.5, weight: 700 }) + F.text(x + 76, y + 30, desc, { anchor: 'start', size: 12, fill: C.muted });
    });
    b += F.text(280, 206, '出力側の小さな丸（○）は「否定」を表す', { size: 11.5, fill: C.muted });
    return F.svg(560, 216, b);
  })();
  const figAutomaton = F.graph({
    w: 360, h: 160,
    nodes: [{ id: 's0', x: 120, y: 100, shape: 'circle', r: 24, label: 'S0' }, { id: 's1', x: 280, y: 100, shape: 'circle', r: 24, label: 'S1', double: true, fill: C.blue }],
    edges: [{ from: 's0', to: 's1', label: '1', curve: -26 }, { from: 's1', to: 's0', label: '1', curve: -26 }, { from: 's0', to: 's0', label: '0' }, { from: 's1', to: 's1', label: '0' }],
    extra: F.line(30, 100, 94, 100) + F.text(46, 86, '開始', { size: 11 }) + F.text(200, 150, '「1の個数が奇数」の入力を受理する（◎＝受理状態）', { size: 11, fill: C.muted })
  });
  const figEr = F.graph({
    w: 560, h: 96,
    nodes: [{ id: 'c', x: 70, y: 48, w: 100, label: '顧客' }, { id: 'o', x: 280, y: 48, w: 100, label: '注文' }, { id: 'p', x: 490, y: 48, w: 100, label: '商品' }],
    edges: [{ from: 'c', to: 'o', label: '1対多' }, { from: 'p', to: 'o', label: '1対多' }],
    extra: F.text(280, 88, '矢印の先が「多」の側。1人の顧客は複数の注文をし、1つの商品は複数の注文に含まれる', { size: 11, fill: C.muted })
  });
  const figRelOps = F.combine([
    { label: '選択（行を取り出す）', svg: F.table({ cols: ['番号', '氏名', '部署'], rows: [['1', '佐藤', '営業'], ['2', '鈴木', '開発'], ['3', '高橋', '営業']], hl: [{ r: 0 }, { r: 2 }] }) },
    { label: '射影（列を取り出す）', svg: F.table({ cols: ['番号', '氏名', '部署'], rows: [['1', '佐藤', '営業'], ['2', '鈴木', '開発'], ['3', '高橋', '営業']], hl: [{ r: 0, c: 1 }, { r: 1, c: 1 }, { r: 2, c: 1 }] }) }
  ]);
  const figRecovery = (() => {
    const X = (t) => 40 + t * 46;
    let b = F.line(X(0), 150, X(10), 150) + F.text(X(10) + 6, 150, '時間', { anchor: 'start', size: 11, fill: C.muted });
    const bars = [['T1', 0.5, 3, 'コミット済み → 何もしない', C.green], ['T2', 2.5, 6.5, 'チェックポイント後にコミット → ロールフォワード', C.blue], ['T3', 5.5, 8, '障害時に未完了 → ロールバック', C.red]];
    bars.forEach(([n, s, e, label, fill], i) => {
      const y = 22 + i * 40;
      b += F.text(22, y + 10, n, { weight: 700 }) + F.rect(X(s), y, X(e) - X(s), 20, { rx: 3, fill }) + F.text(X(s) + 4, y + 30, label, { anchor: 'start', size: 11 });
    });
    b += `<line x1="${X(4)}" y1="12" x2="${X(4)}" y2="150" stroke="${C.purpleS}" stroke-width="2" stroke-dasharray="5 4"/>` + F.text(X(4), 166, 'チェックポイント', { size: 11, fill: C.purpleS, weight: 700 });
    b += `<line x1="${X(8)}" y1="12" x2="${X(8)}" y2="150" stroke="${C.redS}" stroke-width="2"/>` + F.text(X(8), 166, '障害発生', { size: 11, fill: C.redS, weight: 700 });
    return F.svg(560, 178, b);
  })();
  const figOsi = F.table({
    title: 'OSI参照モデルと TCP/IP',
    cols: ['層', 'OSI参照モデル', '役割', '主な機器・プロトコル'],
    rows: [
      ['7', 'アプリケーション層', 'アプリ固有の通信', 'HTTP、SMTP、POP3、IMAP4、DNS、FTP'],
      ['6', 'プレゼンテーション層', 'データの表現形式', '（TCP/IPでは7層にまとめる）'],
      ['5', 'セッション層', '通信の開始・終了', '（同上）'],
      ['4', 'トランスポート層', '端末間の信頼性', 'TCP、UDP（ポート番号）'],
      ['3', 'ネットワーク層', '経路選択・中継', 'IP、ルータ、L3スイッチ'],
      ['2', 'データリンク層', '隣接機器との通信', 'イーサネット、L2スイッチ、ブリッジ（MACアドレス）'],
      ['1', '物理層', '電気信号の伝送', 'リピータ、ケーブル']
    ],
    align: [null, null, 'left', 'left'], size: 12
  });
  const figCrypto = F.graph({
    w: 540, h: 110,
    nodes: [{ id: 'p1', x: 60, y: 60, w: 90, label: '平文', fill: C.green }, { id: 'c', x: 270, y: 60, w: 90, label: '暗号文', fill: C.amber }, { id: 'p2', x: 480, y: 60, w: 90, label: '平文', fill: C.green }],
    edges: [{ from: 'p1', to: 'c', label: '暗号化\n受信者の公開鍵', lo: [0, -6] }, { from: 'c', to: 'p2', label: '復号\n受信者の秘密鍵', lo: [0, -6] }],
    extra: F.text(60, 18, '送信者', { weight: 700 }) + F.text(480, 18, '受信者', { weight: 700 })
  });
  const figSignature = F.graph({
    w: 560, h: 214,
    nodes: [
      { id: 'm', x: 75, y: 40, w: 110, label: 'メッセージ' }, { id: 'h', x: 280, y: 40, w: 100, label: 'ハッシュ値' }, { id: 's', x: 470, y: 40, w: 110, label: 'デジタル署名', fill: C.amber },
      { id: 'hb', x: 75, y: 170, w: 110, label: 'ハッシュ値B' }, { id: 'ha', x: 470, y: 170, w: 110, label: 'ハッシュ値A' }, { id: 'cmp', x: 280, y: 170, w: 130, label: '一致すれば\n改ざんなし・本人', fill: C.green, h: 46 }
    ],
    edges: [
      { from: 'm', to: 'h', label: 'ハッシュ関数' }, { from: 'h', to: 's', label: '送信者の秘密鍵' },
      { from: 'm', to: 'hb', label: '（受信者）ハッシュ関数', lo: [0, 0] }, { from: 's', to: 'ha', label: '（受信者）送信者の公開鍵', lo: [0, 0] },
      { from: 'hb', to: 'cmp', label: '比較' }, { from: 'ha', to: 'cmp', label: '比較' }
    ]
  });
  const figDmz = F.graph({
    w: 560, h: 236,
    before: F.rect(300, 8, 250, 96, { dashed: true, fill: C.amber, stroke: C.amberS }) + F.text(312, 22, 'DMZ（公開サーバを置く）', { size: 12, weight: 700, anchor: 'start' })
      + F.rect(300, 128, 250, 100, { dashed: true, fill: C.green, stroke: C.greenS }) + F.text(312, 142, '社内ネットワーク（守るもの）', { size: 12, weight: 700, anchor: 'start' }),
    nodes: [
      { id: 'net', x: 70, y: 116, w: 110, label: 'インターネット', fill: C.fill }, { id: 'fw', x: 210, y: 116, w: 90, label: 'ファイア\nウォール', fill: C.red },
      { id: 'w', x: 365, y: 62, w: 90, label: 'Web' }, { id: 'm', x: 480, y: 62, w: 90, label: 'メール' },
      { id: 'pc', x: 365, y: 184, w: 90, label: '社員のPC' }, { id: 'db', x: 480, y: 184, w: 90, label: '社内DB' }
    ],
    edges: [{ from: 'net', to: 'fw', nohead: true }, { from: 'fw', to: 'w', label: '許可（HTTPS）', lo: [-10, -4] }, { from: 'fw', to: 'pc', nohead: true, label: '外部からは拒否', red: true, lo: [-12, 6] }]
  });
  const figVModel = F.graph({
    w: 700, h: 270,
    nodes: [
      { id: 'r', x: 70, y: 30, w: 120, label: '要件定義' }, { id: 'e', x: 135, y: 85, w: 120, label: '外部設計' }, { id: 'i', x: 200, y: 140, w: 120, label: '内部設計' },
      { id: 'pd', x: 265, y: 195, w: 120, label: 'プログラム設計' }, { id: 'pg', x: 350, y: 248, w: 130, label: 'プログラミング', fill: C.amber },
      { id: 'ut', x: 435, y: 195, w: 120, label: '単体テスト', fill: C.blue }, { id: 'it', x: 500, y: 140, w: 120, label: '結合テスト', fill: C.blue },
      { id: 'st', x: 565, y: 85, w: 120, label: 'システムテスト', fill: C.blue }, { id: 'ot', x: 630, y: 30, w: 120, label: '運用テスト', fill: C.blue }
    ],
    edges: [
      { from: 'r', to: 'e' }, { from: 'e', to: 'i' }, { from: 'i', to: 'pd' }, { from: 'pd', to: 'pg' }, { from: 'pg', to: 'ut' }, { from: 'ut', to: 'it' }, { from: 'it', to: 'st' }, { from: 'st', to: 'ot' },
      { from: 'ot', to: 'r', dashed: true, label: '検証' }, { from: 'st', to: 'e', dashed: true, label: '検証' }, { from: 'it', to: 'i', dashed: true, label: '検証' },
      { from: 'ut', to: 'pd', dashed: true, label: '検証' }
    ]
  });
  const figArrowStudy = F.graph({
    w: 470, h: 210,
    nodes: [
      { id: '1', x: 40, y: 105, shape: 'circle', r: 18, label: '1' }, { id: '2', x: 175, y: 40, shape: 'circle', r: 18, label: '2' },
      { id: '3', x: 175, y: 170, shape: 'circle', r: 18, label: '3', fill: C.red }, { id: '4', x: 310, y: 105, shape: 'circle', r: 18, label: '4', fill: C.red },
      { id: '5', x: 430, y: 105, shape: 'circle', r: 18, label: '5', fill: C.red }
    ],
    edges: [
      { from: '1', to: '2', label: 'A：3日' }, { from: '1', to: '3', label: 'B：6日', red: true }, { from: '2', to: '4', label: 'C：4日' },
      { from: '3', to: '4', label: 'D：2日', red: true }, { from: '4', to: '5', label: 'E：3日', red: true }
    ],
    extra: F.text(235, 202, '赤：クリティカルパス B → D → E ＝ 11日（A → C → E は10日なので1日の余裕がある）', { size: 11, fill: C.redS })
  });
  const figEvm = F.chart({
    w: 540, h: 250, title: 'EVM：4か月目の時点（単位：万円）',
    labels: ['1月', '2月', '3月', '4月', '5月', '6月'], yMax: 100, ticks: 5,
    lines: [
      { values: [10, 25, 45, 65, 85, 100], color: C.muted, dashed: true, label: 'PV（計画）', labelDy: -10 },
      { values: [10, 22, 38, 52, null, null], color: C.blueS, label: 'EV（出来高）', labelDy: 14, labelDx: 70 },
      { values: [12, 27, 45, 60, null, null], color: C.redS, label: 'AC（実コスト）', labelDy: -12, labelDx: 76 }
    ]
  });
  const figBackup = F.table({
    title: '日曜にフル、月〜水に差分／増分を取得した場合',
    cols: ['方式', '日', '月', '火', '水', '水曜分の復元に必要なもの'],
    rows: [
      ['フル', '全体', '', '', '', ''],
      ['差分', '', '月の変更', '月〜火の変更', '月〜水の変更', '日のフル ＋ 水の差分'],
      ['増分', '', '月の変更', '火の変更', '水の変更', '日のフル ＋ 月・火・水の増分']
    ],
    firstColHead: true, size: 12, hl: [{ r: 1, c: 4, fill: C.blue }, { r: 2, c: 2, fill: C.green }, { r: 2, c: 3, fill: C.green }, { r: 2, c: 4, fill: C.green }]
  });
  const figSwot = F.quadrant({
    title: 'SWOT分析', cells: [['強み（S）\n自社の技術力', '弱み（W）\n営業人員の不足'], ['機会（O）\n競合の撤退', '脅威（T）\n新規参入']],
    fills: [[C.blue, C.amber], [C.green, C.red]], yLabel: '内部外部', yAxis: ['外部', '内部'], xLabel: 'プラス要因 ／ マイナス要因', cw: 160, ch: 70
  });
  const figPpm = F.quadrant({
    title: 'PPM', cells: [['花形\n（投資が必要）', '問題児\n（育てるか撤退か）'], ['金のなる木\n（資金を生む）', '負け犬\n（撤退を検討）']],
    yLabel: '市場成長率', xLabel: '市場占有率（シェア）', xAxis: ['高', '低'], yAxis: ['低', '高'], cw: 160, ch: 70
  });
  const figPareto = F.chart({
    w: 520, h: 250, title: 'パレート図（不良の原因別件数）',
    labels: ['原因A', '原因B', '原因C', '原因D', 'その他'], bars: [50, 25, 12, 8, 5], yMax: 50, ticks: 5, y2Max: 100, y2Unit: '%',
    lines: [{ values: [50, 75, 87, 95, 100], axis: 'right', label: '累積比率', color: C.amberS }]
  });
  const figControl = F.chart({
    w: 520, h: 230, title: '管理図（点が管理限界線の外に出たら異常を疑う）',
    labels: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], yMin: 40, yMax: 60, ticks: 4,
    lines: [{ values: [50, 52, 49, 51, 48, 53, 58, 50, 49, 51], color: C.blueS, outIdx: [6] }],
    hlines: [{ y: 56, label: 'UCL' }, { y: 50, label: 'CL', color: C.greenS, dashed: false }, { y: 44, label: 'LCL' }]
  });
  const figHype = F.chart({
    w: 540, h: 220, title: 'ハイプサイクル',
    labels: ['黎明期', '', '過度な期待', '', '幻滅期', '', '啓蒙期', '', '安定期'], yMax: 100, ticks: 4,
    lines: [{ values: [5, 30, 90, 55, 20, 25, 40, 48, 52], color: C.purpleS }], xTitle: '時間 →', yTitle: '期待度'
  });
  const figBiz = F.table({
    cols: ['略語', '名称', 'ひとことで'],
    rows: [
      ['ERP', '企業資源計画', '会計・人事・生産・販売など企業内の基幹業務を統合管理'],
      ['SCM', 'サプライチェーンマネジメント', '調達〜生産〜物流〜販売を企業の枠を超えて最適化'],
      ['CRM', '顧客関係管理', '顧客情報を一元管理し、長期的な関係を築く'],
      ['SFA', '営業支援システム', '商談・訪問などの営業活動を記録・効率化'],
      ['POS', '販売時点情報管理', 'レジで売上を記録し、売れ筋の分析に使う'],
      ['RFID', '無線ICタグ', '電波で非接触・一括読取り。物流・在庫管理']
    ],
    align: [null, 'left', 'left'], size: 12
  });
  const figMedia = F.table({
    cols: ['種類', '可逆圧縮（完全に元に戻る）', '非可逆圧縮（一部の情報を捨てる）'],
    rows: [['静止画', 'PNG、GIF', 'JPEG'], ['音声', 'FLAC など', 'MP3、AAC'], ['動画', '—', 'MPEG-2、MPEG-4（H.264 など）'], ['汎用', 'ZIP', '—']],
    firstColHead: true
  });
  const figIncident = F.graph({
    w: 640, h: 90,
    nodes: [
      { id: 'a', x: 62, y: 45, w: 108, label: '検知・報告', fill: C.amber }, { id: 'b', x: 190, y: 45, w: 116, label: '初動対応\n切離し・証拠保全', fill: C.red, h: 46 },
      { id: 'c', x: 322, y: 45, w: 104, label: '調査・分析' }, { id: 'd', x: 448, y: 45, w: 108, label: '封じ込め\n・復旧', h: 46 },
      { id: 'e', x: 580, y: 45, w: 110, label: '再発防止\n・報告', fill: C.green, h: 46 }
    ],
    edges: [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'c', to: 'd' }, { from: 'd', to: 'e' }]
  });
  const figPlan = F.gantt({
    maxT: 8, unit: 44, tickStart: 1, tickCenter: true,
    tasks: [
      { label: '②テクノロジ（基礎理論・コンピュータ）', start: 0, len: 2 },
      { label: '③テクノロジ（技術要素・開発）', start: 2, len: 2 },
      { label: '④マネジメント ⑤ストラテジ', start: 4, len: 2 },
      { label: '⑥科目B アルゴリズム（毎日1〜2問）', start: 0, len: 7, fill: C.amber, stroke: C.amberS },
      { label: '⑦科目B セキュリティ', start: 3, len: 3, fill: C.amber, stroke: C.amberS },
      { label: '総復習・時間を計って通し演習', start: 6, len: 2, fill: C.green, stroke: C.greenS }
    ]
  });
  const figBubble = F.table({
    title: 'バブルソート1回目の走査（{5, 3, 8, 1, 4}）',
    cols: ['j', '比較', '配列の状態'],
    rows: [['1', '5 ＞ 3 → 交換', '{3, 5, 8, 1, 4}'], ['2', '5 ＞ 8 ではない', '{3, 5, 8, 1, 4}'], ['3', '8 ＞ 1 → 交換', '{3, 5, 1, 8, 4}'], ['4', '8 ＞ 4 → 交換', '{3, 5, 1, 4, 8}']],
    hl: [{ r: 3, c: 2 }]
  });
  const figLru = F.table({
    title: 'LRU のページ置換（ページ枠3）',
    cols: ['参照', '1', '2', '3', '1', '4', '2', '5'],
    rows: [['枠1', '1', '1', '1', '1', '1', '1', '5'], ['枠2', '', '2', '2', '2', '4', '4', '4'], ['枠3', '', '', '3', '3', '3', '2', '2'], ['フォールト', '○', '○', '○', '', '○', '○', '○']],
    firstColHead: true, hl: [{ r: 3, c: 1 }, { r: 3, c: 2 }, { r: 3, c: 3 }, { r: 3, c: 5 }, { r: 3, c: 6 }, { r: 3, c: 7 }]
  });
  const figPrepend = (() => {
    let b = '';
    const row = (y, title, vals, newFirst) => {
      let s = F.text(10, y + 17, title, { anchor: 'start', size: 12, weight: 700 });
      vals.forEach((v, i) => {
        const x = 150 + i * 100;
        s += F.box(x, y, 42, 34, v, { rx: 0, fill: i === 0 && newFirst ? C.amber : C.blue }) + F.box(x + 42, y, 26, 34, i < vals.length - 1 ? '●' : '／', { rx: 0 });
        if (i < vals.length - 1) s += F.line(x + 55, y + 17, x + 98, y + 17);
      });
      return s;
    };
    b += row(10, '① e.next ← listHead', ['新', 'A', 'B'], true);
    b += row(64, '② listHead ← e', ['新', 'A', 'B'], true) + F.text(118, 81, '先頭→', { size: 11, fill: C.blueS });
    return F.svg(460, 110, b);
  })();

  /* ================================================================
   * ① 試験の全体像：問題構成・学習計画を更新
   * ================================================================ */
  Object.assign(sec('fe-overview', 'このアプリの問題構成（本番1回分）'), {
    title: 'このアプリの問題構成と網羅範囲',
    summary: '科目A 133問・科目B 42問の合計175問。IPA のシラバスにある23の中分類すべてに問題があり、学ぶの下の「シラバス対応表」で区分ごとの問題数と正答率を確認できる。',
    points: [
      '科目A（133問）：テクノロジ系86・マネジメント系14・ストラテジ系33。本番の出題比率（テクノロジ系 約7割）に近い配分',
      '科目B（42問）：アルゴリズムとプログラミング34問、情報セキュリティ8問。出題設定の「科目B（すべて）」でまとめて解ける',
      '本番1回分の練習：科目Aは「該当すべて・ランダム・20問」×3回で60問を90分、科目Bは20問を100分を目安に',
      'シラバス対応表の「解く」ボタンで、苦手な中分類だけを集中して解ける',
      '図が必要な問題（論理回路・アローダイアグラム・E-R図・ネットワーク構成・管理図など）は図付きで出題し、解説でも図を使っている'
    ],
    pitfall: '本番はシラバスの非常に多くの用語から毎回出題される。このアプリで全分野の「考え方」を固めたら、IPA が公開している過去の公開問題・サンプル問題を解いて、問題文の長さと選択肢の多さに慣れておく。'
  });
  insertAfter('fe-overview', 'おすすめの学習順序', {
    title: '合格までの学習プラン（8週間の例）',
    summary: '科目Aの範囲を2週間ずつ一周しながら、科目Bのアルゴリズムは初日から毎日少しずつ続ける。最後の2週間は時間を計って通しで解く。',
    points: [
      '1日の目安：学ぶを1項目読む → 同じ分野の問題を5〜10問 → 科目Bを1〜2問',
      '週末：その週に間違えた問題（要復習・直近で不正解）を解き直す',
      '6週目以降：振り返るの「苦手な論点」とシラバス対応表で、正答率60%未満の区分を集中的に復習する',
      '試験の1週間前：計算問題（基数・稼働率・伝送時間・損益分岐点・EVM・アローダイアグラム）を一通り解き直す'
    ],
    figure: figPlan, figureCaption: '8週間の学習スケジュールの例（横軸は週）',
    pitfall: '科目Bは短期間の詰め込みでは伸びにくい。早い時期から毎日少しずつトレースの練習を続けた人ほど安定して得点できる。'
  }, {
    title: '試験当日の時間配分',
    summary: '科目Aは1問あたり1分半、科目Bは1問あたり5分が目安。迷った問題に時間をかけすぎない。',
    points: [
      '科目A（60問・90分）：知っている問題は30秒で解き、計算問題に時間を回す。わからない問題も必ずどれかを選んで先へ進む',
      '科目B（20問・100分）：最初にざっと全体を見て、短い問題・得意な形式から解く',
      '見直しの時間を5〜10分残す。計算問題とトレースの問題を優先して見直す'
    ],
    pitfall: 'CBT方式では、後で見直したい問題に印を付ける機能がある。迷った問題は印を付けて先に進み、最後にまとめて考える。'
  });

  /* ================================================================
   * ② テクノロジ系（基礎理論・コンピュータシステム）
   * ================================================================ */
  Object.assign(sec('fe-tech-basic', '基数変換と2の補数'), { figure: figComplement, figureCaption: '−5 を8ビットの2の補数で表す手順' });
  Object.assign(sec('fe-tech-basic', 'シフト演算・論理演算・誤差'), { figure: figTruth, figureCaption: 'AND・OR・XOR・NAND・NOR の真理値表' });
  Object.assign(sec('fe-tech-basic', '誤り検出と符号化'), { figure: figParity, figureCaption: '偶数パリティの付け方' });
  insertAfter('fe-tech-basic', '誤り検出と符号化', {
    title: '応用数学・情報理論（確率・BNF・オートマトン）',
    summary: '確率・統計の基本計算と、文字列の規則を表す BNF、状態の変化を表すオートマトン（状態遷移図）。',
    points: [
      '確率：「場合の数 ÷ 全体の数」。n回中 k回起こる確率は ₙCₖ × pᵏ ×（1 − p）ⁿ⁻ᵏ',
      '期待値：（値 × その確率）の合計。統計では平均・分散・標準偏差（ばらつき）・中央値・最頻値を区別する',
      'BNF：<記号> ::= 定義。「|」は「または」。<数> ::= <数字> | <数><数字> のように再帰で繰返しを表す',
      '有限オートマトン：状態と、入力による遷移で表す。入力を読み終えたときに受理状態にあれば受理',
      '逆ポーランド記法：演算子を後ろに書く（(A＋B)×C → A B ＋ C ×）。スタックで計算できる'
    ],
    figure: figAutomaton, figureCaption: '有限オートマトンの状態遷移図の例',
    pitfall: '状態遷移図の問題は、入力を1文字ずつ表に書いて状態を追う。頭の中だけで追うと、自己ループ（同じ状態に戻る矢印）を見落としやすい。'
  });
  Object.assign(sec('fe-tech-basic', 'アルゴリズムとデータ構造'), {
    figures: [{ svg: figStackQueue, caption: 'スタックとキューの出し入れ' }, { svg: figList, caption: '単方向の連結リスト' }, { svg: figBinSearch, caption: '二分探索：中央（mid）と比べて範囲を半分にする' }]
  });
  Object.assign(sec('fe-tech-basic', 'コンピュータ構成要素'), {
    figures: [{ svg: figMemory, caption: '記憶装置の階層' }, { svg: figRaid, caption: 'RAID1 と RAID5（紫がパリティ）' }]
  });
  sec('fe-tech-basic', 'コンピュータ構成要素').points.push(
    'パイプライン：命令の処理を複数のステージに分け、ずらして重ねて実行する。所要クロック数 ＝ ステージ数 ＋（命令数 − 1）',
    'DRAM：コンデンサで記憶、リフレッシュが必要、主記憶／SRAM：フリップフロップで記憶、高速、キャッシュメモリ'
  );
  Object.assign(sec('fe-tech-basic', 'システム構成要素と信頼性'), { figure: figAvail, figureCaption: '直列と並列の稼働率' });
  sec('fe-tech-basic', 'システム構成要素と信頼性').points.push(
    '3層クライアントサーバ：プレゼンテーション層（画面）・ファンクション層（業務処理）・データ層（DBアクセス）',
    '性能指標：レスポンスタイム（最初の応答までの時間）、ターンアラウンドタイム（結果をすべて受け取るまで）、スループット（単位時間の処理量）'
  );
  Object.assign(sec('fe-tech-basic', 'ソフトウェア（OS）'), { figures: [{ svg: figProcess, caption: 'プロセスの状態遷移' }, { svg: figLru, caption: 'LRU のページ置換の追い方' }] });
  sec('fe-tech-basic', 'ソフトウェア（OS）').points.push(
    'ファイルのパス：絶対パスはルート（/）から、相対パスはカレントディレクトリから。「..」は1つ上',
    'ミドルウェア：OS とアプリの間で共通機能を提供（DBMS・Webサーバなど）',
    'OSS：ソースコードの公開・改変・再配布を認める。GPL は派生物にも同じライセンスを求める（コピーレフト）'
  );
  insertAfter('fe-tech-basic', 'ソフトウェア（OS）', {
    title: 'ハードウェア（論理回路・組込みシステム）',
    summary: '論理回路は AND・OR・NOT の組合せでできている。ゲートの記号と真理値表を覚え、回路図を左から右へ追えるようにする。',
    points: [
      '組合せ回路：出力が現在の入力だけで決まる（半加算器・全加算器・マルチプレクサ）',
      '順序回路：出力が過去の状態にも依存する（フリップフロップ＝1ビットを記憶、カウンタ、レジスタ）',
      '半加算器：和 S ＝ A XOR B、桁上がり C ＝ A AND B',
      'NAND（または NOR）だけで、すべての論理回路を作れる。NAND の入力をまとめると NOT になる',
      '組込みシステム：センサ（物理量→電気信号）→ A/D変換 → マイコン → D/A変換 → アクチュエータ（電気信号→動き）',
      '省電力・リアルタイム性（決められた時間内に必ず応答する）が求められる。RTOS（リアルタイムOS）を使う'
    ],
    figures: [{ svg: figGates, caption: '論理ゲートの記号' }, { svg: figTruth, caption: '真理値表' }],
    pitfall: '回路図の問題は、各ゲートの出力の値を図に書き込みながら追う。否定の丸（○）を見落とすと結果が逆になる。'
  });

  /* ================================================================
   * ③ テクノロジ系（技術要素・開発技術）
   * ================================================================ */
  const t3 = theme('fe-tech-element');
  t3.sections.unshift({
    title: 'ヒューマンインタフェース',
    summary: '使いやすく、だれもが使える画面を設計するための考え方と評価方法。',
    points: [
      'ユーザビリティ：特定の利用者が目的を有効に・効率よく・満足して達成できる度合い（使いやすさ）',
      'アクセシビリティ：高齢者や障害のある人を含め、だれもが利用できる度合い（代替テキスト、色だけに頼らない表示 など）',
      'UI部品：1つだけ選ぶ＝ラジオボタン、複数選べる＝チェックボックス、選択肢が多い＝プルダウン',
      '評価手法：ヒューリスティック評価（専門家が経験則で点検）、思考発話法（利用者に考えを声に出してもらう）、A/Bテスト',
      'ユニバーサルデザイン：はじめから、できるだけ多くの人が使えるように設計する'
    ],
    pitfall: '「使える人の範囲」がアクセシビリティ、「使いやすさの度合い」がユーザビリティ。'
  }, {
    title: 'マルチメディア',
    summary: '画像・音声・動画のデータ量の計算と、圧縮方式の違い。',
    points: [
      '画像のデータ量 ＝ 画素数 × 1画素のビット数 ÷ 8（バイト）。24ビットカラーは1画素3バイト',
      '音声（PCM）のデータ量 ＝ サンプリング周波数 × 量子化ビット数 × チャネル数 × 秒数 ÷ 8',
      'デジタル化の手順：標本化（サンプリング）→ 量子化 → 符号化。サンプリング周波数は元の最高周波数の2倍以上が必要',
      '色：RGB（光の三原色、加法混色、ディスプレイ）／CMY（色材の三原色、減法混色、印刷。実際は黒を加えた CMYK）',
      'VR（仮想現実）、AR（拡張現実：現実の映像に情報を重ねる）'
    ],
    figure: figMedia, figureCaption: '可逆圧縮と非可逆圧縮の代表的な形式',
    pitfall: 'データ量の計算は、ビットとバイト（÷8）、k・M（1,000 か 1,024 か：問題文の指定に従う）の取り違えに注意する。'
  });
  Object.assign(sec('fe-tech-element', 'データベース設計とSQL'), { figures: [{ svg: figEr, caption: 'E-R図の読み方' }, { svg: figRelOps, caption: '選択と射影' }] });
  sec('fe-tech-element', 'データベース設計とSQL').points.push(
    '内部結合（INNER JOIN）は両方の表で一致する行だけ、左外部結合（LEFT OUTER JOIN）は左の表の行をすべて残す',
    'NULL の判定は IS NULL／IS NOT NULL。= NULL では1行も取り出せない'
  );
  Object.assign(sec('fe-tech-element', 'トランザクションと障害回復'), { figure: figRecovery, figureCaption: 'システム障害後の回復：チェックポイント以降にコミットしたものはロールフォワード、未完了のものはロールバック' });
  Object.assign(sec('fe-tech-element', 'ネットワーク'), { figure: figOsi, figureCaption: 'OSI参照モデルの7階層' });
  sec('fe-tech-element', 'ネットワーク').points.push(
    'メール：送信と転送は SMTP、受信は POP3（端末に取り込む）または IMAP4（サーバ上で管理）',
    'ネットワークアドレス ＝ IPアドレス AND サブネットマスク。IPv4 は32ビット、IPv6 は128ビット、MACアドレスは48ビット'
  );
  Object.assign(sec('fe-tech-element', '情報セキュリティ（技術）'), { figures: [{ svg: figCrypto, caption: '公開鍵暗号による暗号化と復号' }, { svg: figSignature, caption: 'デジタル署名の作成と検証' }] });
  sec('fe-tech-element', '情報セキュリティ（技術）').points.push(
    'マルウェア：ウイルス（寄生）、ワーム（自己増殖）、トロイの木馬（偽装）、ランサムウェア（暗号化して身代金）、スパイウェア、ボット',
    'ハッシュ関数：固定長の値を出す一方向関数。改ざん検知・パスワード保存（ソルト付き）・デジタル署名に使う',
    'ファイアウォール（IPアドレス・ポートで制御）、WAF（Webアプリへの攻撃を中身で遮断）、IDS（検知）／IPS（検知して遮断）',
    '生体認証：本人拒否率（FRR）と他人受入率（FAR）はトレードオフ'
  );
  Object.assign(sec('fe-tech-element', '情報セキュリティ（管理）'), { figure: figDmz, figureCaption: 'DMZ を使ったネットワーク構成' });
  sec('fe-tech-element', '情報セキュリティ（管理）').points.push(
    'リスクアセスメント：リスク特定 → リスク分析 → リスク評価。その後にリスク対応を決める',
    '関連法規：不正アクセス禁止法（他人のID・パスワードの無断使用や不正な提供も禁止）、個人情報保護法、サイバーセキュリティ基本法',
    'インシデント対応：検知・報告 → 初動（切り離し・証拠保全）→ 調査 → 封じ込め・復旧 → 再発防止。CSIRT が組織の対応窓口'
  );
  Object.assign(sec('fe-tech-element', '開発技術'), { title: 'システム開発技術', figure: figVModel, figureCaption: 'V字モデル：設計工程と、それを検証するテスト工程の対応' });
  sec('fe-tech-element', 'システム開発技術').points.push(
    '要件：機能要件（何をするか）と非機能要件（性能・信頼性・セキュリティなど、どれくらいの品質でするか）',
    'UML：クラス図（構造）、ユースケース図（機能の範囲）、シーケンス図（メッセージの時系列）、アクティビティ図（処理の流れ）、ステートマシン図（状態遷移）',
    'スタブ（下位モジュールの代わり）とドライバ（上位モジュールの代わり）で単体テストを行う',
    'レビュー：インスペクション（モデレータ主導の公式なレビュー）、ウォークスルー（作成者が主導）'
  );
  insertAfter('fe-tech-element', 'システム開発技術', {
    title: 'ソフトウェア開発管理技術',
    summary: '開発をどんな進め方（プロセス・手法）で行うか。従来型とアジャイル型の違いが中心。',
    points: [
      'ウォーターフォール：工程を順に1回ずつ進める。要件が固まっている大規模開発向き',
      'スパイラル：設計・開発・評価を繰り返して完成度を高める／プロトタイピング：試作品で要件を確認する',
      'アジャイル：短い期間（スプリント・イテレーション）で動くソフトウェアを作り、変化に対応する',
      'スクラム：プロダクトオーナー（優先順位を決める）、スクラムマスター（進め方を支援）、開発者',
      'XP の実践：ペアプログラミング、テスト駆動開発（先にテストを書く）、リファクタリング、継続的インテグレーション',
      '共通フレーム：開発・取引の作業項目と用語をそろえる「共通の物差し」／CMMI：開発組織のプロセスの成熟度モデル'
    ],
    pitfall: 'アジャイルは「計画しない」ことではない。短い周期で計画と振り返りを繰り返すことで、変化に対応する。'
  });

  /* ================================================================
   * ④ マネジメント系
   * ================================================================ */
  Object.assign(sec('fe-mgmt', 'プロジェクトマネジメント'), { figures: [{ svg: figArrowStudy, caption: 'アローダイアグラムとクリティカルパス' }, { svg: figEvm, caption: 'EVM：EV が PV より下＝遅れ、AC が EV より上＝コスト超過' }] });
  sec('fe-mgmt', 'プロジェクトマネジメント').points.push(
    'ダミー作業（破線の矢印）：所要時間0で、作業の順序関係だけを表す。合流点では最も遅い経路の時刻をとる',
    '工数（人月）＝ 人数 × 期間。スケジュール短縮：クラッシング（要員の追加）、ファストトラッキング（作業の並行化）',
    'ステークホルダ：プロジェクトに利害関係を持つ人や組織。早い段階で特定し、期待と影響を管理する'
  );
  Object.assign(sec('fe-mgmt', 'サービスマネジメント'), { figure: figBackup, figureCaption: '差分バックアップと増分バックアップ' });
  sec('fe-mgmt', 'サービスマネジメント').points.push(
    'サービスデスク：利用者からの問合せの単一窓口（SPOC）。解決できないものはエスカレーションする',
    'ファシリティマネジメント：建物・電源・空調などの設備の管理。UPS（停電時の一時給電）、自家発電装置、免震・耐火、入退室管理'
  );

  /* ================================================================
   * ⑤ ストラテジ系
   * ================================================================ */
  Object.assign(sec('fe-strategy', '企業活動と会計'), { figures: [{ svg: figPareto, caption: 'パレート図（ABC分析に使う）' }, { svg: figControl, caption: '管理図' }] });
  sec('fe-strategy', '企業活動と会計').points.push(
    '組織形態：職能別組織、事業部制組織、マトリックス組織（職能と事業の2つの指揮命令系統）、カンパニー制',
    '発注点 ＝ 1日の平均使用量 × 調達期間 ＋ 安全在庫',
    'QC七つ道具：パレート図、特性要因図、ヒストグラム、散布図、管理図、チェックシート、層別',
    '管理図の管理限界線は工程のばらつきから計算した線で、規格値（合否の基準）とは別物'
  );
  Object.assign(sec('fe-strategy', '経営戦略とマーケティング'), { figures: [{ svg: figSwot, caption: 'SWOT分析' }, { svg: figPpm, caption: 'PPM' }] });
  sec('fe-strategy', '経営戦略とマーケティング').points.push(
    'コアコンピタンス：他社に真似できない自社の中核的な能力',
    'ポーターの3つの基本戦略：コストリーダーシップ・差別化・集中（多角化はアンゾフの成長マトリクス）'
  );
  sec('fe-strategy', '法務').points.push(
    '著作権は創作と同時に発生（登録不要）。プログラムは保護されるが、アルゴリズム（解法）・プログラム言語・規約は保護の対象外',
    '労働基準法：法定労働時間を超えて働かせるには36協定の締結と届出が必要。雇用形態にかかわらず適用される',
    '標準化：ISO 9001（品質）、ISO 14001（環境）、ISO/IEC 27001（情報セキュリティ）、ISO/IEC 20000-1（ITサービス）'
  );
  sec('fe-strategy', 'システム戦略').points.push(
    'EA（エンタープライズアーキテクチャ）：業務とシステムをビジネス・データ・アプリケーション・テクノロジの4体系で整理し、全体最適を図る',
    'SOA：業務機能をサービスとして部品化し、組み合わせてシステムを作る'
  );
  insertAfter('fe-strategy', 'システム戦略', {
    title: 'システム企画（要件定義・調達・投資評価）',
    summary: 'システムを作る前に、何のために何を作るかを決め、適切なベンダから調達し、投資に見合うかを評価する。',
    points: [
      '要件定義：利用者の要求を明らかにし、業務要件・機能要件・非機能要件として定義して合意する',
      '調達：RFI（情報提供依頼）→ RFP（提案依頼書）→ 提案の評価・選定 → 契約。評価基準は事前に決めておく',
      '投資評価：ROI ＝ 利益 ÷ 投資額、回収期間法（何年で投資額を回収できるか）、NPV（将来の収入を現在の価値に割り引いて比べる）',
      '契約形態：請負（成果物の完成に責任）、準委任（作業の遂行に責任。成果物の完成義務はない）'
    ],
    pitfall: '要件があいまいなまま調達すると、提案の比較ができず、契約後に追加費用やトラブルが発生する。'
  }, {
    title: '技術戦略マネジメント',
    summary: '技術をどう事業に結び付けるかを考える分野。技術の普及のパターンを表す用語が多い。',
    points: [
      'MOT（技術経営）：技術を事業の成果につなげるための経営',
      '技術ロードマップ：技術の将来の進展を時間軸で表したもの',
      'イノベーションのジレンマ：優良企業が既存顧客向けの改良に集中し、破壊的イノベーションへの対応が遅れる',
      'キャズム：新製品が初期採用者から一般の多数派に広がる間にある溝',
      'ハイプサイクル：新技術への期待度の推移（黎明期 → 過度な期待 → 幻滅期 → 啓蒙期 → 安定期）',
      'デファクトスタンダード：市場競争の結果として事実上の標準になった規格／オープンイノベーション：社外の技術も取り入れる'
    ],
    figure: figHype, figureCaption: 'ハイプサイクル',
    pitfall: '「キャズム（普及の溝）」と「ハイプサイクル（期待度の推移）」は、どちらも普及に関する用語なので混同しやすい。'
  }, {
    title: 'ビジネスインダストリ',
    summary: '業種ごとの代表的な情報システムと、電子商取引・IoT の用語。',
    points: [
      'ERP・SCM・CRM・SFA の違いは「範囲」と「対象」で区別する（下の表）',
      '電子商取引：B to B（企業間）、B to C（企業と消費者）、C to C（消費者間）。ロングテール、オムニチャネル、フリーミアム',
      'IoT：エッジコンピューティング（機器の近くで処理）、LPWA（省電力・広域の無線通信）、デジタルツイン',
      'RFID（電波で非接触読取り）、POS（販売時点の売上記録）、GPS',
      'フィンテック、キャッシュレス決済、シェアリングエコノミーなど、ITを活用した新しいビジネスモデル'
    ],
    figure: figBiz, figureCaption: '業務システムの略語',
    pitfall: 'SCM は取引先を含む「企業間」、ERP は「企業内」の統合。範囲の違いがよく問われる。'
  });

  /* ================================================================
   * ⑥⑦ 科目B
   * ================================================================ */
  Object.assign(sec('fe-b-algo', 'トレース表の書き方'), { figure: figBubble, figureCaption: 'トレース表の例（バブルソートの1回目の走査）' });
  Object.assign(sec('fe-b-algo', '頻出アルゴリズム（探索・整列・数値）'), { figure: figBinSearch, figureCaption: '二分探索の low・mid・high' });
  Object.assign(sec('fe-b-algo', '頻出アルゴリズム（データ構造・再帰）'), { figures: [{ svg: figList, caption: '連結リスト' }, { svg: figPrepend, caption: '先頭に追加するときは「つないでから切り替える」' }, { svg: figHeap, caption: '配列で表した2分木（ヒープ）' }] });
  insertAfter('fe-b-algo', '頻出アルゴリズム（データ構造・再帰）', {
    title: 'クラスとオブジェクトの読み方',
    summary: '科目Bでは、クラスの説明（表）とプログラムを組み合わせた問題が出る。「変数がどのインスタンスを指しているか」を追うのが鍵。',
    points: [
      'クラス名(引数) でコンストラクタを呼び、インスタンスを生成する（例：ListElement(5)）',
      '変数.メンバ名 でメンバ変数を参照し、変数.メソッド名(引数) でメソッドを呼ぶ',
      'b ← a は「a が指すインスタンスを b も指す」（参照の代入）。インスタンスは複製されない',
      '未定義の値：まだ何も指していない状態。連結リストの最後や、2分木の子がない場所を表す',
      'ハッシュ表・キュー（リングバッファ）・グラフ（隣接行列）・2分探索木なども、クラスや配列で表して出題される'
    ],
    pitfall: '参照の代入を「コピー」と思い込むと、片方を変更したときにもう片方も変わることを見落とす。変数からインスタンスへの矢印を図に描いて追う。'
  });
  Object.assign(sec('fe-b-sec', '頻出の場面と定番の対策'), { figure: figIncident, figureCaption: 'インシデント対応の流れ' });
  sec('fe-b-sec', '頻出の場面と定番の対策').points.push(
    'ログ分析：同じアクセス元から「../」を含むリクエスト → ディレクトリトラバーサル。応答コード200は成功の可能性',
    'クラウドの共有設定：「リンクを知っている全員」は誤送信で漏えいする。既定を「指定した相手のみ」にし、定期点検',
    'ビジネスメール詐欺：振込先の変更依頼は、メール以外の登録済みの連絡先で確認する'
  );

  /* ================================================================
   * 既存の問題の解説に図を追加
   * ================================================================ */
  Q('fex-005').explanation.figure = F.cells({ label: '最後の状態', values: ['1'], vertical: true, pointers: [{ i: 0, text: '2, 4, 3 の順に取り出した後に残る' }] });
  Q('fex-011').explanation.figure = (() => {
    let b = F.poly([[10, 60], [40, 60]]) + F.poly([[40, 34], [40, 86]]) + F.poly([[40, 34], [70, 34]]) + F.poly([[40, 86], [70, 86]]);
    b += F.box(70, 20, 80, 28, 'A：0.9') + F.box(70, 72, 80, 28, 'A：0.9');
    b += F.poly([[150, 34], [180, 34]]) + F.poly([[150, 86], [180, 86]]) + F.poly([[180, 34], [180, 86]]) + F.poly([[180, 60], [220, 60]]);
    b += F.box(220, 46, 80, 28, 'B：0.9') + F.poly([[300, 60], [330, 60]]);
    b += F.text(110, 116, '並列部分 0.99', { size: 12, fill: C.blueS, weight: 700 }) + F.text(260, 116, '× 0.9 ＝ 0.891', { size: 12, fill: C.blueS, weight: 700 });
    return F.svg(340, 128, b);
  })();
  Q('fex-013').explanation.figure = figLru;
  Q('fex-021').explanation.figure = figSignature;
  Q('fex-027').explanation.figure = F.graph({
    w: 420, h: 170,
    nodes: [{ id: 's', x: 30, y: 85, shape: 'circle', r: 14, label: '' }, { id: 'a', x: 130, y: 35, label: 'A：3日' }, { id: 'b', x: 130, y: 135, label: 'B：5日', fill: C.red }, { id: 'c', x: 250, y: 35, label: 'C：4日' }, { id: 'd', x: 250, y: 135, label: 'D：3日', fill: C.red }, { id: 'e', x: 370, y: 85, label: 'E：3日', fill: C.red }],
    edges: [{ from: 's', to: 'a' }, { from: 's', to: 'b', red: true }, { from: 'a', to: 'c' }, { from: 'b', to: 'd', red: true }, { from: 'c', to: 'e' }, { from: 'd', to: 'e', red: true }]
  });
  Q('fex-031').explanation.figure = figBackup;
  Q('fex-035').explanation.figure = figSwot;
  Q('fex-036').explanation.figure = figPpm;
  Q('fex-046').explanation.figure = (() => {
    let b = '';
    const xs = [20, 150, 280];
    ['A', 'B', 'C'].forEach((v, i) => { b += F.box(xs[i], 50, 50, 34, v, { rx: 0, fill: i === 1 ? C.red : C.blue }) + F.box(xs[i] + 50, 50, 30, 34, '●', { rx: 0 }); });
    b += `<path d="M85,60 C150,22 230,22 280,56" fill="none" stroke="${C.blueS}" stroke-width="1.8" marker-end="url(#ah)"/>` + F.text(182, 12, 'A のポインタを C に付け替える', { size: 11.5, fill: C.blueS, weight: 700 });
    b += F.line(215, 67, 278, 67, { dashed: true }) + F.text(175, 102, 'B はたどれなくなる＝削除', { size: 11.5, fill: C.redS });
    return F.svg(380, 114, b);
  })();
  Q('fex-063').explanation.figure = figBubble;
  Q('fex-068').explanation.figure = figPrepend;
  Q('fex-075').explanation.figure = figHeap;
  Q('fex-018').explanation.figure = F.table({
    cols: ['', 'ネットワーク部（26ビット）', 'ホスト部（6ビット）'],
    rows: [['192.168.10.0/26', '11000000.10101000.00001010.00', '000000 〜 111111'], ['使えるアドレス', '', '2⁶ − 2 ＝ 62 個（全0・全1を除く）']],
    firstColHead: true, mono: false, size: 12
  });

  /* ================================================================
   * シラバス対応表（IPA 基本情報技術者試験シラバスの中分類 ＋ 科目B）
   * ================================================================ */
  P.syllabus = [
    { field: 'テクノロジ系', major: '基礎理論', middle: '基礎理論', topics: '基数・論理演算・誤差・確率統計・BNF・オートマトン・符号化' },
    { field: 'テクノロジ系', major: '基礎理論', middle: 'アルゴリズムとプログラミング', topics: 'データ構造・探索・整列・計算量・プログラミング' },
    { field: 'テクノロジ系', major: 'コンピュータシステム', middle: 'コンピュータ構成要素', topics: 'CPU・パイプライン・メモリ・キャッシュ・割込み・RAID' },
    { field: 'テクノロジ系', major: 'コンピュータシステム', middle: 'システム構成要素', topics: '稼働率・信頼性設計・クライアントサーバ・仮想化・性能' },
    { field: 'テクノロジ系', major: 'コンピュータシステム', middle: 'ソフトウェア', topics: 'OS・プロセス・仮想記憶・ファイル・ミドルウェア・OSS' },
    { field: 'テクノロジ系', major: 'コンピュータシステム', middle: 'ハードウェア', topics: '論理回路・半加算器・フリップフロップ・組込み' },
    { field: 'テクノロジ系', major: '技術要素', middle: 'ヒューマンインタフェース', topics: 'ユーザビリティ・アクセシビリティ・UI部品・評価手法' },
    { field: 'テクノロジ系', major: '技術要素', middle: 'マルチメディア', topics: '画像・音声のデータ量・圧縮・色' },
    { field: 'テクノロジ系', major: '技術要素', middle: 'データベース', topics: '正規化・E-R図・SQL・トランザクション・障害回復' },
    { field: 'テクノロジ系', major: '技術要素', middle: 'ネットワーク', topics: 'OSI・IPアドレス・プロトコル・伝送時間' },
    { field: 'テクノロジ系', major: '技術要素', middle: 'セキュリティ', topics: '暗号・認証・PKI・攻撃手法・マルウェア・対策・法規' },
    { field: 'テクノロジ系', major: '開発技術', middle: 'システム開発技術', topics: '要件・設計・UML・テスト・レビュー' },
    { field: 'テクノロジ系', major: '開発技術', middle: 'ソフトウェア開発管理技術', topics: '開発モデル・アジャイル・スクラム・共通フレーム' },
    { field: 'マネジメント系', major: 'プロジェクトマネジメント', middle: 'プロジェクトマネジメント', topics: '日程・見積り・EVM・工数' },
    { field: 'マネジメント系', major: 'サービスマネジメント', middle: 'サービスマネジメント', topics: 'ITIL・SLA・サービスデスク・バックアップ・ファシリティ' },
    { field: 'マネジメント系', major: 'サービスマネジメント', middle: 'システム監査', topics: '監査人の独立性・監査手順・内部統制' },
    { field: 'ストラテジ系', major: 'システム戦略', middle: 'システム戦略', topics: 'EA・SOA・BPR・クラウド' },
    { field: 'ストラテジ系', major: 'システム戦略', middle: 'システム企画', topics: '要件定義・RFP・投資評価' },
    { field: 'ストラテジ系', major: '経営戦略', middle: '経営戦略マネジメント', topics: 'SWOT・PPM・競争戦略・マーケティング' },
    { field: 'ストラテジ系', major: '経営戦略', middle: '技術戦略マネジメント', topics: 'イノベーション・技術ロードマップ・ハイプサイクル' },
    { field: 'ストラテジ系', major: '経営戦略', middle: 'ビジネスインダストリ', topics: 'SCM・ERP・EC・IoT・RFID' },
    { field: 'ストラテジ系', major: '企業と法務', middle: '企業活動', topics: '会計・組織・在庫管理・QC七つ道具' },
    { field: 'ストラテジ系', major: '企業と法務', middle: '法務', topics: '知的財産権・契約・個人情報・労働法・標準化' },
    { field: '科目B', major: '科目B', middle: 'アルゴリズムとプログラミング', category: '科目B・アルゴリズムとプログラミング', topics: '疑似言語のトレース・空欄補充（16問／本番20問中）' },
    { field: '科目B', major: '科目B', middle: '情報セキュリティ', category: '科目B・情報セキュリティ', topics: '事例問題（4問／本番20問中）' }
  ];
})();
