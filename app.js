/*
 * Mortgage × FE × Legal 学習ラボ
 * - サーバー不要。データは localStorage に保存。
 * - 表示はすべて textContent / createElement で行い、innerHTML にユーザーデータを入れない（XSS対策）。
 */
(() => {
  'use strict';

  /* ================================================================
   * 定数・ストレージ
   * ================================================================ */
  const LS_KEYS = {
    custom: 'mbq.customQuestions.v1',
    progress: 'mbq.progress.v1',
    settings: 'mbq.settings.v1',
    studylog: 'mbq.studylog.v1'
  };
  const BACKUP_FORMAT = 'mbq-backup';
  const CATEGORY_PRESETS = ['IT・コード', 'IT・システム設計', '法務・コンプライアンス', '金融・モーゲージ業務', '3分野横断シナリオ'];
  const FE_PRESETS = ['テクノロジ系', 'マネジメント系', 'ストラテジ系', '対象外'];
  const DIFFICULTY_PRESETS = ['基礎', '標準', '応用'];
  const MAX_CHOICES = 9;

  /*
   * 試験（画面上部の切替）。id '' は「総合」（モーゲージ×IT×法務の従来の内容）。
   * それ以外は exam-*.js が window.EXAM_PACKS に登録する試験パック。
   * 問題の exam フィールドでどの試験に属するかを判定する（未設定は総合）。
   */
  const EXAM_PACKS = (Array.isArray(window.EXAM_PACKS) ? window.EXAM_PACKS : [])
    .filter(p => p && typeof p.id === 'string' && p.id && Array.isArray(p.categories));
  const EXAMS = [
    {
      id: '', label: '総合', title: 'Mortgage × FE × Legal（総合）', sub: 'モーゲージバンク実務 × IT / 基本情報 × 法務',
      categories: CATEGORY_PRESETS, showFeDomain: true, incidentLabel: '実務で起きる事故・リスク例',
      themes: window.STUDY_THEMES, glossary: window.GLOSSARY, prompt: null
    },
    ...EXAM_PACKS
  ];
  const EXAM_IDS = new Set(EXAMS.map(e => e.id));
  const examById = (id) => EXAMS.find(e => e.id === (id || '')) || EXAMS[0];
  const examOf = (q) => (q && q.exam) || '';

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw == null) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      console.warn('localStorage の読み込みに失敗:', key, e);
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('localStorage への保存に失敗:', key, e);
      toast('保存に失敗しました（容量不足やプライベートモードの可能性があります）', true);
      return false;
    }
  }

  /* ================================================================
   * 問題データの検証・正規化
   * ================================================================ */
  const REQUIRED_STRINGS = ['id', 'category', 'subCategory', 'difficulty', 'question'];
  const OPTIONAL_STRINGS = ['sourceType', 'feDomain', 'code', 'codeLang', 'exam', 'figure', 'figureAlt', 'hint'];
  const MAX_FIGURE_LENGTH = 300000;
  /** 図（SVG文字列）の形式チェック。表示は <img> で行うため、図の中のスクリプトは実行されない */
  const isSvgFigure = (s) => typeof s === 'string' && /^<svg[\s>]/i.test(s.trim()) && s.length <= MAX_FIGURE_LENGTH;
  const EXPLANATION_KEYS = ['conclusion', 'detail', 'incident'];

  /** 既知のフィールドだけを取り出し、軽微な揺れ（数値文字列の answerIndex 等）を吸収する */
  function normalizeQuestion(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw;
    const q = {};
    for (const k of REQUIRED_STRINGS) q[k] = typeof raw[k] === 'string' ? raw[k].trim() : raw[k];
    for (const k of OPTIONAL_STRINGS) {
      if (raw[k] == null || raw[k] === '') continue;
      q[k] = typeof raw[k] === 'string' ? (k === 'code' ? raw[k].replace(/\s+$/, '') : raw[k].trim()) : raw[k];
    }
    q.choices = Array.isArray(raw.choices)
      ? raw.choices.map(c => (typeof c === 'number' ? String(c) : (typeof c === 'string' ? c.trim() : c)))
      : raw.choices;
    q.answerIndex = (typeof raw.answerIndex === 'string' && /^\d+$/.test(raw.answerIndex.trim()))
      ? Number(raw.answerIndex.trim())
      : raw.answerIndex;
    const ex = raw.explanation;
    if (ex && typeof ex === 'object' && !Array.isArray(ex)) {
      q.explanation = {};
      for (const k of EXPLANATION_KEYS) q.explanation[k] = typeof ex[k] === 'string' ? ex[k].trim() : ex[k];
      if (ex.figure != null && ex.figure !== '') q.explanation.figure = typeof ex.figure === 'string' ? ex.figure.trim() : ex.figure;
    } else {
      q.explanation = ex;
    }
    return q;
  }

  /** エラーメッセージの配列を返す（空なら有効） */
  function validateQuestion(q) {
    const errs = [];
    if (!q || typeof q !== 'object' || Array.isArray(q)) return ['問題がオブジェクト形式ではありません'];
    for (const k of REQUIRED_STRINGS) {
      if (typeof q[k] !== 'string' || !q[k]) errs.push(`${k} は必須の文字列です`);
    }
    for (const k of OPTIONAL_STRINGS) {
      if (q[k] != null && typeof q[k] !== 'string') errs.push(`${k} は文字列で指定してください`);
    }
    if (typeof q.exam === 'string' && !EXAM_IDS.has(q.exam)) {
      errs.push(`exam "${q.exam}" は未対応です（${EXAMS.filter(e => e.id).map(e => `"${e.id}"`).join(' / ')} のいずれか。総合なら省略）`);
    }
    const choicesOk = Array.isArray(q.choices);
    if (!choicesOk) {
      errs.push('choices は文字列の配列で指定してください');
    } else {
      if (q.choices.length < 2) errs.push('choices は2つ以上必要です');
      if (q.choices.length > MAX_CHOICES) errs.push(`choices は最大${MAX_CHOICES}個までです`);
      q.choices.forEach((c, i) => {
        if (typeof c !== 'string' || !c) errs.push(`choices[${i}] が空、または文字列ではありません`);
      });
    }
    if (!Number.isInteger(q.answerIndex)) {
      errs.push('answerIndex は0始まりの整数で指定してください');
    } else if (choicesOk && (q.answerIndex < 0 || q.answerIndex >= q.choices.length)) {
      errs.push(`answerIndex (${q.answerIndex}) が choices の範囲 0〜${q.choices.length - 1} の外です`);
    }
    const ex = q.explanation;
    if (!ex || typeof ex !== 'object' || Array.isArray(ex)) {
      errs.push('explanation は { conclusion, detail, incident } のオブジェクトで指定してください');
    } else {
      for (const k of EXPLANATION_KEYS) {
        if (typeof ex[k] !== 'string' || !ex[k]) errs.push(`explanation.${k} は必須の文字列です`);
      }
      if (ex.figure != null && !isSvgFigure(ex.figure)) errs.push('explanation.figure は <svg で始まる SVG 文字列で指定してください');
    }
    if (q.figure != null && !isSvgFigure(q.figure)) errs.push('figure は <svg で始まる SVG 文字列で指定してください');
    return errs;
  }

  /** テキストを JSON として解釈する。コードフェンスや前後の説明文があっても可能な範囲で取り出す */
  function parseJSONText(text) {
    let src = String(text || '').replace(/^﻿/, '').trim();
    if (!src) return { error: '入力が空です' };
    const fence = src.match(/```(?:json|JSON)?\s*\n?([\s\S]*?)```/);
    if (fence) src = fence[1].trim();
    try {
      return { data: JSON.parse(src) };
    } catch (e1) {
      // 前後に説明文が付いている場合に備え、最初の [ or { から最後の ] or } までを再試行
      const start = src.search(/[[{]/);
      const end = Math.max(src.lastIndexOf(']'), src.lastIndexOf('}'));
      if (start >= 0 && end > start) {
        try {
          return { data: JSON.parse(src.slice(start, end + 1)) };
        } catch (_) { /* fallthrough */ }
      }
      return { error: `JSON の構文エラー：${e1.message}` };
    }
  }

  /** 解析済みデータから問題配列を取り出す */
  function extractQuestionArray(data) {
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object') {
      if (Array.isArray(data.questions)) return data.questions;
      if (Array.isArray(data.customQuestions)) return data.customQuestions;
      if ('question' in data || 'choices' in data) return [data];
    }
    return null;
  }

  /** 検証のみを行い、有効な問題と無効な問題のレポートを返す */
  function checkBatch(items) {
    const valid = [];
    const invalid = [];
    const seen = new Map();
    items.forEach((raw, i) => {
      const q = normalizeQuestion(raw);
      const errs = validateQuestion(q);
      const id = q && typeof q.id === 'string' && q.id ? q.id : '(id なし)';
      if (!errs.length && seen.has(q.id)) {
        errs.push(`id "${q.id}" が貼り付けデータ内で重複しています（${seen.get(q.id) + 1}件目と同じ）`);
      }
      if (errs.length) {
        invalid.push({ index: i, id, errs });
      } else {
        seen.set(q.id, i);
        valid.push(q);
      }
    });
    return { valid, invalid };
  }

  /* ================================================================
   * 状態
   * ================================================================ */
  // 問題ごとのヒント（hints-*.js が window.QUESTION_HINTS に { 問題ID: ヒント } で登録する）
  const HINTS = window.QUESTION_HINTS && typeof window.QUESTION_HINTS === 'object' ? window.QUESTION_HINTS : {};
  const withHint = (q) => (q && !q.hint && typeof HINTS[q.id] === 'string' ? Object.assign({}, q, { hint: HINTS[q.id] }) : q);
  const BUILTIN = [
    ...(Array.isArray(window.BUILTIN_QUESTIONS) ? window.BUILTIN_QUESTIONS : []),
    ...EXAM_PACKS.flatMap(p => (Array.isArray(p.questions) ? p.questions : []).map(q => Object.assign({}, q, { exam: p.id })))
  ]
    .map(withHint)
    .map(normalizeQuestion)
    .filter(q => {
      const errs = validateQuestion(q);
      if (errs.length) console.warn('内蔵問題に不備があるためスキップ:', q && q.id, errs);
      return !errs.length;
    });
  const BUILTIN_IDS = new Set(BUILTIN.map(q => q.id));

  let customQuestions = (() => {
    const stored = loadJSON(LS_KEYS.custom, []);
    if (!Array.isArray(stored)) return [];
    return checkBatch(stored).valid;
  })();

  let progress = (() => {
    const p = loadJSON(LS_KEYS.progress, {});
    return p && typeof p === 'object' && !Array.isArray(p) ? p : {};
  })();

  let allQuestions = [];
  let questionById = new Map();

  function rebuildQuestionIndex() {
    const map = new Map();
    for (const q of BUILTIN) map.set(q.id, q);
    for (const q of customQuestions) map.set(q.id, q); // 同じ id は追加分で上書き
    questionById = map;
    allQuestions = Array.from(map.values());
  }
  rebuildQuestionIndex();

  function persistCustom() {
    saveJSON(LS_KEYS.custom, customQuestions);
    rebuildQuestionIndex();
    renderExamSwitch();
  }

  /** 選択中の試験に属する問題だけを返す */
  function scopedQuestions() {
    const id = currentExam().id;
    return allQuestions.filter(q => examOf(q) === id);
  }

  function persistProgress() {
    saveJSON(LS_KEYS.progress, progress);
  }

  /* ----------------------------------------------------------------
   * 毎日の学習記録
   *   studyLog['YYYY-MM-DD'] = {
   *     exams: { [試験id または 'general']: { answered, correct, ms（解答にかかった時間） } },  … 問題を解くと自動で記録
   *     read: ['試験：テーマ／項目', …],                                                       … 学ぶの項目を開くと自動で記録
   *     minutes: 手入力の学習時間（分）, memo: 手入力のメモ
   *   }
   * ---------------------------------------------------------------- */
  const MAX_MEMO = 500;
  let studyLog = (() => {
    const v = loadJSON(LS_KEYS.studylog, {});
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  })();
  const isDayKey = (k) => /^\d{4}-\d{2}-\d{2}$/.test(k);
  const dayKey = (d) => {
    d = d || new Date();
    const z = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  };
  const dateOfKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  function persistStudyLog() { saveJSON(LS_KEYS.studylog, studyLog); }
  function logDay(key) {
    const k = key || dayKey();
    if (!studyLog[k] || typeof studyLog[k] !== 'object') studyLog[k] = {};
    const d = studyLog[k];
    if (!d.exams || typeof d.exams !== 'object') d.exams = {};
    return d;
  }
  function logAnswer(examId, correct, ms) {
    const d = logDay();
    const k = examId || 'general';
    const e = d.exams[k] || (d.exams[k] = { answered: 0, correct: 0, ms: 0 });
    e.answered += 1;
    if (correct) e.correct += 1;
    // 放置した時間を数えないよう、1問あたり最大10分まで
    e.ms += Math.max(0, Math.min(Number(ms) || 0, 10 * 60000));
    persistStudyLog();
  }
  function logRead(label) {
    const d = logDay();
    if (!Array.isArray(d.read)) d.read = [];
    if (d.read.includes(label)) return;
    d.read.push(label);
    if (d.read.length > 60) d.read.shift();
    persistStudyLog();
  }
  /** 1日分の集計 */
  function daySummary(d) {
    let answered = 0, correct = 0, ms = 0;
    const byExam = [];
    for (const [id, e] of Object.entries((d && d.exams) || {})) {
      if (!e || !e.answered) continue;
      answered += e.answered; correct += e.correct || 0; ms += e.ms || 0;
      byExam.push({ id, label: id === 'general' ? '総合' : examById(id).label, answered: e.answered, correct: e.correct || 0 });
    }
    const minutes = Math.max(0, Number(d && d.minutes) || 0);
    const read = Array.isArray(d && d.read) ? d.read.length : 0;
    return { answered, correct, ms, byExam, minutes, read, memo: (d && typeof d.memo === 'string') ? d.memo : '', autoMin: Math.round(ms / 60000) };
  }
  const studied = (s) => s.answered > 0 || s.minutes > 0 || s.read > 0 || !!s.memo;

  function getProg(id) {
    const p = progress[id];
    return p && typeof p === 'object' ? p : null;
  }

  function sourceOf(id) {
    const isCustom = customQuestions.some(q => q.id === id);
    if (isCustom && BUILTIN_IDS.has(id)) return 'override';
    return isCustom ? 'custom' : 'builtin';
  }

  /* ================================================================
   * DOM ユーティリティ
   * ================================================================ */
  const $ = (sel) => document.querySelector(sel);

  /** 安全な要素生成。文字列の子は textContent として追加される */
  function el(tag, props, ...children) {
    const node = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v == null || v === false) continue;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k === 'dataset') Object.assign(node.dataset, v);
        else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else if (k in node && typeof v !== 'string') node[k] = v;
        else node.setAttribute(k, v === true ? '' : String(v));
      }
    }
    for (const c of children.flat()) {
      if (c == null || c === false) continue;
      node.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return node;
  }

  /** SVG文字列を <img> の図として表示する要素を作る（タップで拡大・縮小） */
  function figureEl(svgText, alt, caption) {
    if (!isSvgFigure(svgText)) return null;
    let s = svgText.trim();
    if (!/xmlns\s*=/.test(s.slice(0, 300))) s = s.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    const img = el('img', { src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s), alt: alt || '図', decoding: 'async' });
    // 図の本来の幅を 1.25 倍して読みやすくする（画面幅を超える場合は CSS の max-width で縮む）
    const m = s.slice(0, 400).match(/\swidth="([\d.]+)"/);
    if (m) img.style.width = `${Math.round(Number(m[1]) * 1.25)}px`;
    const fig = el('figure', { class: 'fig', title: 'タップ（クリック）で拡大・縮小' }, img,
      caption ? el('figcaption', { text: caption }) : null);
    fig.addEventListener('click', () => fig.classList.toggle('is-zoomed'));
    return fig;
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
    return node;
  }

  function fillSelect(select, options, keepValue) {
    const prev = keepValue != null ? keepValue : select.value;
    clear(select);
    for (const o of options) select.append(el('option', { value: o.value, text: o.label }));
    if (options.some(o => o.value === prev)) select.value = prev;
  }

  let toastTimer = null;
  function toast(message, isError) {
    const t = $('#toast');
    t.textContent = message;
    t.className = 'toast' + (isError ? ' error' : '');
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, isError ? 4500 : 2500);
  }

  function pct(n, d) {
    return d > 0 ? Math.round((n / d) * 1000) / 10 : null;
  }

  function fmtPct(v) {
    return v == null ? '—' : `${v.toFixed(1)}%`;
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d)) return '—';
    const z = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}/${z(d.getMonth() + 1)}/${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function uniqueValues(key, presets) {
    const qs = scopedQuestions();
    const set = new Set(presets);
    for (const q of qs) if (q[key]) set.add(q[key]);
    // プリセット順 → それ以外は出現順
    return Array.from(set).filter(v => presets.includes(v) || qs.some(q => q[key] === v));
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) { /* fallback */ }
    const ta = el('textarea', { style: 'position:fixed;left:-9999px;top:0' });
    ta.value = text;
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
    ta.remove();
    return ok;
  }

  function downloadJSON(filename, data) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = el('a', { href: url, download: filename });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function dateStamp() {
    const d = new Date();
    const z = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`;
  }

  /* ================================================================
   * タブ切替
   * ================================================================ */
  const VIEWS = ['study', 'practice', 'dashboard', 'manage'];
  let currentView = 'study';

  function showView(name) {
    if (!VIEWS.includes(name)) name = 'study';
    currentView = name;
    if (settings.view !== name) { settings.view = name; saveJSON(LS_KEYS.settings, settings); }
    document.querySelectorAll('.tab').forEach(t => {
      const active = t.dataset.view === name;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.view').forEach(v => { v.hidden = v.id !== `view-${name}`; });
    if (name === 'study') renderStudy();
    if (name === 'practice') refreshSetup();
    if (name === 'dashboard') renderDashboard();
    if (name === 'manage') { renderPrompt(); renderQuestionList(); }
    window.scrollTo({ top: 0 });
  }

  /* ================================================================
   * 試験の切替（総合／基本情報／財務3級／法務3級）
   * ================================================================ */
  function currentExam() {
    return examById(settings.exam);
  }

  function renderExamSwitch() {
    const nav = $('#exam-switch');
    if (!nav) return;
    clear(nav);
    const cur = currentExam().id;
    for (const ex of EXAMS) {
      const n = allQuestions.filter(q => examOf(q) === ex.id).length;
      const active = ex.id === cur;
      nav.append(el('button', {
        class: 'exam-btn' + (active ? ' is-active' : ''), type: 'button', 'aria-pressed': String(active),
        title: ex.title, onclick: () => setExam(ex.id)
      }, el('span', { class: 'exam-label', text: ex.label }), el('span', { class: 'exam-count', text: `${n}問` })));
    }
    $('#brand-sub').textContent = currentExam().sub || '';
  }

  /** AI生成用プロンプトの初期値（テーマ・id接頭辞）を試験に合わせる */
  let promptDefaults = null;
  function applyExamPromptDefaults() {
    if (!promptDefaults) promptDefaults = { theme: $('#p-theme').value, prefix: $('#p-prefix').value };
    const p = currentExam().prompt;
    $('#p-theme').value = p ? p.theme : promptDefaults.theme;
    $('#p-prefix').value = p ? p.prefix : promptDefaults.prefix;
  }

  function setExam(id) {
    if (!EXAM_IDS.has(id) || id === currentExam().id) return;
    settings.exam = id;
    // 試験ごとに分類が異なるため、絞り込み条件は初期化する
    Object.assign(settings, { category: '', feDomain: '', difficulty: '', target: 'all', codeOnly: false, studyTheme: '' });
    saveJSON(LS_KEYS.settings, settings);
    glossaryState.field = '';
    $('#glossary-search').value = '';
    applyExamPromptDefaults();
    clear($('#paste-report'));
    clear($('#import-report'));
    setPracticePane('setup');
    renderExamSwitch();
    showView(currentView);
    toast(`${currentExam().title} に切り替えました`);
  }

  /* ================================================================
   * 出題設定
   * ================================================================ */
  const settings = Object.assign({
    category: '', feDomain: '', difficulty: '', target: 'all', order: 'random', limit: '0', codeOnly: false, shuffleChoices: true,
    view: 'study', studyTheme: '', exam: ''
  }, loadJSON(LS_KEYS.settings, {}) || {});
  if (!EXAM_IDS.has(settings.exam)) settings.exam = '';

  function readSetupForm() {
    settings.category = $('#f-category').value;
    settings.feDomain = $('#f-fedomain').value;
    settings.difficulty = $('#f-difficulty').value;
    settings.target = $('#f-target').value;
    settings.order = $('#f-order').value;
    settings.limit = $('#f-limit').value;
    settings.codeOnly = $('#f-codeonly').checked;
    settings.shuffleChoices = $('#f-shufflechoices').checked;
    saveJSON(LS_KEYS.settings, settings);
  }

  function refreshSetup() {
    const all = { value: '', label: 'すべて' };
    const ex = currentExam();
    // FE系区分は総合のときだけ、コードのみ絞り込みはコード付き問題があるときだけ表示する
    $('#field-fedomain').hidden = !ex.showFeDomain;
    if (!ex.showFeDomain) settings.feDomain = '';
    const hasCode = scopedQuestions().some(q => q.code);
    $('#check-codeonly').hidden = !hasCode;
    if (!hasCode) settings.codeOnly = false;
    const cats = uniqueValues('category', ex.categories);
    // 「IT・コード」「IT・システム設計」のように接頭辞が共通する大分類は、まとめて選べる選択肢も用意する
    const prefixCount = new Map();
    for (const c of cats) {
      if (!c.includes('・')) continue;
      const p = c.split('・')[0];
      prefixCount.set(p, (prefixCount.get(p) || 0) + 1);
    }
    const catOptions = [all];
    for (const c of cats) {
      const p = c.includes('・') ? c.split('・')[0] : null;
      if (p && prefixCount.get(p) > 1 && !catOptions.some(o => o.value === `prefix:${p}`)) {
        catOptions.push({ value: `prefix:${p}`, label: `${p}（すべて）` });
      }
      catOptions.push({ value: c, label: p && prefixCount.get(p) > 1 ? `　${c}` : c });
    }
    fillSelect($('#f-category'), catOptions, settings.category);
    fillSelect($('#f-fedomain'), [all, ...uniqueValues('feDomain', FE_PRESETS).map(v => ({ value: v, label: v })), { value: '__none__', label: '（未設定）' }], settings.feDomain);
    fillSelect($('#f-difficulty'), [all, ...uniqueValues('difficulty', DIFFICULTY_PRESETS).map(v => ({ value: v, label: v }))], settings.difficulty);
    $('#f-target').value = settings.target;
    $('#f-order').value = settings.order;
    $('#f-limit').value = settings.limit;
    $('#f-codeonly').checked = !!settings.codeOnly;
    $('#f-shufflechoices').checked = !!settings.shuffleChoices;
    updateMatchCount();
  }

  function matchesTarget(q, target) {
    const p = getProg(q.id);
    switch (target) {
      case 'unanswered': return !p || !p.attempts;
      case 'flagged': return !!(p && p.flagged);
      case 'wrong': return !!(p && p.attempts && p.lastCorrect === false);
      case 'weak': return !!(p && (p.flagged || (p.attempts && p.lastCorrect === false)));
      default: return true;
    }
  }

  function filterQuestions(s) {
    return scopedQuestions().filter(q => {
      if (s.category) {
        if (s.category.startsWith('prefix:')) {
          if (!q.category.startsWith(s.category.slice('prefix:'.length))) return false;
        } else if (q.category !== s.category) return false;
      }
      if (s.feDomain === '__none__' ? !!q.feDomain : (s.feDomain && q.feDomain !== s.feDomain)) return false;
      if (s.difficulty && q.difficulty !== s.difficulty) return false;
      if (s.codeOnly && !q.code) return false;
      return matchesTarget(q, s.target);
    });
  }

  function updateMatchCount() {
    const n = filterQuestions(settings).length;
    const limit = Number(settings.limit) || 0;
    const willAsk = limit ? Math.min(limit, n) : n;
    $('#match-count').textContent = n
      ? `該当 ${n} 問（今回 ${willAsk} 問を出題）`
      : '条件に合う問題がありません';
    $('#btn-start').disabled = n === 0;
  }

  function startFromSettings() {
    readSetupForm();
    let list = filterQuestions(settings);
    if (settings.order === 'random') list = shuffle(list);
    const limit = Number(settings.limit) || 0;
    if (limit) list = list.slice(0, limit);
    startQuiz(list.map(q => q.id));
  }

  function startWithTarget(target) {
    settings.category = '';
    settings.feDomain = '';
    settings.difficulty = '';
    settings.codeOnly = false;
    settings.target = target;
    saveJSON(LS_KEYS.settings, settings);
    showView('practice');
    const list = filterQuestions(settings);
    if (!list.length) {
      toast('対象の問題がありません');
      return;
    }
    startQuiz(shuffle(list).map(q => q.id));
  }

  /* ================================================================
   * 演習
   * ================================================================ */
  // choiceOrder[表示位置] = 元の choices のインデックス
  const quiz = { ids: [], index: 0, answered: false, results: [], choiceOrder: [], startedAt: 0, limitMin: 0, title: '' };
  let quizTimer = null;

  const mmss = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  /** 出題中の「何問目」と、時間制限つきの場合は経過時間を表示する */
  function updateProgressLabel() {
    const label = $('#q-progress');
    if (!label || !quiz.ids.length) return;
    let t = `${Math.min(quiz.index + 1, quiz.ids.length)} / ${quiz.ids.length}`;
    if (quiz.limitMin) {
      const el2 = Date.now() - quiz.startedAt;
      t += `　経過 ${mmss(el2)} / 制限 ${quiz.limitMin}分`;
      label.classList.toggle('over-time', el2 > quiz.limitMin * 60000);
    } else {
      label.classList.remove('over-time');
    }
    label.textContent = t;
  }

  function setPracticePane(pane) {
    $('#quiz-setup').hidden = pane !== 'setup';
    $('#quiz-play').hidden = pane !== 'play';
    $('#quiz-result').hidden = pane !== 'result';
  }

  /** opts: { limitMin（制限時間・分。模擬試験用）, title } */
  function startQuiz(ids, opts) {
    const valid = ids.filter(id => questionById.has(id));
    if (!valid.length) {
      toast('出題できる問題がありません', true);
      return;
    }
    opts = opts || {};
    quiz.ids = valid;
    quiz.index = 0;
    quiz.results = [];
    quiz.startedAt = Date.now();
    quiz.limitMin = opts.limitMin || 0;
    quiz.title = opts.title || '';
    clearInterval(quizTimer);
    if (quiz.limitMin) quizTimer = setInterval(() => { if ($('#quiz-play').hidden) clearInterval(quizTimer); else updateProgressLabel(); }, 1000);
    setPracticePane('play');
    renderQuestion();
  }

  /**
   * 学ぶの項目に付けた出題ボタンの問題を選ぶ
   *   quiz: { label, subs?: [中分類], categories?: [大分類], pick?: [{ category, n }], limit?, limitMin? }
   *   pick があれば大分類ごとに n 問ずつ無作為に選ぶ（模擬試験）。なければ subs・categories に合う問題から limit 問
   */
  /**
   * 出題ボタンの対象になる問題（pick 以外）
   *   subs / categories のどれかに当てはまり、keywords があれば問題文・コード・選択肢・解説の結論のどれかにそのいずれかを含むもの
   */
  function sectionQuizPool(qz) {
    const kws = Array.isArray(qz.keywords) ? qz.keywords.filter(k => typeof k === 'string' && k) : [];
    return scopedQuestions().filter(q => {
      const inScope = (Array.isArray(qz.subs) && qz.subs.includes(q.subCategory) && !q.category.startsWith('科目B'))
        || (Array.isArray(qz.categories) && qz.categories.includes(q.category));
      if (!inScope) return false;
      if (!kws.length) return true;
      const hay = [q.question, q.code || '', ...q.choices, (q.explanation && q.explanation.conclusion) || ''].join('\n');
      return kws.some(k => hay.includes(k));
    });
  }
  function sectionQuizIds(qz) {
    const pool = scopedQuestions();
    if (Array.isArray(qz.pick)) {
      return qz.pick.flatMap(p => shuffle(pool.filter(q => q.category === p.category)).slice(0, p.n)).map(q => q.id);
    }
    const ids = shuffle(sectionQuizPool(qz)).map(q => q.id);
    return qz.limit ? ids.slice(0, qz.limit) : ids;
  }
  function sectionQuizCount(qz) {
    if (Array.isArray(qz.pick)) return qz.pick.reduce((s, p) => s + Math.min(p.n, scopedQuestions().filter(q => q.category === p.category).length), 0);
    const n = sectionQuizPool(qz).length;
    return qz.limit ? Math.min(qz.limit, n) : n;
  }

  function currentQuestion() {
    return questionById.get(quiz.ids[quiz.index]);
  }

  function renderCode(container, code, lang) {
    clear(container);
    if (!code) return;
    const pre = el('pre');
    const codeEl = el('code');
    for (const line of code.replace(/\r\n?/g, '\n').split('\n')) {
      codeEl.append(el('span', { class: 'line', text: line }));
    }
    pre.append(codeEl);
    const copyBtn = el('button', {
      class: 'btn btn-ghost', type: 'button', text: 'コピー',
      onclick: async () => toast((await copyText(code)) ? 'コードをコピーしました' : 'コピーできませんでした', false)
    });
    container.append(el('div', { class: 'code-block' },
      el('div', { class: 'code-head' }, el('span', { text: lang || 'code' }), copyBtn),
      pre));
  }

  function renderTags(q) {
    const box = clear($('#q-tags'));
    box.append(el('span', { class: 'tag tag-cat', text: q.category }));
    box.append(el('span', { class: 'tag', text: q.subCategory }));
    box.append(el('span', { class: 'tag', text: q.difficulty }));
    if (q.feDomain) box.append(el('span', { class: 'tag', text: `FE: ${q.feDomain}` }));
    if (q.sourceType) box.append(el('span', { class: 'tag', text: q.sourceType }));
    const p = getProg(q.id);
    if (p && p.attempts) {
      box.append(el('span', { class: 'tag', text: `過去 ${p.correct || 0}/${p.attempts} 正解` }));
    }
  }

  function renderFlagButton(q) {
    const p = getProg(q.id);
    const flagged = !!(p && p.flagged);
    const btn = $('#btn-flag');
    btn.setAttribute('aria-pressed', String(flagged));
    btn.textContent = flagged ? '★ 要復習（解除）' : '☆ 要復習にする';
  }

  function renderQuestion() {
    const q = currentQuestion();
    if (!q) { showResult(); return; }
    quiz.answered = false;
    quiz.shownAt = Date.now();

    const total = quiz.ids.length;
    updateProgressLabel();
    $('#q-progress-fill').style.width = `${(quiz.index / total) * 100}%`;

    renderTags(q);
    $('#q-text').textContent = q.question;
    const qf = clear($('#q-figure'));
    const qfEl = figureEl(q.figure, q.figureAlt || '問題の図');
    if (qfEl) qf.append(qfEl);
    renderCode($('#q-code'), q.code, q.codeLang);

    const base = q.choices.map((_, i) => i);
    quiz.choiceOrder = settings.shuffleChoices ? shuffle(base) : base;
    const box = clear($('#q-choices'));
    quiz.choiceOrder.forEach((i, pos) => {
      box.append(el('button', {
        class: 'choice', type: 'button', dataset: { index: String(i) },
        onclick: () => answer(i)
      },
      el('span', { class: 'key', text: String(pos + 1) }),
      el('span', { class: 'ctext', text: q.choices[i] }),
      el('span', { class: 'mark' })));
    });

    renderHint(q);
    $('#q-feedback').hidden = true;
    $('#q-explain').hidden = true;
    clear($('#q-explain'));
    const next = $('#btn-next');
    next.disabled = true;
    next.textContent = quiz.index + 1 >= total ? '結果を見る' : '次へ';
    renderFlagButton(q);
    $('#quiz-play').scrollIntoView({ block: 'start', behavior: 'auto' });
  }

  /* ---------------- ヒント ---------------- */
  /** その問題が対応する学ぶの項目（「この項目の問題を解く」の対象に含まれる最初の項目） */
  function relatedSection(q) {
    const themes = currentExam().themes || [];
    for (const t of themes) {
      for (const s of t.sections || []) {
        const qz = s.quiz;
        if (!qz || qz.pick || qz.limit) continue;
        if (sectionQuizPool(qz).some(x => x.id === q.id)) return { theme: t, section: s };
      }
    }
    return null;
  }

  /**
   * 解答前に「ヒント」ボタンを表示する
   *   1段目：その問題の考え方・解き方（q.hint）と、関係する学ぶの項目
   *   2段目：誤りの選択肢を1つ消す（選択肢が2つになるまで）
   */
  function renderHint(q) {
    const box = clear($('#q-hint'));
    quiz.hintLevel = 0;
    const btn = el('button', { class: 'btn btn-outline btn-sm hint-btn', type: 'button' }, '💡 ヒントを見る');
    const body = el('div', { class: 'hint-body', hidden: true });
    btn.addEventListener('click', () => {
      if (quiz.answered) return;
      if (quiz.hintLevel === 0) {
        quiz.hintLevel = 1;
        const rel = relatedSection(q);
        body.append(el('h4', { text: '考え方・解き方のヒント' }));
        if (q.hint) {
          body.append(el('p', { class: 'hint-text', text: q.hint }));
        } else if (rel && rel.section.summary) {
          body.append(el('p', { class: 'hint-text', text: rel.section.summary }));
        } else {
          body.append(el('p', { class: 'hint-text', text: '問題文のキーワードに線を引き、何を求められているか（原因・対策・定義・計算結果のどれか）を先に確認しましょう。' }));
        }
        if (rel) body.append(el('p', { class: 'hint-rel muted', text: `関係する学ぶの項目：${rel.theme.no || ''} ${rel.theme.title} ／ ${rel.section.title}` }));
        body.hidden = false;
        btn.textContent = '💡 もう1段ヒント（誤りの選択肢を1つ消す）';
        return;
      }
      // 2段目以降：まだ消していない誤りの選択肢を1つ消す
      const rest = [...$('#q-choices').querySelectorAll('.choice')]
        .filter(b => Number(b.dataset.index) !== q.answerIndex && !b.classList.contains('is-eliminated'));
      const remaining = $('#q-choices').querySelectorAll('.choice:not(.is-eliminated)').length;
      if (!rest.length || remaining <= 2) { btn.disabled = true; return; }
      const pick = rest[Math.floor(Math.random() * rest.length)];
      pick.classList.add('is-eliminated');
      pick.disabled = true;
      pick.querySelector('.mark').textContent = '✗ ヒントで除外';
      quiz.hintLevel += 1;
      if (remaining - 1 <= 2) { btn.disabled = true; btn.textContent = '💡 これ以上のヒントはありません'; }
    });
    box.append(btn, body);
  }

  function answer(choiceIndex) {
    if (quiz.answered) return;
    const q = currentQuestion();
    if (!q || choiceIndex < 0 || choiceIndex >= q.choices.length) return;
    quiz.answered = true;
    const correct = choiceIndex === q.answerIndex;

    // 進捗を記録
    const p = Object.assign({ attempts: 0, correct: 0, flagged: false }, getProg(q.id) || {});
    p.attempts += 1;
    if (correct) p.correct += 1;
    p.lastCorrect = correct;
    p.lastAnsweredAt = new Date().toISOString();
    progress[q.id] = p;
    persistProgress();
    logAnswer(examOf(q), correct, Date.now() - (quiz.shownAt || Date.now()));
    quiz.results.push({ id: q.id, chosen: choiceIndex, correct, hint: quiz.hintLevel || 0 });
    const hb = $('#q-hint .hint-btn');
    if (hb) hb.hidden = true;

    // 選択肢の表示
    $('#q-choices').querySelectorAll('.choice').forEach(btn => {
      const i = Number(btn.dataset.index);
      btn.disabled = true;
      const mark = btn.querySelector('.mark');
      if (i === q.answerIndex) {
        btn.classList.add('is-correct');
        mark.textContent = i === choiceIndex ? '✓ あなたの解答・正解' : '✓ 正解';
      } else if (i === choiceIndex) {
        btn.classList.add('is-wrong');
        mark.textContent = '✗ あなたの解答';
      } else {
        btn.classList.add('is-dim');
      }
    });

    const fb = $('#q-feedback');
    fb.className = 'feedback ' + (correct ? 'ok' : 'ng');
    fb.textContent = correct ? '◯ 正解！' : `✗ 不正解 — 正解は ${quiz.choiceOrder.indexOf(q.answerIndex) + 1} 番`;
    fb.hidden = false;

    const ex = clear($('#q-explain'));
    ex.append(
      el('div', { class: 'ex-block ex-conclusion' }, el('h3', { text: '結論' }), el('p', { text: q.explanation.conclusion })),
      el('div', { class: 'ex-block ex-detail' }, el('h3', { text: '詳細解説（根拠）' }), el('p', { text: q.explanation.detail }),
        figureEl(q.explanation.figure, '解説の図')),
      el('div', { class: 'ex-block ex-incident' }, el('h3', { text: examById(examOf(q)).incidentLabel || '実務で起きる事故・リスク例' }), el('p', { text: q.explanation.incident }))
    );
    ex.hidden = false;

    renderTags(q);
    $('#q-progress-fill').style.width = `${((quiz.index + 1) / quiz.ids.length) * 100}%`;
    const next = $('#btn-next');
    next.disabled = false;
    next.focus({ preventScroll: true });
  }

  function nextQuestion() {
    if (!quiz.answered) return;
    quiz.index += 1;
    if (quiz.index >= quiz.ids.length) showResult();
    else renderQuestion();
  }

  function toggleFlag(id) {
    const p = Object.assign({ attempts: 0, correct: 0 }, getProg(id) || {});
    p.flagged = !p.flagged;
    progress[id] = p;
    persistProgress();
    return p.flagged;
  }

  function showResult() {
    setPracticePane('result');
    const total = quiz.results.length;
    const ok = quiz.results.filter(r => r.correct).length;
    const sum = clear($('#result-summary'));
    sum.append(
      el('span', { class: 'result-score', text: `${ok} / ${total}` }),
      el('span', { class: 'muted', text: total ? `正答率 ${fmtPct(pct(ok, total))}` : 'まだ1問も解答していません' })
    );
    if (total < quiz.ids.length) {
      sum.append(el('span', { class: 'muted', text: `（全 ${quiz.ids.length} 問中 ${total} 問で中断）` }));
    }
    const hinted = quiz.results.filter(r => r.hint).length;
    if (hinted) sum.append(el('span', { class: 'muted', text: `ヒントを使った問題 ${hinted}問（うち正解 ${quiz.results.filter(r => r.hint && r.correct).length}問）` }));
    if (quiz.limitMin) {
      clearInterval(quizTimer);
      const used = Date.now() - quiz.startedAt;
      sum.append(el('span', { class: used > quiz.limitMin * 60000 ? 'muted over-time' : 'muted', text: `${quiz.title ? quiz.title + '：' : ''}所要時間 ${mmss(used)}（制限 ${quiz.limitMin}分）` }));
    }

    const wrong = quiz.results.filter(r => !r.correct);
    const wbox = clear($('#result-wrong'));
    if (wrong.length) {
      wbox.append(el('h3', { class: 'muted', text: '間違えた問題' }));
      const ul = el('ul', { class: 'result-list' });
      for (const r of wrong) {
        const q = questionById.get(r.id);
        if (!q) continue;
        ul.append(el('li', null,
          el('span', { class: 'rid', text: `${q.id}｜${q.subCategory}` }),
          q.question.length > 90 ? q.question.slice(0, 90) + '…' : q.question));
      }
      wbox.append(ul);
    } else if (total) {
      wbox.append(el('p', { class: 'muted', text: '全問正解です。' }));
    }
    $('#btn-retry-wrong').disabled = wrong.length === 0;
    window.scrollTo({ top: 0 });
  }

  /* ================================================================
   * 成績ダッシュボード
   * ================================================================ */
  function aggregate(questions) {
    let attempted = 0, attempts = 0, correct = 0, flagged = 0;
    for (const q of questions) {
      const p = getProg(q.id);
      if (!p) continue;
      if (p.attempts) attempted += 1;
      attempts += p.attempts || 0;
      correct += p.correct || 0;
      if (p.flagged) flagged += 1;
    }
    return { count: questions.length, attempted, attempts, correct, flagged, rate: pct(correct, attempts) };
  }

  function statCard(label, value, sub) {
    return el('div', { class: 'stat' },
      el('div', { class: 'label', text: label }),
      el('div', { class: 'value', text: value }),
      sub ? el('div', { class: 'sub', text: sub }) : null);
  }

  function rateBar(rate) {
    const v = rate == null ? 0 : rate;
    const level = rate == null ? '' : (v < 50 ? 'low' : v < 80 ? 'mid' : 'high');
    return el('div', { class: 'bar' },
      el('div', { class: 'bar-track' }, el('div', { class: `bar-fill ${level}`, style: `width:${v}%` })),
      el('span', { class: 'bar-text', text: fmtPct(rate) }));
  }

  function groupTable(key, presets, emptyLabel) {
    const groups = new Map();
    for (const v of presets) groups.set(v, []);
    for (const q of scopedQuestions()) {
      const k = q[key] || emptyLabel;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(q);
    }
    const table = el('table');
    table.append(el('thead', null, el('tr', null,
      el('th', { text: '区分' }), el('th', { text: '問題数' }), el('th', { text: '学習済み' }),
      el('th', { text: '解答数' }), el('th', { text: '要復習' }), el('th', { class: 'bar-cell', text: '正答率' }))));
    const tbody = el('tbody');
    for (const [name, qs] of groups) {
      if (!qs.length) continue;
      const a = aggregate(qs);
      tbody.append(el('tr', null,
        el('td', { text: name }),
        el('td', { class: 'num', text: String(a.count) }),
        el('td', { class: 'num', text: `${a.attempted}（${fmtPct(pct(a.attempted, a.count))}）` }),
        el('td', { class: 'num', text: String(a.attempts) }),
        el('td', { class: 'num', text: String(a.flagged) }),
        el('td', { class: 'bar-cell' }, rateBar(a.rate))));
    }
    table.append(tbody);
    return table;
  }

  /* ---------------- 学習記録（振り返る画面） ---------------- */
  const fmtMin = (m) => m >= 60 ? `${Math.floor(m / 60)}時間${m % 60 ? `${m % 60}分` : ''}` : `${m}分`;
  /** その日の学習時間：手入力があればそれを、なければ解答時間（自動）を使う */
  const dayMinutes = (s) => s.minutes || s.autoMin;

  function fillLogForm(key) {
    const s = daySummary(studyLog[key]);
    $('#log-date').value = key;
    $('#log-minutes').value = s.minutes ? String(s.minutes) : '';
    $('#log-memo').value = s.memo;
    $('#log-auto').textContent = s.answered || s.read
      ? `自動の記録：${s.answered}問（正解 ${s.correct}）・解答時間 約${fmtMin(s.autoMin)}・学んだ項目 ${s.read}`
      : 'この日の自動の記録はありません';
  }

  function renderStudyLog() {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const keyToday = dayKey(today);
    const sum = (keys) => keys.reduce((a, k) => { const s = daySummary(studyLog[k]); a.q += s.answered; a.c += s.correct; a.m += dayMinutes(s); if (studied(s)) a.days += 1; return a; }, { q: 0, c: 0, m: 0, days: 0 });
    const back = (n) => { const d = new Date(today); d.setDate(d.getDate() - n); return dayKey(d); };
    // 今週（月曜はじまり）
    const dow = (today.getDay() + 6) % 7;
    const week = sum(Array.from({ length: dow + 1 }, (_, i) => back(i)));
    const t = sum([keyToday]);
    const all = sum(Object.keys(studyLog).filter(isDayKey));
    // 連続学習日数（今日まだなら昨日から数える）
    let streak = 0;
    for (let i = studied(daySummary(studyLog[keyToday])) ? 0 : 1; i < 3650; i++) {
      if (studied(daySummary(studyLog[back(i)]))) streak += 1; else break;
    }
    clear($('#log-stats')).append(
      statCard('今日', `${t.q}問`, `${t.q ? `正答率 ${fmtPct(pct(t.c, t.q))}・` : ''}${fmtMin(t.m)}`),
      statCard('今週（月曜〜）', `${week.q}問`, `${week.days}日・${fmtMin(week.m)}`),
      statCard('連続学習日数', `${streak}日`),
      statCard('累計', `${all.days}日`, `${all.q}問・${fmtMin(all.m)}`)
    );

    // カレンダー：今週を最終行にした6週間（月曜はじまり）
    const cal = clear($('#log-cal'));
    ['月', '火', '水', '木', '金', '土', '日'].forEach(w => cal.append(el('div', { class: 'log-dow', text: w })));
    const start = new Date(today); start.setDate(start.getDate() - dow - 35);
    for (let i = 0; i < 42; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const k = dayKey(d);
      const s = daySummary(studyLog[k]);
      const score = Math.max(s.answered, dayMinutes(s) / 3);   // 30問 ≒ 90分 を同じくらいの量とみなす
      const lv = !studied(s) ? 0 : score >= 30 ? 4 : score >= 15 ? 3 : score >= 5 ? 2 : 1;
      const future = d > today;
      const tip = `${k}：${s.answered}問（正解 ${s.correct}）・${fmtMin(dayMinutes(s))}${s.memo ? `・${s.memo}` : ''}`;
      cal.append(el('button', {
        type: 'button', class: `log-day lv${lv}${k === keyToday ? ' is-today' : ''}`, disabled: future, title: tip, 'aria-label': tip,
        onclick: () => { fillLogForm(k); $('#log-minutes').focus(); }
      }, String(d.getDate())));
    }
    if (!isDayKey($('#log-date').value || '')) fillLogForm(keyToday);

    // 日ごとの一覧（新しい順に最大30日）
    const keys = Object.keys(studyLog).filter(k => isDayKey(k) && studied(daySummary(studyLog[k]))).sort().reverse().slice(0, 30);
    const box = clear($('#log-list'));
    if (!keys.length) { box.append(el('p', { class: 'muted', text: 'まだ記録がありません。問題を解くと自動で記録されます。' })); return; }
    const tbl = el('table', { class: 'data-table log-table' },
      el('thead', null, el('tr', null, ...['日付', '問題数（正解）', '時間', '学んだ項目', 'メモ'].map(h => el('th', { text: h })))));
    const tb = el('tbody');
    for (const k of keys) {
      const s = daySummary(studyLog[k]);
      const d = dateOfKey(k);
      const detail = s.byExam.map(b => `${b.label} ${b.answered}（${b.correct}）`).join('・');
      tb.append(el('tr', { class: 'log-row', onclick: () => fillLogForm(k) },
        el('td', { text: `${k.slice(5).replace('-', '/')}（${'日月火水木金土'[d.getDay()]}）` }),
        el('td', { text: s.answered ? `${s.answered}問（${s.correct}）${s.byExam.length > 1 ? `\n${detail}` : ''}` : '—' }),
        el('td', { text: s.minutes ? `${fmtMin(s.minutes)}（入力）` : (s.autoMin ? `約${fmtMin(s.autoMin)}（解答）` : '—') }),
        el('td', { class: 'num', text: s.read ? String(s.read) : '—' }),
        el('td', { class: 'log-memo-cell', text: s.memo || '' })));
    }
    tbl.append(tb);
    box.append(tbl);
  }

  function saveLogForm() {
    const k = $('#log-date').value;
    if (!isDayKey(k)) { toast('日付を入力してください', true); return; }
    if (dateOfKey(k) > new Date()) { toast('未来の日付には記録できません', true); return; }
    const raw = $('#log-minutes').value.trim();
    const m = raw === '' ? 0 : Math.round(Number(raw));
    if (!Number.isFinite(m) || m < 0 || m > 1440) { toast('学習時間は 0〜1440 分で入力してください', true); return; }
    const d = logDay(k);
    if (m) d.minutes = m; else delete d.minutes;
    const memo = $('#log-memo').value.trim().slice(0, MAX_MEMO);
    if (memo) d.memo = memo; else delete d.memo;
    persistStudyLog();
    renderStudyLog();
    fillLogForm(k);
    toast(`${k} の記録を保存しました`);
  }

  function renderDashboard() {
    const ex = currentExam();
    const scoped = scopedQuestions();
    const a = aggregate(scoped);
    let lastAt = null;
    let wrongNow = 0;
    for (const q of scoped) {
      const p = getProg(q.id);
      if (!p) continue;
      if (p.lastAnsweredAt && (!lastAt || p.lastAnsweredAt > lastAt)) lastAt = p.lastAnsweredAt;
      if (p.attempts && p.lastCorrect === false) wrongNow += 1;
    }
    clear($('#stat-cards')).append(
      statCard('総解答数', String(a.attempts), `正解 ${a.correct}`),
      statCard('正答率', fmtPct(a.rate)),
      statCard('学習済み問題', `${a.attempted} / ${a.count}`, fmtPct(pct(a.attempted, a.count))),
      statCard('要復習フラグ', String(a.flagged)),
      statCard('直近で不正解', String(wrongNow)),
      statCard('最終解答', lastAt ? fmtDate(lastAt).slice(5) : '—', lastAt ? fmtDate(lastAt).slice(0, 4) : null)
    );
    $('#btn-review-flagged').disabled = a.flagged === 0;
    $('#btn-review-wrong').disabled = wrongNow === 0;

    renderStudyLog();
    $('#dash-title').textContent = `学習サマリー（${ex.label}）`;
    clear($('#table-category')).append(groupTable('category', ex.categories, '（未設定）'));
    $('#card-fedomain').hidden = !ex.showFeDomain;
    if (ex.showFeDomain) clear($('#table-fedomain')).append(groupTable('feDomain', FE_PRESETS, '（未設定）'));

    // 苦手論点：中分類ごとの正答率（解答のあるものだけ）
    const bySub = new Map();
    for (const q of scoped) {
      const key = `${q.category}\u0000${q.subCategory}`;
      if (!bySub.has(key)) bySub.set(key, []);
      bySub.get(key).push(q);
    }
    const rows = [];
    for (const [key, qs] of bySub) {
      const s = aggregate(qs);
      if (!s.attempts) continue;
      const [cat, sub] = key.split('\u0000');
      rows.push({ cat, sub, ...s });
    }
    rows.sort((x, y) => (x.rate - y.rate) || (y.attempts - x.attempts));
    const box = clear($('#weak-list'));
    if (!rows.length) {
      box.append(el('p', { class: 'muted', text: 'まだ解答データがありません。演習を始めると表示されます。' }));
    } else {
      const ul = el('ul', { class: 'weak-list' });
      for (const r of rows.slice(0, 8)) {
        ul.append(el('li', null,
          el('div', null, el('span', { class: 'wcat', text: r.cat }), r.sub),
          el('div', { style: 'min-width:150px' }, rateBar(r.rate))));
      }
      box.append(ul);
    }
  }

  function resetProgress(clearFlags) {
    if (clearFlags) {
      progress = {};
    } else {
      const kept = {};
      for (const [id, p] of Object.entries(progress)) {
        if (p && p.flagged) kept[id] = { attempts: 0, correct: 0, flagged: true };
      }
      progress = kept;
    }
    persistProgress();
  }

  /* ================================================================
   * 問題管理：追加・インポート・エクスポート
   * ================================================================ */
  function dupMode() {
    const r = document.querySelector('input[name="dup-mode"]:checked');
    return r ? r.value : 'overwrite';
  }

  /** 検証済みの問題を customQuestions にマージする */
  function mergeQuestions(valid, mode) {
    let added = 0, overwritten = 0, skipped = 0, unchanged = 0;
    const index = new Map(customQuestions.map((q, i) => [q.id, i]));
    for (const q of valid) {
      const exists = questionById.has(q.id);
      // 既存と完全に同じ内容（全問題エクスポートの再読込など）は何もしない
      if (exists && JSON.stringify(questionById.get(q.id)) === JSON.stringify(q)) { unchanged += 1; continue; }
      if (exists && mode === 'skip') { skipped += 1; continue; }
      if (index.has(q.id)) {
        customQuestions[index.get(q.id)] = q;
      } else {
        index.set(q.id, customQuestions.length);
        customQuestions.push(q);
      }
      if (exists) overwritten += 1; else added += 1;
    }
    persistCustom();
    return { added, overwritten, skipped, unchanged };
  }

  function renderReport(container, { parseError, valid, invalid, merged, note }) {
    const box = clear(container);
    if (parseError) {
      box.append(el('div', { class: 'rep-head rep-ng', text: parseError }));
      return;
    }
    if (merged) {
      const parts = [`追加 ${merged.added} 件`, `上書き ${merged.overwritten} 件`];
      if (merged.skipped) parts.push(`スキップ ${merged.skipped} 件（同じ id が既に存在）`);
      if (merged.unchanged) parts.push(`変更なし ${merged.unchanged} 件`);
      box.append(el('div', { class: invalid.length ? 'rep-head rep-warn' : 'rep-head rep-ok', text: `取り込み完了：${parts.join(' ／ ')}` }));
    } else {
      const dupCount = valid.filter(q => questionById.has(q.id)).length;
      box.append(el('div', {
        class: invalid.length ? 'rep-head rep-warn' : 'rep-head rep-ok',
        text: `検証結果：有効 ${valid.length} 件 ／ エラー ${invalid.length} 件` + (dupCount ? `（うち既存と同じ id ${dupCount} 件）` : '')
      }));
    }
    if (note) box.append(el('p', { class: 'muted', text: note }));
    if (invalid.length) {
      box.append(el('p', { class: 'muted', text: 'エラーのある問題は取り込まれません：' }));
      const ul = el('ul');
      for (const item of invalid.slice(0, 50)) {
        ul.append(el('li', null, `${item.index + 1} 件目（${item.id}）：${item.errs.join('、')}`));
      }
      if (invalid.length > 50) ul.append(el('li', { text: `ほか ${invalid.length - 50} 件` }));
      box.append(ul);
    }
  }

  function handlePaste(commit) {
    const box = $('#paste-report');
    const parsed = parseJSONText($('#paste-area').value);
    if (parsed.error) { renderReport(box, { parseError: parsed.error }); return; }
    const items = extractQuestionArray(parsed.data);
    if (!items) { renderReport(box, { parseError: '問題の配列（[ {...}, {...} ]）が見つかりません' }); return; }
    if (!items.length) { renderReport(box, { parseError: '配列が空です' }); return; }
    const { valid, invalid } = checkBatch(items);
    if (!commit || !valid.length) {
      renderReport(box, { valid, invalid, note: commit && !valid.length ? '取り込める問題がありませんでした。' : null });
      return;
    }
    const merged = mergeQuestions(valid, dupMode());
    renderReport(box, { valid, invalid, merged });
    toast(`${merged.added + merged.overwritten} 件の問題を取り込みました`);
    if (!invalid.length) $('#paste-area').value = '';
    renderQuestionList();
  }

  function handleImportFile(file) {
    const box = $('#import-report');
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      renderReport(box, { parseError: 'ファイルが大きすぎます（10MBまで）' });
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => renderReport(box, { parseError: 'ファイルを読み込めませんでした' });
    reader.onload = () => {
      const parsed = parseJSONText(reader.result);
      if (parsed.error) { renderReport(box, { parseError: `${file.name}：${parsed.error}` }); return; }
      const data = parsed.data;
      const isBackup = data && typeof data === 'object' && !Array.isArray(data) && data.format === BACKUP_FORMAT;
      const items = extractQuestionArray(data) || [];
      if (!isBackup && !items.length) {
        renderReport(box, { parseError: `${file.name}：問題の配列が見つかりません` });
        return;
      }
      const { valid, invalid } = checkBatch(items);
      const merged = mergeQuestions(valid, dupMode());
      let note = null;
      if (isBackup && data.progress && typeof data.progress === 'object' && !Array.isArray(data.progress)) {
        let n = 0;
        for (const [id, p] of Object.entries(data.progress)) {
          if (!p || typeof p !== 'object') continue;
          progress[id] = {
            attempts: Math.max(0, Number(p.attempts) || 0),
            correct: Math.max(0, Number(p.correct) || 0),
            flagged: !!p.flagged,
            lastCorrect: typeof p.lastCorrect === 'boolean' ? p.lastCorrect : undefined,
            lastAnsweredAt: typeof p.lastAnsweredAt === 'string' ? p.lastAnsweredAt : undefined
          };
          n += 1;
        }
        persistProgress();
        note = `バックアップから学習履歴 ${n} 件を復元しました。`;
      }
      if (isBackup && data.studyLog && typeof data.studyLog === 'object' && !Array.isArray(data.studyLog)) {
        let n = 0;
        for (const [k, d] of Object.entries(data.studyLog)) {
          if (!isDayKey(k) || !d || typeof d !== 'object') continue;
          const day = {};
          if (d.exams && typeof d.exams === 'object') {
            day.exams = {};
            for (const [id, e] of Object.entries(d.exams)) {
              if (!e || typeof e !== 'object' || !(EXAM_IDS.has(id) || id === 'general')) continue;
              day.exams[id] = { answered: Math.max(0, Number(e.answered) || 0), correct: Math.max(0, Number(e.correct) || 0), ms: Math.max(0, Number(e.ms) || 0) };
            }
          }
          if (Array.isArray(d.read)) day.read = d.read.filter(x => typeof x === 'string').slice(0, 60);
          const m = Number(d.minutes);
          if (Number.isFinite(m) && m > 0) day.minutes = Math.min(1440, Math.round(m));
          if (typeof d.memo === 'string' && d.memo) day.memo = d.memo.slice(0, MAX_MEMO);
          studyLog[k] = day;
          n += 1;
        }
        persistStudyLog();
        note = (note ? note + ' ' : '') + `毎日の学習記録 ${n} 日分を復元しました。`;
      }
      renderReport(box, { valid, invalid, merged, note });
      toast(`${file.name} を読み込みました`);
      renderQuestionList();
    };
    reader.readAsText(file, 'utf-8');
  }

  /* ================================================================
   * AI 生成用プロンプト
   * ================================================================ */
  function buildPrompt() {
    const ex = currentExam();
    const pack = ex.prompt; // 総合は null
    const allowCode = pack ? !!pack.allowCode : true;
    const theme = $('#p-theme').value.trim() || (pack ? pack.theme : 'モーゲージバンク実務 × IT（コード/SQL/FE定番パターン）× 法務');
    const count = Math.min(50, Math.max(1, parseInt($('#p-count').value, 10) || 10));
    const prefix = ($('#p-prefix').value.trim() || 'ai').replace(/[^\w-]/g, '') || 'ai';
    const cat = $('#p-category').value;
    const diff = $('#p-difficulty').value;
    const incidentLabel = ex.incidentLabel || '実務で起きる事故・リスク例';

    const sample = { id: `${prefix}-001` };
    if (ex.id) sample.exam = ex.id;
    Object.assign(sample, {
      category: cat || ex.categories[0],
      subCategory: pack ? '中分類（論点名）' : 'SQL・トランザクション',
      sourceType: pack ? pack.sourceType : 'FE定番パターン（金融アレンジ）'
    });
    if (ex.showFeDomain) sample.feDomain = 'テクノロジ系';
    sample.difficulty = diff || '標準';
    sample.question = pack ? '問題文' : '問題文（業務シナリオを含める）';
    if (allowCode) {
      sample.code = pack ? '整数型: x ← 0\n...' : "SELECT ...\nFROM ...\nWHERE ...;";
      sample.codeLang = pack ? 'pseudo' : 'sql';
    }
    sample.choices = ['選択肢A', '選択肢B', '選択肢C', '選択肢D'];
    sample.hint = '解く前に見るヒント（答えは書かず、注目するキーワード・使う公式・解く手順だけを1〜2文で）';
    sample.answerIndex = 2;
    sample.explanation = {
      conclusion: '結論・要点（1〜2文）',
      detail: pack ? '根拠となる解説（計算問題は途中式、法令問題は根拠条文や判例も）' : '技術的・法務的・業務的な根拠の解説',
      incident: pack ? `${incidentLabel}（誤答しやすいポイントや、実務で注意すべき点）` : '実務で起こりうる障害・ミス・コンプライアンスリスクの具体例'
    };

    const role = pack ? pack.role
      : 'あなたは「モーゲージバンク（住宅ローンの組成・実行・証券化・債権譲渡・サービシング）× IT（コード・SQL・数値計算・基本情報技術者試験の定番パターン・システム設計）× 法務・コンプライアンス」の学習問題作成者です。';
    return [
      role,
      `次の条件で、4択問題を ${count} 問作成してください。`,
      '',
      '# テーマ',
      theme,
      '',
      '# 条件',
      ex.id ? `- exam: すべて "${ex.id}"（このアプリの「${ex.label}」に表示するための必須キー）` : null,
      `- category: ${cat ? `すべて "${cat}"` : ex.categories.map(c => `"${c}"`).join(' / ') + ' のいずれか'}`,
      `- difficulty: ${diff ? `すべて "${diff}"` : '"基礎" / "標準" / "応用" を混在させる'}`,
      ex.showFeDomain ? `- feDomain: ${FE_PRESETS.map(c => `"${c}"`).join(' / ')} のいずれか` : null,
      pack ? `- sourceType: "${pack.sourceType}"` : '- sourceType: "FE定番パターン（金融アレンジ）" / "実務シナリオ" / "コードレビュー" など',
      `- id: "${prefix}-001" から連番で、すべて一意にする`,
      '- choices は4つ。answerIndex は正解の0始まりインデックス。正解の位置（0〜3）が偏らないようにする',
      '- 選択肢は表示時にシャッフルされるため、「上記すべて」「AとB」のような他の選択肢の位置に依存する選択肢は作らない',
      allowCode
        ? `- code は必要な問題だけに付ける（${pack ? '疑似言語・SQL など' : 'SQL・Python・疑似言語など'}）。不要なら code と codeLang のキーごと省略する`
        : '- code と codeLang は使わない（キーごと省略する）',
      `- explanation は conclusion（結論）・detail（根拠となる解説）・incident（${incidentLabel}）の3つすべて必須`,
      '- hint は、解答前に表示する考え方のヒント。正解の選択肢の文言や答えの数値は書かず、注目点・公式・手順だけを示す',
      '- 法令・制度は日本の現行制度に基づく。数値・条文に確信が持てない内容は出題しない',
      '- 計算問題は解説に途中式を書き、答えが一意に決まるよう端数処理の条件を問題文に明記する',
      pack ? '- 過去問の転載はせず、オリジナルの問題にする' : null,
      '',
      '# 出力形式（厳守）',
      '- JSON 配列のみを出力する。前後に説明文を付けない',
      '- 文字列中の改行は \\n、ダブルクォートは \\" でエスケープする',
      '- 次のスキーマ例と同じキー名・型にする',
      '',
      JSON.stringify([sample], null, 2)
    ].filter(line => line !== null).join('\n');
  }

  function renderPrompt() {
    fillSelect($('#p-category'), [{ value: '', label: '指定しない（混在）' },
      ...uniqueValues('category', currentExam().categories).map(v => ({ value: v, label: v }))]);
    $('#prompt-area').value = buildPrompt();
  }

  /* ================================================================
   * 問題一覧
   * ================================================================ */
  const pendingDelete = { id: null, timer: null };

  function armDelete(btn, key, label, action) {
    if (pendingDelete.id === key) {
      clearTimeout(pendingDelete.timer);
      pendingDelete.id = null;
      action();
      return;
    }
    clearTimeout(pendingDelete.timer);
    pendingDelete.id = key;
    const original = btn.textContent;
    btn.textContent = label;
    pendingDelete.timer = setTimeout(() => {
      pendingDelete.id = null;
      if (btn.isConnected) btn.textContent = original;
    }, 4000);
  }

  function renderQuestionList() {
    const term = $('#list-search').value.trim().toLowerCase();
    const src = $('#list-source').value;
    const list = clear($('#question-list'));
    const scoped = scopedQuestions();
    let shown = 0;
    for (const q of scoped) {
      const s = sourceOf(q.id);
      if (src === 'builtin' && s !== 'builtin') continue;
      if (src === 'custom' && s === 'builtin') continue;
      if (term) {
        const hay = `${q.id} ${q.category} ${q.subCategory} ${q.question} ${q.sourceType || ''}`.toLowerCase();
        if (!hay.includes(term)) continue;
      }
      shown += 1;
      const badge = s === 'builtin' ? el('span', { class: 'badge badge-builtin', text: '内蔵' })
        : s === 'override' ? el('span', { class: 'badge badge-override', text: '内蔵を上書き' })
          : el('span', { class: 'badge badge-custom', text: '追加' });
      const p = getProg(q.id);
      const actions = el('div', { class: 'qactions' },
        el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'この問題を解く', onclick: () => { showView('practice'); startQuiz([q.id]); } }),
        el('button', {
          class: 'btn btn-ghost btn-sm', type: 'button', text: 'JSONで編集',
          onclick: () => {
            $('#paste-area').value = JSON.stringify([q], null, 2);
            const ow = document.querySelector('input[name="dup-mode"][value="overwrite"]');
            if (ow) ow.checked = true;
            clear($('#paste-report'));
            $('#paste-area').scrollIntoView({ behavior: 'smooth', block: 'center' });
            $('#paste-area').focus({ preventScroll: true });
            toast('貼り付け欄に読み込みました。編集して「検証して追加」で保存されます');
          }
        }));
      if (s !== 'builtin') {
        const delBtn = el('button', { class: 'btn btn-danger-outline btn-sm', type: 'button', text: s === 'override' ? '上書きを解除' : '削除' });
        delBtn.addEventListener('click', () => armDelete(delBtn, `del:${q.id}`, 'もう一度押すと確定', () => {
          customQuestions = customQuestions.filter(x => x.id !== q.id);
          persistCustom();
          renderQuestionList();
          toast(s === 'override' ? `${q.id} を内蔵版に戻しました` : `${q.id} を削除しました`);
        }));
        actions.append(delBtn);
      }
      list.append(el('li', null,
        el('div', { class: 'qrow-head' },
          badge,
          el('span', { class: 'qid', text: q.id }),
          el('span', { class: 'tag', text: q.category }),
          el('span', { class: 'tag', text: q.subCategory }),
          q.code ? el('span', { class: 'tag', text: q.codeLang || 'code' }) : null,
          p && p.flagged ? el('span', { class: 'tag tag-flag', text: '★要復習' }) : null,
          p && p.attempts ? el('span', { class: 'tag', text: `${p.correct || 0}/${p.attempts}` }) : null),
        el('p', { class: 'qtext', text: q.question }),
        actions));
    }
    $('#list-count').textContent = `${shown} 件表示（${currentExam().label} ${scoped.length} 件 ／ 全試験の合計 ${allQuestions.length} 件：内蔵 ${BUILTIN.length}・追加・上書き ${customQuestions.length}）`;
    $('#btn-delete-all-custom').disabled = customQuestions.length === 0;
  }

  /* ================================================================
   * イベント
   * ================================================================ */
  function bindEvents() {
    document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => showView(t.dataset.view)));

    // 出題設定
    ['#f-category', '#f-fedomain', '#f-difficulty', '#f-target', '#f-order', '#f-limit', '#f-codeonly', '#f-shufflechoices'].forEach(sel => {
      $(sel).addEventListener('change', () => { readSetupForm(); updateMatchCount(); });
    });
    $('#btn-start').addEventListener('click', startFromSettings);

    // 演習
    $('#btn-next').addEventListener('click', nextQuestion);
    $('#btn-quit').addEventListener('click', showResult);
    $('#btn-flag').addEventListener('click', () => {
      const q = currentQuestion();
      if (!q) return;
      const flagged = toggleFlag(q.id);
      renderFlagButton(q);
      renderTags(q);
      toast(flagged ? '要復習に追加しました' : '要復習を解除しました');
    });
    $('#btn-retry-wrong').addEventListener('click', () => {
      const ids = quiz.results.filter(r => !r.correct).map(r => r.id);
      if (ids.length) startQuiz(shuffle(ids));
    });
    $('#btn-back-setup').addEventListener('click', () => { setPracticePane('setup'); refreshSetup(); });

    // 成績
    $('#btn-review-flagged').addEventListener('click', () => startWithTarget('flagged'));
    $('#btn-review-wrong').addEventListener('click', () => startWithTarget('wrong'));
    $('#btn-reset-open').addEventListener('click', () => {
      $('#reset-confirm').hidden = false;
      $('#reset-input').value = '';
      $('#btn-reset-exec').disabled = true;
      $('#reset-input').focus();
    });
    $('#reset-input').addEventListener('input', (e) => {
      $('#btn-reset-exec').disabled = e.target.value.trim() !== 'リセット';
    });
    $('#btn-reset-cancel').addEventListener('click', () => { $('#reset-confirm').hidden = true; });
    $('#btn-reset-exec').addEventListener('click', () => {
      if ($('#reset-input').value.trim() !== 'リセット') return;
      resetProgress($('#reset-flags').checked);
      $('#reset-confirm').hidden = true;
      $('#reset-flags').checked = false;
      renderDashboard();
      toast('学習履歴をリセットしました');
    });

    // 学習記録
    $('#btn-log-save').addEventListener('click', saveLogForm);
    $('#log-date').addEventListener('change', () => { if (isDayKey($('#log-date').value)) fillLogForm($('#log-date').value); });

    // 問題管理
    $('#btn-validate').addEventListener('click', () => handlePaste(false));
    $('#btn-add').addEventListener('click', () => handlePaste(true));
    $('#btn-paste-clear').addEventListener('click', () => { $('#paste-area').value = ''; clear($('#paste-report')); });
    $('#btn-export-all').addEventListener('click', () => {
      downloadJSON(`mb-questions-all-${dateStamp()}.json`, allQuestions);
      toast(`${allQuestions.length} 問をエクスポートしました`);
    });
    $('#btn-export-custom').addEventListener('click', () => {
      if (!customQuestions.length) { toast('追加した問題がありません'); return; }
      downloadJSON(`mb-questions-custom-${dateStamp()}.json`, customQuestions);
      toast(`${customQuestions.length} 問をエクスポートしました`);
    });
    $('#btn-export-backup').addEventListener('click', () => {
      downloadJSON(`mb-backup-${dateStamp()}.json`, {
        format: BACKUP_FORMAT,
        version: 1,
        exportedAt: new Date().toISOString(),
        questions: customQuestions,
        progress,
        studyLog
      });
      toast('バックアップを書き出しました');
    });
    $('#file-import').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      handleImportFile(file);
      e.target.value = '';
    });
    ['#p-theme', '#p-count', '#p-prefix', '#p-category', '#p-difficulty'].forEach(sel => {
      $(sel).addEventListener('input', () => { $('#prompt-area').value = buildPrompt(); });
    });
    $('#btn-copy-prompt').addEventListener('click', async () => {
      const ok = await copyText($('#prompt-area').value);
      toast(ok ? 'プロンプトをコピーしました' : 'コピーできませんでした。欄内を選択して手動でコピーしてください', !ok);
    });
    $('#list-search').addEventListener('input', renderQuestionList);
    $('#list-source').addEventListener('change', renderQuestionList);
    const delAll = $('#btn-delete-all-custom');
    delAll.addEventListener('click', () => armDelete(delAll, 'del:all', `本当に ${customQuestions.length} 件を削除する（もう一度押す）`, () => {
      customQuestions = [];
      persistCustom();
      renderQuestionList();
      delAll.textContent = '追加・上書きした問題をすべて削除';
      toast('追加・上書きした問題をすべて削除しました');
    }));

    // キーボード操作（演習中のみ）
    document.addEventListener('keydown', (e) => {
      if (currentView !== 'practice' || $('#quiz-play').hidden) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (/^[1-9]$/.test(e.key)) {
        const pos = Number(e.key) - 1;
        if (!quiz.answered && pos < quiz.choiceOrder.length) { e.preventDefault(); answer(quiz.choiceOrder[pos]); }
        return;
      }
      const key = e.key.toLowerCase();
      if (key === 'enter' || key === 'arrowright' || key === 'n') {
        // フォーカス中のボタンでの Enter はブラウザ標準のクリックに任せる（二重実行防止）
        if (key === 'enter' && tag === 'BUTTON') return;
        if (quiz.answered) { e.preventDefault(); nextQuestion(); }
        return;
      }
      if (key === 'f') { e.preventDefault(); $('#btn-flag').click(); return; }
      if (key === 'escape') { e.preventDefault(); showResult(); }
    });
  }

  /* ================================================================
   * 学ぶ（勉強用ページ）
   * ================================================================ */
  /** 選択中の試験の学習テーマ・用語集 */
  const studyThemes = () => (Array.isArray(currentExam().themes) ? currentExam().themes : []);
  const glossaryItems = () => (Array.isArray(currentExam().glossary) ? currentExam().glossary : []);
  const GL_CLASSES = ['gl-biz', 'gl-it', 'gl-law'];
  const glossaryState = { field: '' };

  function quizFilterFor(category) {
    return {
      category, feDomain: '', difficulty: '', target: 'all', codeOnly: false,
      order: settings.order, limit: settings.limit
    };
  }

  /** 勉強用ページから、指定カテゴリの演習フィルターへ切り替える */
  function goPracticeWithCategory(category) {
    Object.assign(settings, quizFilterFor(category));
    saveJSON(LS_KEYS.settings, settings);
    setPracticePane('setup');
    showView('practice');
    const card = $('#quiz-setup');
    card.classList.remove('flash');
    void card.offsetWidth; // アニメーションを再実行させる
    card.classList.add('flash');
    toast('出題条件を切り替えました。「演習を開始」で始められます');
    $('#btn-start').focus({ preventScroll: true });
  }

  function renderStudy() {
    const STUDY = studyThemes();
    if (!STUDY.length) {
      $('#syllabus-card').hidden = true;
      clear($('#theme-tabs'));
      clear($('#theme-panel')).append(el('p', { class: 'muted', text: '学習テーマのファイル（study.js / exam-*.js）を読み込めませんでした。同じフォルダにあるか確認してください。' }));
      renderGlossary();
      return;
    }
    const current = STUDY.find(t => t.id === settings.studyTheme) || STUDY[0];
    const tabs = clear($('#theme-tabs'));
    for (const t of STUDY) {
      const active = t.id === current.id;
      tabs.append(el('button', {
        class: 'theme-tab' + (active ? ' is-active' : ''), type: 'button', role: 'tab',
        'aria-selected': String(active),
        onclick: () => {
          settings.studyTheme = t.id;
          saveJSON(LS_KEYS.settings, settings);
          renderStudy();
        }
      }, el('span', { class: 'theme-no', text: t.no || '' }), t.title));
    }
    renderThemePanel(current);
    renderSyllabus();
    renderGlossary();
  }

  /**
   * シラバス対応表（試験パックが syllabus を持つ場合だけ表示）
   *   syllabus: [{ field, major, middle, category?, subs?, topics? }]
   *   subs があれば subCategory がそのいずれかの問題、category だけならその大分類の問題、
   *   どちらもなければ「科目B以外で subCategory が middle と一致する問題」を数える
   */
  function syllabusQuestions(row) {
    return scopedQuestions().filter(q => {
      if (Array.isArray(row.subs)) return row.subs.includes(q.subCategory) && (!row.category || q.category === row.category);
      if (row.category) return q.category === row.category;
      return q.subCategory === row.middle && !q.category.startsWith('科目B');
    });
  }

  function renderSyllabus() {
    const card = $('#syllabus-card');
    const rows = currentExam().syllabus;
    if (!Array.isArray(rows) || !rows.length) { card.hidden = true; return; }
    card.hidden = false;
    card.querySelector('h2').textContent = currentExam().syllabusTitle || 'シラバス対応表（出題範囲の網羅状況）';
    const table = el('table', { class: 'syllabus-table' });
    table.append(el('thead', null, el('tr', null,
      el('th', { text: '分野' }), el('th', { text: '大分類' }), el('th', { text: '中分類（主な内容）' }),
      el('th', { text: '問題数' }), el('th', { text: '学習済み' }), el('th', { class: 'bar-cell', text: '正答率' }), el('th', { text: '' }))));
    const tbody = el('tbody');
    let prevField = null, prevMajor = null, covered = 0, total = 0;
    for (const r of rows) {
      const qs = syllabusQuestions(r);
      const a = aggregate(qs);
      total += 1;
      if (qs.length) covered += 1;
      const showField = r.field !== prevField, showMajor = showField || r.major !== prevMajor;
      prevField = r.field; prevMajor = r.major;
      tbody.append(el('tr', { class: qs.length ? null : 'syl-empty' },
        el('td', { class: 'syl-field', text: showField ? r.field : '' }),
        el('td', { text: showMajor ? r.major : '' }),
        el('td', null, el('span', { class: 'syl-middle', text: r.middle }), r.topics ? el('span', { class: 'syl-topics', text: r.topics }) : null),
        el('td', { class: 'num', text: qs.length ? String(qs.length) : '0（未収録）' }),
        el('td', { class: 'num', text: qs.length ? `${a.attempted}/${qs.length}` : '—' }),
        el('td', { class: 'bar-cell' }, rateBar(a.rate)),
        el('td', null, qs.length ? el('button', {
          class: 'btn btn-outline btn-sm', type: 'button', text: '解く',
          onclick: () => { showView('practice'); startQuiz(shuffle(qs).map(q => q.id)); }
        }) : null)));
    }
    table.append(tbody);
    clear($('#syllabus-table')).append(table);
    $('#syllabus-note').textContent = `${total} 区分のうち ${covered} 区分に問題があります。「解く」でその区分の問題だけを出題します。`;
  }

  function quizButton(theme) {
    const category = theme.quiz ? theme.quiz.category : '';
    const n = filterQuestions(quizFilterFor(category)).length;
    return el('button', {
      class: 'btn btn-primary', type: 'button', disabled: n === 0,
      onclick: () => goPracticeWithCategory(category)
    }, `▶ ${(theme.quiz && theme.quiz.label) || 'このテーマの問題を解く'}（${n}問）`);
  }

  function renderThemePanel(theme) {
    const panel = clear($('#theme-panel'));
    panel.append(
      el('div', { class: 'theme-head' },
        el('div', null,
          el('h2', { text: `${theme.no || ''} ${theme.title}`.trim() }),
          el('p', { class: 'theme-lead', text: theme.lead || '' })),
        quizButton(theme)));

    const sections = Array.isArray(theme.sections) ? theme.sections : [];
    sections.forEach((s, i) => {
      const body = el('div', { class: 'study-body' });
      body.append(el('div', { class: 'study-block study-summary' },
        el('h4', { text: '一言でいうと' }),
        el('p', { text: s.summary || '' })));
      if (Array.isArray(s.points) && s.points.length) {
        const ul = el('ul');
        for (const p of s.points) ul.append(el('li', { text: p }));
        body.append(el('div', { class: 'study-block study-points' }, el('h4', { text: '押さえるポイント' }), ul));
      }
      const figs = [];
      const sf = figureEl(s.figure, s.figureCaption || '図', s.figureCaption);
      if (sf) figs.push(sf);
      if (Array.isArray(s.figures)) {
        for (const f of s.figures) {
          const fe = f && figureEl(f.svg, f.caption || '図', f.caption);
          if (fe) figs.push(fe);
        }
      }
      if (figs.length) body.append(el('div', { class: 'study-block study-figure' }, el('h4', { text: '図で理解する' }), ...figs));
      if (s.pitfall) {
        body.append(el('div', { class: 'study-block study-pitfall' },
          el('h4', { text: 'よくあるつまずき／実務の視点' }),
          el('p', { text: s.pitfall })));
      }
      // 項目ごとの出題ボタン（学習計画の週ごとの演習・模擬試験など）
      const qzs = Array.isArray(s.quizzes) ? s.quizzes : (s.quiz ? [s.quiz] : []);
      if (qzs.length) {
        const row = el('div', { class: 'btn-row section-quiz' });
        for (const qz of qzs) {
          const n = sectionQuizCount(qz);
          row.append(el('button', {
            class: qz.limitMin ? 'btn btn-primary' : 'btn btn-outline', type: 'button', disabled: n === 0,
            onclick: () => { showView('practice'); startQuiz(sectionQuizIds(qz), { limitMin: qz.limitMin, title: qz.label }); }
          }, `▶ ${qz.label}（${n}問${qz.limitMin ? `・${qz.limitMin}分` : ''}）`));
        }
        body.append(row);
      }
      const det = el('details', { class: 'study-section', open: i === 0 },
        el('summary', null, el('span', { class: 'sec-no', text: String(i + 1) }), s.title || ''),
        body);
      // 項目を開いたら「学んだ項目」として今日の記録に残す（最初から開いている項目も、読み進めた操作で記録）
      const logThis = () => logRead(`${currentExam().label}：${theme.title}／${s.title || ''}`);
      det.querySelector('summary').addEventListener('click', () => { if (!det.open) logThis(); });
      body.addEventListener('click', logThis, { once: true });
      panel.append(det);
    });

    panel.append(el('div', { class: 'theme-foot' },
      el('span', { class: 'muted', text: '読み終えたら、同じテーマの問題で理解度を確認しましょう。' }),
      quizButton(theme)));
  }

  function renderGlossary() {
    const GLOSSARY = glossaryItems();
    const fields = Array.from(new Set(GLOSSARY.map(g => g.field).filter(Boolean)));
    const chips = clear($('#glossary-chips'));
    for (const f of ['', ...fields]) {
      const active = glossaryState.field === f;
      chips.append(el('button', {
        class: 'chip' + (active ? ' is-active' : ''), type: 'button', 'aria-pressed': String(active),
        onclick: () => { glossaryState.field = f; renderGlossary(); }
      }, f || 'すべて'));
    }
    const term = $('#glossary-search').value.trim().toLowerCase();
    const list = clear($('#glossary-list'));
    let shown = 0;
    for (const g of GLOSSARY) {
      if (glossaryState.field && g.field !== glossaryState.field) continue;
      if (term) {
        const hay = `${g.term} ${g.reading || ''} ${g.desc} ${g.field}`.toLowerCase();
        if (!hay.includes(term)) continue;
      }
      shown += 1;
      list.append(el('div', { class: 'gl-item' },
        el('dt', null, g.term, el('span', { class: `gl-field ${GL_CLASSES[fields.indexOf(g.field) % GL_CLASSES.length] || 'gl-biz'}`, text: g.field })),
        el('dd', { text: g.desc })));
    }
    $('#glossary-count').textContent = shown ? `${shown} 語` : '該当する用語がありません';
  }

  /* ================================================================
   * 起動
   * ================================================================ */
  function init() {
    bindEvents();
    $('#glossary-search').addEventListener('input', renderGlossary);
    applyExamPromptDefaults();
    renderExamSwitch();
    refreshSetup();
    setPracticePane('setup');
    showView(settings.view || 'study');
    if (!BUILTIN.length) toast('questions.js を読み込めませんでした。同じフォルダにあるか確認してください', true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // オフライン対応（https / localhost で開いたときだけ。file:// では何もしない）
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Service Worker の登録に失敗:', e));
    });
  }
})();
