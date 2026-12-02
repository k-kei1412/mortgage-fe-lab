/*
 * 基本情報（FE）追加パック③：科目B の追加問題（fex-154〜175）
 * - アルゴリズムとプログラミング 18問：クラス、ハッシュ表、リングバッファ（キュー）、文字列、併合、選択ソート、
 *   再帰（べき乗・組合せ）、ビット演算、グラフの幅優先探索、素因数分解、動的計画法、番兵、ランレングス、
 *   2分探索木の探索、括弧の深さ、エラトステネスのふるい、計算量
 * - 情報セキュリティ 4問：ログ分析、クラウドの共有設定、ランサムウェアとバックアップ、ビジネスメール詐欺
 * - 疑似言語の答えは、同じ処理を実行して検算済み
 */
(function () {
  'use strict';
  const P = (window.EXAM_PACKS || []).find(p => p.id === 'fe');
  const F = window.FIG;
  if (!P || !F) return;
  const C = F.C;
  const SRC = 'FE演習（科目B風）';
  const A = (o) => Object.assign({ category: '科目B・アルゴリズムとプログラミング', feDomain: 'テクノロジ系', sourceType: SRC, codeLang: 'pseudo' }, o);
  const SEC = (o) => Object.assign({ category: '科目B・情報セキュリティ', feDomain: 'テクノロジ系', sourceType: SRC }, o);

  /* ---------- 図 ---------- */
  const figAccount = F.table({
    title: 'クラス Account の説明',
    cols: ['メンバ', '説明'],
    rows: [
      ['balance', '整数型のメンバ変数。口座の残高'],
      ['Account(整数型: b)', 'コンストラクタ。balance に b を設定したインスタンスを生成する'],
      ['deposit(整数型: x)', 'balance に x を加える'],
      ['withdraw(整数型: x)', 'x が balance より大きければ何もせず 0 を返す。\nそうでなければ balance から x を引き、x を返す']
    ],
    align: ['left', 'left']
  });
  const figHashAfter = F.cells({ label: 'table', values: ['空', '空', '空', '10', '17', '24', '5'], hl: [3, 4, 5, 6], pointers: [{ i: 3, text: 'k mod 7 ＋ 1 ＝ 4' }] });
  const figRing = F.cells({ label: 'q', values: [6, 7, 3, 4, 5], hl: [2], pointers: [{ i: 2, text: 'head・tail' }] });
  const figBfs = F.graph({
    w: 380, h: 170,
    nodes: [
      { id: '1', x: 40, y: 85, shape: 'circle', r: 18, label: '1', fill: C.blue },
      { id: '2', x: 140, y: 35, shape: 'circle', r: 18, label: '2' },
      { id: '3', x: 140, y: 135, shape: 'circle', r: 18, label: '3' },
      { id: '4', x: 240, y: 85, shape: 'circle', r: 18, label: '4' },
      { id: '5', x: 340, y: 85, shape: 'circle', r: 18, label: '5' }
    ],
    edges: [{ from: '1', to: '2', nohead: true }, { from: '1', to: '3', nohead: true }, { from: '2', to: '4', nohead: true }, { from: '3', to: '4', nohead: true }, { from: '4', to: '5', nohead: true }]
  });
  const figBst = F.tree({ label: 50, children: [{ label: 30, children: [{ label: 20 }, { label: 40 }] }, { label: 70, children: [{ label: 60 }, null] }] });
  const figBstPath = F.tree({ label: 50, fill: C.amber, children: [{ label: 30, children: [{ label: 20 }, { label: 40 }] }, { label: 70, fill: C.amber, children: [{ label: 60, fill: C.amber }, null] }] }, { caption: '65 を探して 50 → 70 → 60 と3つの節を調べ、60 の右が空なので終了' });
  const figLog = F.table({
    title: 'Webサーバのアクセスログ（抜粋）',
    cols: ['時刻', 'アクセス元', 'リクエスト', '応答'],
    rows: [
      ['10:02:11', '203.0.113.5', 'GET /download?file=report2024.pdf', '200'],
      ['10:02:15', '203.0.113.5', 'GET /download?file=../config/db.ini', '200'],
      ['10:02:16', '203.0.113.5', 'GET /download?file=../../../etc/passwd', '200'],
      ['10:02:20', '203.0.113.5', 'GET /download?file=../../../etc/shadow', '403']
    ],
    align: [null, null, 'left', null], mono: true, size: 12
  });

  P.questions.push(
    A({
      id: 'fex-154', subCategory: 'クラス', difficulty: '応用',
      question: '図のクラス Account を使って次のプログラムを実行した。実行後の a.balance の値と変数 r の値の組合せとして正しいものはどれか。ここで、b ← a は、a が参照しているインスタンスへの参照を b に代入する（インスタンスは複製しない）。',
      figure: figAccount, figureAlt: 'クラスAccountのメンバ。balance（残高）、コンストラクタ、deposit、withdraw。',
      code: `Account: a ← Account(100)
Account: b ← a
b.deposit(50)
Account: c ← Account(30)
c.deposit(20)
整数型: r ← a.withdraw(200)`,
      choices: ['150、0', '100、0', '150、200', '−50、200'], answerIndex: 0,
      explanation: {
        conclusion: 'a と b は同じインスタンスを指すので、b.deposit(50) で a.balance も 150 になる。withdraw(200) は残高150より大きいので何もせず 0 を返す。',
        detail: 'トレース：\n・a ← Account(100)：インスタンスX（balance＝100）を生成し、a が X を参照\n・b ← a：b も X を参照（同じもの）\n・b.deposit(50)：X.balance ＝ 150\n・c ← Account(30)、c.deposit(20)：別のインスタンスY（balance＝50）。X には影響しない\n・a.withdraw(200)：200 ＞ 150 なので 0 を返す。X.balance は 150 のまま',
        incident: '参照の代入（b ← a）を「コピー」と思い込むと、a.balance を 100 と誤答する。科目Bのクラスの問題では、変数がどのインスタンスを指しているかを図に描いて追う。'
      }
    }),
    A({
      id: 'fex-155', subCategory: 'ハッシュ', difficulty: '標準',
      question: '手続 add は、要素数7の配列 table にキー k を格納する。格納位置はハッシュ関数「k mod 7 ＋ 1」で決め、その位置が空き（−1）でなければ、次の位置（最後の次は先頭）を順に調べる。add(10)、add(17)、add(24)、add(5) の順に呼び出したとき、5 が格納される要素番号はどれか。',
      code: `大域: 整数型の配列: table ← {−1, −1, −1, −1, −1, −1, −1}    /* −1 は空き */

○add(整数型: k)
  整数型: i ← (k mod 7) + 1
  while (table[i] が −1 と等しくない)
    i ← (i mod 7) + 1
  endwhile
  table[i] ← k`,
      choices: ['5', '6', '7', '1'], answerIndex: 2,
      explanation: {
        conclusion: '10・17・24 はいずれもハッシュ値が4で衝突し、4・5・6番に入る。5 のハッシュ値は6だが埋まっているので、次の7番に入る。',
        detail: '・add(10)：10 mod 7 ＝ 3 → i ＝ 4（空き）→ table[4] ＝ 10\n・add(17)：17 mod 7 ＝ 3 → 4（使用中）→ 5 → table[5] ＝ 17\n・add(24)：24 mod 7 ＝ 3 → 4 → 5 → 6 → table[6] ＝ 24\n・add(5)：5 mod 7 ＝ 5 → i ＝ 6（使用中）→ 7 → table[7] ＝ 5\n(i mod 7) + 1 は、i ＝ 7 のとき 1 に戻る（先頭に巻き戻る）ための式。',
        incident: '衝突が続くと、空きを探す回数が増えて性能が落ちる（オープンアドレス法の弱点）。表を十分に大きくするか、同じ位置にリストでつなぐチェイン法を使う。',
        figure: figHashAfter
      }
    }),
    A({
      id: 'fex-156', subCategory: 'キュー', difficulty: '標準',
      question: '要素数5の配列 q を、末尾の次は先頭に戻るリングバッファとして使うキューがある。次の順に操作したとき、操作後の配列 q の内容はどれか。\n\nenqueue(1), enqueue(2), enqueue(3), enqueue(4), dequeue(), dequeue(), enqueue(5), enqueue(6), enqueue(7)',
      code: `大域: 整数型の配列: q ← {0, 0, 0, 0, 0}
大域: 整数型: head ← 1    /* 次に取り出す位置 */
大域: 整数型: tail ← 1    /* 次に格納する位置 */

○enqueue(整数型: v)
  q[tail] ← v
  tail ← (tail mod 5) + 1

○整数型: dequeue()
  整数型: v ← q[head]
  head ← (head mod 5) + 1
  return v`,
      choices: ['{1, 2, 3, 4, 5}', '{3, 4, 5, 6, 7}', '{6, 7, 3, 4, 5}', '{6, 7, 0, 4, 5}'], answerIndex: 2,
      explanation: {
        conclusion: '取り出しても配列の値は消えず、head が進むだけ。5 は5番目、6・7 は先頭に戻って1・2番目に入り {6, 7, 3, 4, 5} になる。',
        detail: '・enqueue(1)〜(4)：q ＝ {1,2,3,4,0}、tail ＝ 5\n・dequeue() × 2：1 と 2 を取り出し、head ＝ 3（配列の値はそのまま）\n・enqueue(5)：q[5] ＝ 5、tail ＝ (5 mod 5) ＋ 1 ＝ 1\n・enqueue(6)：q[1] ＝ 6、tail ＝ 2\n・enqueue(7)：q[2] ＝ 7、tail ＝ 3\nキューの中身は先頭（head＝3）から 3, 4, 5, 6, 7 の順。{3,4,5,6,7} は「キューの論理的な順序」で、配列の並びではない。',
        incident: 'リングバッファは、取り出すたびに要素をずらさなくて済むので効率が良い。ただし head と tail が同じ位置になったとき、空か満杯かを区別する工夫（要素数を数えるなど）が必要。',
        figure: figRing
      }
    }),
    A({
      id: 'fex-157', subCategory: '文字列', difficulty: '基礎',
      question: '関数 isPalindrome は、文字列 s が前から読んでも後ろから読んでも同じ（回文）なら true を返す。ア に入れる字句として適切なものはどれか。',
      code: `○論理型: isPalindrome(文字列型: s)
  整数型: i ← 1
  整数型: j ← s の文字数
  while (i < j)
    if (s の i 文字目 が s の j 文字目 と等しくない)
      return false
    endif
    ア
  endwhile
  return true`,
      choices: ['i ← i + 1 と j ← j − 1 を行う', 'i ← i + 1 だけを行う', 'j ← j − 1 だけを行う', 'i ← i − 1 と j ← j + 1 を行う'], answerIndex: 0,
      explanation: {
        conclusion: '両端から1文字ずつ内側へ進めて比べる。i を1増やし、j を1減らす。',
        detail: '"level" の例：(1,5) l＝l → (2,4) e＝e → (3,3) で i ＜ j が偽になり終了 → true。\n・i だけ、j だけを動かすと、比べる文字の組がずれて正しく判定できない（j だけを動かすと、回文の "abba" でも 1文字目 a と3文字目 b を比べて false を返してしまう）\n・i を減らし j を増やすと、文字列の範囲外を参照する',
        incident: '「両端から内側に向かって2つの添字を動かす」（ツーポインタ）は、配列の反転や回文判定などでよく使われる形。'
      }
    }),
    A({
      id: 'fex-158', subCategory: '整列', difficulty: '標準',
      question: '関数 merge は、昇順に整列済みの2つの配列を1つの整列済み配列にまとめる。merge({1, 4, 9}, {2, 3, 10, 12}) を呼び出したとき、最初の while 文の中の処理が実行される回数はどれか。',
      code: `○整数型の配列: merge(整数型の配列: a, 整数型の配列: b)
  整数型の配列: c ← {}
  整数型: i ← 1
  整数型: j ← 1
  while ((i ≦ aの要素数) and (j ≦ bの要素数))
    if (a[i] ≦ b[j])
      c の末尾に a[i] を追加する
      i ← i + 1
    else
      c の末尾に b[j] を追加する
      j ← j + 1
    endif
  endwhile
  while (i ≦ aの要素数)            /* a の残りを追加 */
    c の末尾に a[i] を追加する
    i ← i + 1
  endwhile
  while (j ≦ bの要素数)            /* b の残りを追加 */
    c の末尾に b[j] を追加する
    j ← j + 1
  endwhile
  return c`,
      choices: ['3', '4', '5', '7'], answerIndex: 2,
      explanation: {
        conclusion: '1, 2, 3, 4, 9 を追加した時点で a を使い切り、最初の while は5回で終わる。残りの 10, 12 は3つ目の while で追加される。',
        detail: '・1回目：1 ≦ 2 → 1（i＝2）\n・2回目：4 ≦ 2 でない → 2（j＝2）\n・3回目：4 ≦ 3 でない → 3（j＝3）\n・4回目：4 ≦ 10 → 4（i＝3）\n・5回目：9 ≦ 10 → 9（i＝4）→ i が a の要素数を超えて終了\n結果 c ＝ {1, 2, 3, 4, 9, 10, 12}。',
        incident: 'この併合の処理を、配列を半分に分けながら再帰的に繰り返すのがマージソート（計算量 O(n log n)）。'
      }
    }),
    A({
      id: 'fex-159', subCategory: '整列', difficulty: '標準',
      question: '次の選択ソートのプログラムを実行したとき、要素の交換（「a[i] と a[m] を交換する」の行）が実行される回数はどれか。',
      code: `整数型の配列: a ← {4, 3, 5, 1, 2}
整数型: i, j, m
for (i を 1 から (aの要素数 − 1) まで 1 ずつ増やす)
  m ← i
  for (j を (i + 1) から aの要素数 まで 1 ずつ増やす)
    if (a[j] < a[m])
      m ← j
    endif
  endfor
  if (m が i と等しくない)
    a[i] と a[m] を交換する
  endif
endfor`,
      choices: ['2', '3', '4', '10'], answerIndex: 1,
      explanation: {
        conclusion: '各回で「残りの中の最小値」を先頭と交換する。最小値が既に先頭にある回は交換しないので、交換は3回。',
        detail: '・i＝1：最小値 1（4番目）と交換 → {1, 3, 5, 4, 2}\n・i＝2：最小値 2（5番目）と交換 → {1, 2, 5, 4, 3}\n・i＝3：最小値 3（5番目）と交換 → {1, 2, 3, 4, 5}\n・i＝4：最小値 4 は4番目（m＝i）→ 交換しない\n比較の回数は常に 4＋3＋2＋1 ＝ 10回（データの並びによらない）。',
        incident: '選択ソートは比較回数が O(n²) で一定だが、交換回数は最大 n − 1 回と少ない。比較回数と交換回数のどちらを問われているかに注意する。'
      }
    }),
    A({
      id: 'fex-160', subCategory: '再帰', difficulty: '標準',
      question: '関数 power は x の n 乗を再帰的に求める。power(2, 10) を呼び出したとき、power が呼び出される回数（最初の呼出しを含む）はどれか。',
      code: `○整数型: power(整数型: x, 整数型: n)
  整数型: h
  if (n が 0 と等しい)
    return 1
  endif
  if (n mod 2 が 0 と等しい)
    h ← power(x, n ÷ 2)
    return h × h
  endif
  return x × power(x, n − 1)`,
      choices: ['4', '6', '10', '11'], answerIndex: 1,
      explanation: {
        conclusion: 'power(2,10) → (2,5) → (2,4) → (2,2) → (2,1) → (2,0) の6回。戻り値は 1024。',
        detail: '・n が偶数なら、n ÷ 2 乗を1回だけ計算して2乗する（xⁿ ＝ (x^(n/2))²）\n・n が奇数なら、x × x^(n−1)\n・n ＝ 0 なら 1\n単純に x を n 回掛ける方法（11回の呼出し）より、呼出しの回数が大幅に減る（O(log n)）。',
        incident: 'h ← power(x, n ÷ 2) の結果を変数に入れずに return power(x, n÷2) × power(x, n÷2) と書くと、同じ計算を2回呼び出して効率が台無しになる。'
      }
    }),
    A({
      id: 'fex-161', subCategory: 'ビット演算', difficulty: '応用',
      question: '関数 bitCount は、正の整数 x を2進数で表したときの 1 のビットの個数を返す。bitCount(44) の戻り値はどれか。ここで、∧ はビットごとの論理積を表す。',
      code: `○整数型: bitCount(整数型: x)
  整数型: c ← 0
  整数型: y ← x
  while (y が 0 と等しくない)
    y ← y ∧ (y − 1)
    c ← c + 1
  endwhile
  return c`,
      choices: ['2', '3', '4', '6'], answerIndex: 1,
      explanation: {
        conclusion: '44 ＝ 101100₂ で 1 は3個。y ∧ (y − 1) は「最も下位の 1 を 0 にする」操作なので、繰返しは 1 の個数と同じ3回。',
        detail: '・y ＝ 101100：y − 1 ＝ 101011 → 論理積 101000\n・y ＝ 101000：y − 1 ＝ 100111 → 100000\n・y ＝ 100000：y − 1 ＝ 011111 → 000000 → 終了\nc ＝ 3。6 は2進数の桁数。',
        incident: 'ビット演算の問題は、10進数のまま考えず、必ず2進数に直して1行ずつ書く。y − 1 で「最下位の1より下が反転する」性質を知っていると速い。'
      }
    }),
    A({
      id: 'fex-162', subCategory: 'グラフ', difficulty: '応用',
      question: '図のグラフで、adj[i, j] は節 i と節 j が辺で結ばれていれば 1、そうでなければ 0 である。次のプログラムは節1からの最短距離（たどる辺の数）を幅優先探索で求める。実行後の配列 dist の内容はどれか。',
      figure: figBfs, figureAlt: '節1と2、1と3、2と4、3と4、4と5が辺で結ばれたグラフ。',
      code: `整数型の配列: dist ← {−1, −1, −1, −1, −1}    /* −1 は未到達 */
整数型の配列: queue ← {}
整数型: v, w
dist[1] ← 0
queue の末尾に 1 を追加する
while (queue の要素数 が 0 より大きい)
  v ← queue の先頭の要素を取り出した値
  for (w を 1 から 5 まで 1 ずつ増やす)
    if ((adj[v, w] が 1 と等しい) and (dist[w] が −1 と等しい))
      dist[w] ← dist[v] + 1
      queue の末尾に w を追加する
    endif
  endfor
endwhile`,
      choices: ['{0, 1, 1, 2, 3}', '{0, 1, 2, 2, 3}', '{0, 1, 1, 3, 4}', '{0, 1, 1, 2, 4}'], answerIndex: 0,
      explanation: {
        conclusion: '節1からの距離は、2・3 が1、4 が2、5 が3。{0, 1, 1, 2, 3}。',
        detail: 'キューの変化：\n・[1] → 1 を取り出し、隣の 2・3 の距離を 1 にして追加 → [2, 3]\n・2 を取り出し、隣の 4 を距離 2 にして追加 → [3, 4]\n・3 を取り出す。隣の 4 は到達済みなので何もしない → [4]\n・4 を取り出し、5 を距離 3 にして追加 → [5]\n・5 を取り出す。新たな節はない → 終了',
        incident: '幅優先探索は「近い節から順に」調べるので、辺の重みがすべて同じなら最短距離が求まる。キュー（先入れ先出し）を使うのが特徴で、スタックを使うと深さ優先探索になる。'
      }
    }),
    A({
      id: 'fex-163', subCategory: '数値計算', difficulty: '基礎',
      question: '関数 factorize は、2以上の整数 n を素因数分解した結果を小さい順に配列で返す。factorize(60) の戻り値はどれか。',
      code: `○整数型の配列: factorize(整数型: n)
  整数型の配列: f ← {}
  整数型: x ← n
  整数型: d ← 2
  while (x > 1)
    if (x mod d が 0 と等しい)
      f の末尾に d を追加する
      x ← x ÷ d の商
    else
      d ← d + 1
    endif
  endwhile
  return f`,
      choices: ['{2, 3, 5}', '{2, 2, 3, 5}', '{2, 3, 4, 5}', '{4, 3, 5}'], answerIndex: 1,
      explanation: {
        conclusion: '60 ＝ 2 × 2 × 3 × 5。割り切れる限り同じ d で割り続けるので、2 が2回入る。',
        detail: '・x＝60、d＝2：割り切れる → {2}、x＝30\n・x＝30、d＝2：割り切れる → {2,2}、x＝15\n・x＝15、d＝2：割り切れない → d＝3\n・x＝15、d＝3：→ {2,2,3}、x＝5\n・d＝4、5 と進み、d＝5 で → {2,2,3,5}、x＝1 で終了\nd ＝ 4 で割れないのは、2 で割り切れる分をすでに取り除いているから。',
        incident: '「割り切れたら d を進めない」ことがポイント。割り切れたときにも d を増やすと、同じ素因数が複数あるときに取りこぼす。'
      }
    }),
    A({
      id: 'fex-164', subCategory: '動的計画法', difficulty: '標準',
      question: '階段を1回に1段または2段ずつ上るとき、n段の階段の上り方の数を求める関数 ways がある。ways(6) の戻り値はどれか。',
      code: `○整数型: ways(整数型: n)    /* n は2以上 */
  整数型の配列: dp ← {n 個の 0}
  整数型: i
  dp[1] ← 1
  dp[2] ← 2
  for (i を 3 から n まで 1 ずつ増やす)
    dp[i] ← dp[i − 1] + dp[i − 2]
  endfor
  return dp[n]`,
      choices: ['8', '12', '13', '21'], answerIndex: 2,
      explanation: {
        conclusion: 'dp ＝ {1, 2, 3, 5, 8, 13}。ways(6) ＝ 13。',
        detail: 'i 段目に着く方法は「i−1 段目から1段上る」か「i−2 段目から2段上る」のどちらかなので、dp[i] ＝ dp[i−1] ＋ dp[i−2]。\n・dp[3] ＝ 2＋1 ＝ 3\n・dp[4] ＝ 3＋2 ＝ 5\n・dp[5] ＝ 5＋3 ＝ 8\n・dp[6] ＝ 8＋5 ＝ 13',
        incident: '小さい問題の答えを表（配列）に記録して再利用する方法を動的計画法という。同じ計算を何度もする単純な再帰（fex-065 のフィボナッチ）より圧倒的に速い。'
      }
    }),
    A({
      id: 'fex-165', subCategory: '探索', difficulty: '標準',
      question: '次の関数 find は、配列 a の1〜4番目の中から x を探し、見つかればその要素番号を、なければ −1 を返す。5番目の要素に x を置く（番兵）ことで、番兵を使わない線形探索と比べて、繰返しのたびに省くことができる処理はどれか。',
      code: `大域: 整数型の配列: a ← {7, 3, 9, 4, 0}    /* 1〜4番目がデータ、5番目は番兵用 */

○整数型: find(整数型: x)
  整数型: i ← 1
  a[5] ← x                     /* 番兵 */
  while (a[i] が x と等しくない)
    i ← i + 1
  endwhile
  if (i が 5 と等しい)
    return −1
  endif
  return i`,
      choices: [
        '要素番号 i がデータの範囲内（4以下）かどうかの比較',
        'a[i] と x の比較',
        'i に1を加える処理',
        '見つかった要素番号を返す処理'
      ],
      answerIndex: 0,
      explanation: {
        conclusion: '末尾に必ず x があるので、while は範囲外に出る前に必ず止まる。そのため「i ≦ 4 か」の比較を毎回しなくて済む。',
        detail: '番兵を使わない場合は while ((i ≦ 4) and (a[i] が x と等しくない)) のように、毎回2つの比較が必要になる。\n番兵を使うと比較は1つで済み、最後に i が番兵の位置（5）かどうかで「見つからなかった」を判定する。\nfind(9) は 3、find(5) は −1 を返す。',
        incident: '番兵は、ループの終了条件を単純にするための定番の工夫。番兵を置く場所（配列の余分な要素）を確保しておくことが前提になる。'
      }
    }),
    A({
      id: 'fex-166', subCategory: '文字列', difficulty: '応用',
      question: '関数 rle は、同じ文字が続く部分を「文字＋個数」に置き換える（ランレングス圧縮）。例えば "AAABBC" に対して "A3B2C1" を返す。ア に入れる字句として適切なものはどれか。ここで、and は左側の条件が偽のとき右側を評価せず、＋ は文字列の連結を表す。',
      code: `○文字列型: rle(文字列型: s)
  文字列型: r ← ""
  整数型: i ← 1
  整数型: cnt
  while (i ≦ s の文字数)
    cnt ← 1
    while ((i + cnt ≦ s の文字数) and (s の (i + cnt) 文字目 が s の i 文字目 と等しい))
      cnt ← cnt + 1
    endwhile
    r ← r + (s の i 文字目) + (cnt を文字列に変換した値)
    i ← i + ア
  endwhile
  return r`,
      choices: ['1', 'cnt', 'cnt + 1', 'cnt − 1'], answerIndex: 1,
      explanation: {
        conclusion: '同じ文字が cnt 個続いたので、次に調べるのは cnt 文字先。i ← i ＋ cnt。',
        detail: '"AAABBC" のトレース：\n・i＝1：A が3個 → "A3"、i ＝ 1＋3 ＝ 4\n・i＝4：B が2個 → "A3B2"、i ＝ 6\n・i＝6：C が1個 → "A3B2C1"、i ＝ 7 で終了\nア が 1 だと "A3A2A1B2B1C1" のように同じ部分を何度も数えてしまう。cnt ＋ 1 だと1文字ずつ飛ばしてしまう。',
        incident: 'ランレングス圧縮は、同じ値が続くデータ（白黒の画像など）で効果が大きい。逆に同じ文字が続かないデータでは、かえって長くなる。'
      }
    }),
    A({
      id: 'fex-167', subCategory: '木構造', difficulty: '標準',
      question: '図の2分探索木で、各節はクラス Node のインスタンスで、メンバ val（値）、left（左の子）、right（右の子）を持つ。子がない場合は未定義の値である。根を引数として contains(root, 65) を呼び出したとき、戻り値と、呼出し後の大域変数 cnt の値の組合せとして正しいものはどれか。cnt の初期値は 0 とする。',
      figure: figBst, figureAlt: '根50、左の子30（子20と40）、右の子70（左の子60）。',
      code: `大域: 整数型: cnt ← 0

○論理型: contains(Node: root, 整数型: x)
  Node: p ← root
  while (p が 未定義の値 と等しくない)
    cnt ← cnt + 1
    if (x が p.val と等しい)
      return true
    elseif (x < p.val)
      p ← p.left
    else
      p ← p.right
    endif
  endwhile
  return false`,
      choices: ['false、3', 'false、6', 'true、3', 'false、4'], answerIndex: 0,
      explanation: {
        conclusion: '50 → 70 → 60 と3つの節を調べ、60 の右の子が空なので false。cnt ＝ 3。',
        detail: '・p＝50：65 ＞ 50 → 右へ（cnt＝1）\n・p＝70：65 ＜ 70 → 左へ（cnt＝2）\n・p＝60：65 ＞ 60 → 右へ（cnt＝3）。60 の右の子は未定義の値\n・while の条件が偽になり false を返す\n2分探索木では、全6個の節のうち、根から葉までの1本の経路だけを調べれば済む（図）。',
        incident: '探索の回数は木の高さで決まる。木が片側に偏ると高さが節の数に近づき、線形探索と同じ回数がかかる。',
        figure: figBstPath
      }
    }),
    A({
      id: 'fex-168', subCategory: 'スタック', difficulty: '標準',
      question: '関数 maxDepth は、"(" と ")" だけからなる文字列の括弧が正しく対応していれば、括弧の入れ子の最大の深さを返し、対応していなければ −1 を返す。maxDepth("(()(()))") の戻り値はどれか。',
      code: `○整数型: maxDepth(文字列型: s)
  整数型: d ← 0
  整数型: m ← 0
  整数型: i
  for (i を 1 から s の文字数 まで 1 ずつ増やす)
    if (s の i 文字目 が "(" と等しい)
      d ← d + 1
      if (d > m)
        m ← d
      endif
    else
      d ← d − 1
      if (d < 0)
        return −1
      endif
    endif
  endfor
  if (d が 0 と等しくない)
    return −1
  endif
  return m`,
      choices: ['2', '3', '4', '−1'], answerIndex: 1,
      explanation: {
        conclusion: 'd の変化は 1, 2, 1, 2, 3, 2, 1, 0。最大値 m ＝ 3 で、最後に d ＝ 0 なので 3 を返す。',
        detail: '"(" で深さ d を1増やし、")" で1減らす。\n・途中で d が負になる → 閉じ括弧が多すぎる（例："())("）\n・最後に d が 0 でない → 開き括弧が多すぎる（例："(()"）\nこのプログラムは、スタックに "(" を積み、")" で取り出す処理を、スタックの要素数 d だけで表したものと考えられる。',
        incident: '括弧の対応チェックは、数式の解析や HTML・JSON の構文チェックなど実務でもよく使われる。種類の違う括弧（(、[、{）が混ざる場合は、本物のスタックが必要。'
      }
    }),
    A({
      id: 'fex-169', subCategory: '再帰', difficulty: '応用',
      question: '関数 comb は、n 個から r 個を選ぶ組合せの数を再帰的に求める。comb(4, 2) を呼び出したとき、comb が呼び出される回数（最初の呼出しを含む）はどれか。',
      code: `○整数型: comb(整数型: n, 整数型: r)
  if ((r が 0 と等しい) or (r が n と等しい))
    return 1
  endif
  return comb(n − 1, r − 1) + comb(n − 1, r)`,
      choices: ['6', '10', '11', '15'], answerIndex: 2,
      explanation: {
        conclusion: '呼出しの木を描くと11回。戻り値（4個から2個を選ぶ組合せ）は 6。',
        detail: '呼出しの木：\ncomb(4,2)\n├ comb(3,1)\n│ ├ comb(2,0) → 1\n│ └ comb(2,1)\n│   ├ comb(1,0) → 1\n│   └ comb(1,1) → 1\n└ comb(3,2)\n  ├ comb(2,1)\n  │ ├ comb(1,0) → 1\n  │ └ comb(1,1) → 1\n  └ comb(2,2) → 1\n節の数を数えると 1 ＋ 5 ＋ 5 ＝ 11。戻り値は葉（1を返す呼出し）の数と同じ 6。',
        incident: 'comb(2,1) が2回計算されているように、この再帰は同じ計算を繰り返す。パスカルの三角形を表（配列）で作れば、重複なく計算できる（動的計画法）。'
      }
    }),
    A({
      id: 'fex-170', subCategory: '数値計算', difficulty: '応用',
      question: '次のプログラムは、エラトステネスのふるいによって、2以上 n 以下の素数を求める（p[k] が true のまま残った k が素数）。ア に入れる字句として適切なものはどれか。',
      code: `論理型の配列: p ← {n 個の true}
整数型: i, j
p[1] ← false
for (i を 2 から n まで 1 ずつ増やす)
  if (p[i] が true と等しい)
    for (j を ア から n まで i ずつ増やす)
      p[j] ← false
    endfor
  endif
endfor`,
      choices: ['1', 'i', 'i + 1', 'i × i'], answerIndex: 3,
      explanation: {
        conclusion: '素数 i の倍数を消す。i 自身は残し、i × i から i ずつ消せばよい（i × 2〜i × (i−1) は、より小さい素数の倍数としてすでに消えている）。',
        detail: '・ア ＝ i：i 自身まで消してしまい、素数が1つも残らない\n・ア ＝ i ＋ 1：i ＋ 1, 2i ＋ 1, … と、i の倍数ではない数を消してしまう\n・ア ＝ 1：1, 1 ＋ i, … と、やはり関係のない数を消す\nn ＝ 30 なら、i ＝ 2 で 4, 6, 8, …、i ＝ 3 で 9, 12, 15, …、i ＝ 5 で 25, 30 を消し、2, 3, 5, 7, 11, 13, 17, 19, 23, 29 が残る。',
        incident: 'i × i から始める工夫で、無駄な処理が減る。さらに i × i ＞ n になったら外側のループも打ち切れる。'
      }
    }),
    A({
      id: 'fex-171', subCategory: '計算量', difficulty: '標準',
      question: '次のプログラムで、n ＝ 1,000 のとき、実行後の c の値はどれか。',
      code: `整数型: n ← 1000
整数型: i ← 1
整数型: c ← 0
while (i ≦ n)
  c ← c + 1
  i ← i × 2
endwhile`,
      choices: ['9', '10', '11', '500'], answerIndex: 1,
      explanation: {
        conclusion: 'i は 1, 2, 4, …, 512 と倍々に増え、1024 で n を超える。繰返しは10回。',
        detail: 'i ＝ 2⁰, 2¹, …, 2⁹（＝512）の10回で c が増える。2¹⁰ ＝ 1024 ＞ 1000 で終了。\n繰返し回数は約 log₂n に比例する（計算量 O(log n)）。二分探索と同じ増え方。\nn が2倍になっても、回数は1回しか増えない。',
        incident: '計算量の問題は「n が2倍になったら処理回数はどうなるか」で考える。O(n) なら2倍、O(n²) なら4倍、O(log n) なら＋1。'
      }
    }),

    /* ---------- 情報セキュリティ ---------- */
    SEC({
      id: 'fex-172', subCategory: 'ログ分析', difficulty: '標準',
      question: 'E社の資料ダウンロード用Webサイトのアクセスログを調べたところ、図のような記録が見つかった。この記録から推測される攻撃と、その根本的な対策の組合せとして、最も適切なものはどれか。',
      figure: figLog, figureAlt: '同じアクセス元から、file パラメタに ../config/db.ini や ../../../etc/passwd を指定したリクエストがあり、一部は応答200で成功している。',
      choices: [
        'ディレクトリトラバーサル：利用者が指定したファイル名をそのままパスとして使わず、許可したファイルだけを扱うようにする',
        'SQLインジェクション：SQL文の組立てにプレースホルダを使う',
        'クロスサイトスクリプティング：画面に出力する文字列をエスケープする',
        'DoS攻撃：同じアクセス元からの通信量を制限する'
      ],
      answerIndex: 0,
      explanation: {
        conclusion: 'ファイル名に「../」を入れて上位のディレクトリをたどり、公開していないファイルを読み出そうとしている。ディレクトリトラバーサル攻撃。',
        detail: 'ログの読み方：\n・同じアクセス元が、file パラメタの値だけを変えて連続してアクセスしている\n・../config/db.ini（データベースの設定ファイル）や /etc/passwd（OSのアカウント情報）を狙っている\n・応答 200 は「成功」。db.ini と passwd は実際に読み出された可能性が高い（403 は拒否）\n対策：パラメタでファイル名を直接指定させない（番号で指定し、サーバ側で対応表から決める）、パス中の「../」などを受け付けない、公開ディレクトリ外を読めない権限設定にする。',
        incident: '応答コード 200 のログは「攻撃が成功した」証拠になりうる。db.ini が読まれたなら、DB のパスワードの変更など、二次被害を防ぐ対応も急ぐ必要がある。'
      }
    }),
    SEC({
      id: 'fex-173', subCategory: 'クラウドの設定', difficulty: '標準',
      question: 'F社では、取引先とのファイル共有にクラウドストレージを利用している。ある担当者が、顧客リストのファイルを「リンクを知っている全員が閲覧可能」の設定で共有し、そのリンクを記載したメールを誤って別の取引先に送信したことで、情報漏えいが発生した。再発防止策として、最も効果的なものはどれか。',
      choices: [
        'クラウドストレージのパスワードを長く複雑なものに変更する',
        '共有の既定の設定を「指定した相手のみ」にし、外部への共有には上長の承認と有効期限の設定を必須とするとともに、公開設定の定期点検を行う',
        'クラウドストレージの利用をやめ、ファイルをUSBメモリで手渡しする運用に変える',
        'メールの本文に「誤送信の場合は削除してください」と記載する'
      ],
      answerIndex: 1,
      explanation: {
        conclusion: '原因は「リンクさえ知っていれば誰でも見られる」共有設定。共有範囲を限定し、承認・期限・点検で設定ミスを防ぐ仕組みにする。',
        detail: '・パスワードの強化：アカウントへの不正ログインには効くが、今回はリンクを知った人が正規に閲覧できてしまう問題なので効果がない\n・USBメモリでの手渡し：紛失・盗難のリスクがあり、業務効率も大きく落ちる。根本対策ではない\n・本文の注意書き：受け取った側の善意に頼るだけで、漏えいを防げない\n「指定した相手のみ」なら、誤送信されても、相手はアクセス権がないため閲覧できない。',
        incident: 'クラウドサービスの情報漏えいは、サービス自体の欠陥より、利用者の設定ミスが原因であることが多い（責任共有モデルで利用者側の責任）。'
      }
    }),
    SEC({
      id: 'fex-174', subCategory: 'バックアップ', difficulty: '標準',
      question: 'G社のファイルサーバがランサムウェアに感染し、ファイルが暗号化された。G社では毎晩、ファイルサーバの内容を、同じ社内ネットワークに常時接続した NAS（ネットワーク接続ストレージ）に上書きでバックアップしていたが、NAS のファイルも暗号化されており、復元できなかった。今後のバックアップの方法として、最も適切なものはどれか。',
      choices: [
        'バックアップの頻度を毎晩から1時間ごとに増やす',
        'NAS の容量を増やし、ファイルサーバと同じ内容を2台の NAS に同時にバックアップする',
        '複数世代のバックアップを保持し、そのうち少なくとも1つはネットワークから切り離した媒体（オフライン）や、変更できない設定の保管先に保存する',
        'ファイルサーバのアクセス権を全社員に読取り専用とする'
      ],
      answerIndex: 2,
      explanation: {
        conclusion: '常時接続のバックアップは本体と一緒に暗号化される。世代管理と、ネットワークから切り離した（または書換え不可の）バックアップが必要。',
        detail: '・頻度を上げる、NAS を増やす：どちらもネットワークに常時接続されたままなので、同時に暗号化されるおそれがある。上書き方式では、暗号化された状態でバックアップが上書きされることもある\n・世代管理：数日前・数週間前など複数の時点のバックアップを残せば、感染前の状態に戻せる\n・オフライン（テープ・取り外したディスク）やイミュータブル（変更不可）な保管先：攻撃者が手を出せない\n・全社員を読取り専用にすると、業務ができなくなる',
        incident: 'バックアップは「取ること」より「戻せること」が重要。定期的に復元の訓練をして、実際に戻せることと、戻すのにかかる時間を確認しておく。'
      }
    }),
    SEC({
      id: 'fex-175', subCategory: 'ビジネスメール詐欺', difficulty: '基礎',
      question: 'H社の経理担当者に、いつも取引している仕入先の担当者名で「当社の振込先口座が変更になりました。今月分の支払から新しい口座にお振込みください」というメールが届いた。メールの署名や文面はいつもと同じように見える。経理担当者がとるべき対応として、最も適切なものはどれか。',
      choices: [
        '署名と文面がいつもと同じなので、指示どおり新しい口座に振り込む',
        'そのメールに返信して、口座変更が本当かどうかを問い合わせる',
        '以前から把握している仕入先の電話番号など、メール以外の方法で担当者に直接確認してから対応する',
        '振込を急ぐ必要があるので、まず振り込んでから仕入先に確認する'
      ],
      answerIndex: 2,
      explanation: {
        conclusion: '取引先を装って振込先を変えさせる「ビジネスメール詐欺（BEC）」の典型。メール以外の、事前に把握している連絡手段で確認する。',
        detail: '・攻撃者は、取引先のメールアカウントを乗っ取ったり、よく似たドメインを使ったりして、本物と同じ署名・文面のメールを送ってくる\n・メールに返信すると、攻撃者本人が「変更は本当です」と答えるだけで確認にならない\n・振り込んだお金を取り戻すのは非常に難しい\n社内ルールとして「振込先の変更は、登録済みの連絡先への電話で確認し、上長が承認する」などを定めておく。',
        incident: '「至急」「内密に」など、確認の時間を与えない言葉は詐欺の典型的な手口。急かされたときほど、手順どおりに確認する。'
      }
    })
  );
})();
