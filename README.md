# Mortgage × FE × Legal 学習ラボ

モーゲージバンク実務 × IT（コード・SQL・FE定番パターン・システム設計）× 法務を横断して学ぶ、ブラウザ完結型の4択演習アプリ。

## 使い方
- **Web（スマホ・PC）**：https://k-kei1412.github.io/mortgage-fe-lab/
- **PCでローカル**：`index.html` をダブルクリックしてブラウザで開くだけ（サーバー不要）

### スマホのホーム画面に追加（アプリのように使う）
- **iPhone（Safari）**：上記URLを開く → 共有ボタン → 「ホーム画面に追加」
- **Android（Chrome）**：上記URLを開く → 右上のメニュー → 「ホーム画面に追加」または「アプリをインストール」

一度開けば、以後はオフラインでも使えます。

### 内容を更新したとき
1. ファイルを編集する
2. `git add -A && git commit -m "…" && git push` で GitHub に反映（1〜2分で公開ページに反映）
3. スマホはオンラインで開いたときに自動で最新版を取得する（オフライン用のキャッシュも更新される）。ファイルを追加・削除した場合は `sw.js` の `ASSETS` と `CACHE_VERSION` も更新する

| ファイル | 役割 |
|---|---|
| `index.html` | 画面構成 |
| `style.css` | デザイン（ライト／ダーク自動、スマホ対応） |
| `app.js` | 出題・採点・成績・問題管理のロジック |
| `questions.js` | 初期内蔵問題（60問：IT・コード15／IT・システム設計13／法務13／金融12／3分野横断7） |
| `study.js` | 勉強用ページの内容（4テーマ・28項目、用語集81語） |

## 画面構成
- **学ぶ**：テーマ別スタディカード（①モーゲージバンクとは ②IT・コード＆FE基礎 ③法務・コンプライアンス基礎 ④3分野がつながる実務イメージ）と用語集。各テーマの「問題を解く」ボタンで演習の出題条件が切り替わる
- **解く**：問題演習
- **振り返る**：成績・苦手論点・復習
- **増やす**：JSON貼り付け追加、インポート／エクスポート、AI生成用プロンプト、問題一覧

勉強用ページの文章を増やしたいときは `study.js` を編集する（`sections` に `title / summary / points / pitfall` を追加、用語は `GLOSSARY` に `term / reading / field / desc` を追加）。

## データ保存
- 学習履歴・追加問題・出題設定はブラウザの `localStorage` に保存される（キー：`mbq.*`）。
- `localStorage` はブラウザ・開き方（`file://` か `http://` か）ごとに別管理。端末を移るときは「問題管理 → バックアップ」で書き出し、移行先でインポートする。

## 問題の追加（AI量産）
1. 「問題管理 → AI生成用プロンプト」でテーマ等を入力してコピー
2. Claude / Gemini に貼り付けて JSON を生成
3. 「JSONを貼り付けて追加」に貼り付け →「検証して追加」

## 問題スキーマ
```json
{
  "id": "fe-sql-001",
  "category": "IT・コード",
  "subCategory": "SQL・トランザクション",
  "sourceType": "FE定番パターン（金融アレンジ）",
  "feDomain": "テクノロジ系",
  "difficulty": "基礎",
  "question": "問題文",
  "code": "BEGIN;\n...",
  "codeLang": "sql",
  "choices": ["A", "B", "C", "D"],
  "answerIndex": 0,
  "explanation": { "conclusion": "結論", "detail": "解説", "incident": "実務の事故・リスク例" }
}
```
必須：`id, category, subCategory, difficulty, question, choices(2〜9個), answerIndex(0始まり), explanation.conclusion/detail/incident`
任意：`sourceType, feDomain, code, codeLang`

## キーボード操作（演習中）
`1`〜`9` 選択肢 ／ `Enter`・`→`・`N` 次へ ／ `F` 要復習の切替 ／ `Esc` 中断して結果へ
