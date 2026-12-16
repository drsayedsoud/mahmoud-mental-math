/* ============================================================
   حساب ذهني مع محمود — لعبة الحساب الذهني (الصف الثاني)
   ============================================================ */
'use strict';

const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = n => String(n).replace(/\d/g, d => AR[+d]);
const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = rnd(i + 1); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const $ = s => document.querySelector(s);
const app = $('#app');

/* ---------------- state ---------------- */
const KEY = 'mhm_math_v1';
const MODULES = [
  {id:'make10',  emo:'🔟', lbl:'كوّن العشرة',      tag:'اختار العددين اللي يعملوا ١٠'},
  {id:'swap',    emo:'🔁', lbl:'رتّب الأعداد',     tag:'خاصية الإبدال'},
  {id:'parens',  emo:'( )', lbl:'الأقواس',          tag:'حطّ الأقواس صح'},
  {id:'splitadd',emo:'🌳', lbl:'فكّك في الجمع',    tag:'فصل الأعداد'},
  {id:'splitsub',emo:'➖', lbl:'فكّك في الطرح',    tag:'فصل الأعداد'},
  {id:'exercises',emo:'📝', lbl:'تمارين الدرس',    tag:'صل • أكمل • اكتشف الخطأ'},
  {id:'word',    emo:'🏞️', lbl:'مسائل حياتية',     tag:'الحديقة والحوض والفصل'},
  {id:'challenge',emo:'⏱️', lbl:'التحدي المختلط',  tag:'٦٠ ثانية ونجوم'},
  {id:'progress',emo:'🏅', lbl:'تقدّمي',           tag:'النجوم والشارات'}
];
let state = { stars:0, done:{}, best:0, plays:0 };
try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); state = Object.assign(state, s); } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
function addStars(n) { state.stars += n; save(); paintStars(); }
function paintStars() { const b = $('#starCount'); if (b) b.textContent = ar(state.stars); }
function markDone(id) { if (!state.done[id]) { state.done[id] = true; save(); } }
function doneCount() { return MODULES.filter(m => m.id !== 'progress' && state.done[m.id]).length; }
function totalModules() { return MODULES.filter(m => m.id !== 'progress').length; }

/* ---------------- audio ---------------- */
const Audio2 = {
  manifest: {}, ready: false, cur: null, queue: [],
  async init() {
    try { this.manifest = await (await fetch('audio/manifest.json', {cache:'force-cache'})).json(); } catch (e) { this.manifest = {}; }
    this.ready = true;
  },
  play(key) {
    if (!this.manifest[key]) return false;
    try { if (this.cur) this.cur.pause(); this.cur = new Audio('audio/' + this.manifest[key]); this.cur.play().catch(() => {}); return true; } catch (e) { return false; }
  },
  seq(keys) { this.queue = keys.slice(); this._next(); },
  _next() {
    const k = this.queue.shift();
    if (!k) return;
    if (!this.manifest[k]) { this._next(); return; }
    try {
      const a = new Audio('audio/' + this.manifest[k]);
      a.onended = () => this._next();
      a.onerror = () => this._next();
      a.play().catch(() => this._next());
    } catch (e) { this._next(); }
  },
  readProblem(parts) {
    const keys = [];
    parts.forEach((p, i) => { if (i) keys.push(p.op === '-' ? 'minus' : 'plus'); keys.push('n' + p.n); });
    keys.push('equals'); keys.push('howmuch');
    this.seq(keys);
  }
};
const say = key => Audio2.play(key);

/* ---------------- tiny UI helpers ---------------- */
function h(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 1800); }
function confetti(n) {
  n = n || 26;
  const box = $('#confetti');
  const colors = ['#2f7cf6','#ffd23f','#22c55e','#ff7ab6','#8b5cf6','#14b8a6'];
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.style.left = rnd(100) + 'vw';
    p.style.background = colors[rnd(colors.length)];
    p.style.animationDuration = (1.1 + Math.random() * 0.9) + 's';
    p.style.animationDelay = (Math.random() * 0.35) + 's';
    box.appendChild(p);
    setTimeout(() => p.remove(), 2400);
  }
}
function screen(html, cls) { app.innerHTML = ''; const s = h('<section class="screen ' + (cls || '') + '">' + html + '</section>'); app.appendChild(s); return s; }
function backBtn() { return '<button class="back" data-act="home">→ الرئيسية</button>'; }
function header(title, sub) { return backBtn() + '<h1 class="title">' + title + '</h1>' + (sub ? '<h2 class="sub">' + sub + '</h2>' : ''); }
function showFeedback(container, text, good) {
  let f = container.querySelector('.feedback');
  if (!f) { f = h('<div class="feedback"></div>'); container.appendChild(f); }
  f.textContent = text; f.className = 'feedback ' + (good ? 'good' : 'bad');
}

/* ---------------- keypad ---------------- */
function keypad(onSubmit, opts) {
  opts = opts || {};
  let val = '';
  const wrap = h('<div><div class="answer-box" id="ansBox">؟</div><div class="keypad">' +
    [1,2,3,4,5,6,7,8,9].map(d => '<button class="key" data-d="' + d + '" aria-label="اكتب ' + ar(d) + '">' + ar(d) + '</button>').join('') +
    '<button class="key del" data-d="del" aria-label="امسح">⌫</button><button class="key" data-d="0" aria-label="اكتب ' + ar(0) + '">' + ar(0) + '</button><button class="key ok" data-d="ok" aria-label="تحقّق">✓</button></div></div>');
  const box = wrap.querySelector('#ansBox');
  const paint = () => { box.textContent = val ? ar(val) : '؟'; };
  wrap.addEventListener('click', e => {
    const b = e.target.closest('.key'); if (!b) return;
    const d = b.dataset.d;
    if (d === 'del') { val = val.slice(0, -1); paint(); return; }
    if (d === 'ok') {
      if (!val) return;
      const ok = onSubmit(parseInt(val, 10));
      if (ok) {
        wrap.innerHTML = '<div class="done-chip">✓ ' + ar(val) + '</div>';
        return;
      }
      box.classList.add('shake'); setTimeout(() => box.classList.remove('shake'), 420); val = ''; paint();
      return;
    }
    if (val.length >= (opts.maxLen || 3)) return;
    val += d; paint();
  });
  return wrap;
}

/* ---------------- pair task ---------------- */
function pairTask(host, numbers, target, onSolved, onWrong) {
  let picked = [];
  const tilesWrap = h('<div class="tiles"></div>');
  shuffle(numbers.slice()).forEach(n => {
    tilesWrap.appendChild(h('<button class="tile" data-v="' + n + '">' + ar(n) + '</button>'));
  });
  host.appendChild(tilesWrap);
  tilesWrap.addEventListener('click', e => {
    const b = e.target.closest('.tile'); if (!b || b.classList.contains('ghost')) return;
    const v = parseInt(b.dataset.v, 10);
    if (b.classList.contains('sel')) { b.classList.remove('sel'); picked = picked.filter(x => x.v !== v); return; }
    b.classList.add('sel'); picked.push({v: v, b: b});
    if (picked.length === 2) {
      const sum = picked[0].v + picked[1].v;
      const good = target === 'ten' ? (sum === 10) : (sum >= 10 && sum % 10 === 0);
      const a = picked[0], c = picked[1];
      picked = [];
      if (good) {
        a.b.classList.add('ten'); c.b.classList.add('ten');
        a.b.textContent = '١٠'; c.b.classList.add('ghost');
        setTimeout(() => onSolved(a.v, c.v, sum), 520);
      } else {
        a.b.classList.add('shake'); c.b.classList.add('shake');
        say('wrongpair');
        if (onWrong) onWrong(sum);
        setTimeout(() => { a.b.classList.remove('shake', 'sel'); c.b.classList.remove('shake', 'sel'); }, 500);
      }
    }
  });
  return tilesWrap;
}

/* ============================================================
   HOME
   ============================================================ */
function homeScreen() {
  const cards = MODULES.map(m => {
    const done = !!state.done[m.id];
    const cls = 'card' + (done ? ' done' : '') + (m.id === 'challenge' ? ' challenge' : '');
    return '<button class="' + cls + '" data-mod="' + m.id + '">' +
      '<span class="emo">' + m.emo + '</span>' +
      '<span class="lbl">' + m.lbl + '</span>' +
      '<span class="tag">' + (done ? '✓ خلصتها' : m.tag) + '</span></button>';
  }).join('');
  const s = screen('<h1 class="title">يا هلا يا محمود! 👋</h1>' +
    '<h2 class="sub">الحساب الذهني — طرق بتخلي الحساب لعب</h2>' +
    '<div class="stat"><span>نجومك</span><b>⭐ ' + ar(state.stars) + '</b></div>' +
    '<div class="grid">' + cards + '</div>' +
    '<div class="install-card hidden" id="installCard">' +
    '<div class="ic-emo">📲</div>' +
    '<div class="ic-txt"><b>ثبّت اللعبة على شاشتك</b><span id="installHint">دوس وهتلاقي اللعبة على شاشتك</span></div>' +
    '<button class="ic-btn" data-install>تثبيت</button>' +
    '</div>');
  s.addEventListener('click', e => {
    if (e.target.closest('[data-install]')) { Install.start(); return; }
    const b = e.target.closest('[data-mod]'); if (!b) return;
    openModule(b.dataset.mod);
  });
  Install.refresh();
}
function openModule(id) {
  if (id === 'make10') return startMake10();
  if (id === 'swap') return startSwap();
  if (id === 'parens') return startParens();
  if (id === 'splitadd') return startSplit('add');
  if (id === 'splitsub') return startSplit('sub');
  if (id === 'exercises') return startExercises();
  if (id === 'word') return startWord();
  if (id === 'challenge') return startChallenge();
  if (id === 'progress') return startProgress();
  homeScreen();
}
function finishScreen(title, nextId, nextLabel, extra) {
  markDone(currentModule);
  addStars(3);
  confetti(40);
  const s = screen('<div style="text-align:center;padding:18px 6px">' +
    '<div style="font-size:64px">🏆</div>' +
    '<h1 class="title">' + title + '</h1>' +
    '<div class="stars-row">⭐⭐⭐</div>' +
    (extra || '') +
    '<div class="center">' +
    (nextId ? '<button class="speak-btn" data-mod="' + nextId + '">' + nextLabel + ' ←</button>' : '') +
    '<button class="back" data-act="home">الرئيسية</button></div></div>');
  s.addEventListener('click', e => {
    const b = e.target.closest('[data-mod]'); if (b) openModule(b.dataset.mod);
  });
  say('finish');
}
let currentModule = 'make10';

/* ============================================================
   1) كوّن العشرة
   ============================================================ */
const MAKE10 = [{a:6,b:13,c:4},{a:8,b:5,c:2},{a:7,b:9,c:3},{a:9,b:14,c:1},{a:5,b:6,c:5},{a:4,b:8,c:6}];
function startMake10() {
  currentModule = 'make10';
  let i = 0;
  const s = screen(header('كوّن العشرة', 'دوّر على العددين اللي مجموعهم ١٠') + '<div class="stage" id="stage"></div>');
  const stage = s.querySelector('#stage');
  function round() {
    if (i >= MAKE10.length) return finishScreen('خلصت كوّن العشرة!', 'swap', 'التالي: رتّب الأعداد');
    const r = MAKE10[i];
    stage.innerHTML = '<div class="problem"><span class="num">' + ar(r.a) + '</span> + <span class="num">' + ar(r.b) + '</span> + <span class="num">' + ar(r.c) + '</span></div>' +
      '<div class="hint">👇 دوس على العددين اللي بيعملوا ١٠</div>' +
      '<div class="center"><button class="speak-btn" data-say="maketen">🔊 اسمعني</button></div>' +
      '<div id="pairHost"></div><div id="step2"></div>';
    Audio2.seq(['n' + r.a, 'plus', 'n' + r.b, 'plus', 'n' + r.c, 'maketen']);
    pairTask(stage.querySelector('#pairHost'), [r.a, r.b, r.c], 'ten', function (x, y) {
      say('goodten');
      const leftover = [r.a, r.b, r.c].filter(function (n) { return n !== x && n !== y; })[0];
      stage.querySelector('#pairHost').innerHTML = '<div class="problem">' + ar(x) + ' + ' + ar(y) + ' = <b style="color:#0c6b32">١٠</b></div>';
      const step2 = stage.querySelector('#step2');
      step2.innerHTML = '<div class="problem" style="margin-top:10px">١٠ + ' + ar(leftover) + ' = ؟</div>' +
        '<div class="hint">زوّد العدد اللي فاضل على العشرة</div>';
      Audio2.seq(['goodten', 'n10', 'plus', 'n' + leftover, 'howmuch']);
      step2.appendChild(keypad(function (v) {
        if (v === 10 + leftover) {
          say('correct'); addStars(1); i++; confetti(14);
          setTimeout(round, 500); return true;
        }
        say('wrong'); showFeedback(step2, 'حاول تاني 💪', false); return false;
      }));
    });
  }
  round();
}

/* ============================================================
   2) رتّب الأعداد (الإبدال)
   ============================================================ */
const SWAP = [[7,4,3],[8,5,2],[6,9,4],[9,3,7]];
function startSwap() {
  currentModule = 'swap';
  let i = 0;
  const s = screen(header('رتّب الأعداد', 'خاصية الإبدال: غيّر الترتيب والنتيجة زي ما هي') + '<div class="stage" id="stage"></div>');
  const stage = s.querySelector('#stage');
  function round() {
    if (i >= SWAP.length) return finishScreen('تمام! عرفت ترتّب صح', 'parens', 'التالي: الأقواس');
    const nums = SWAP[i];
    const slots = [null, null];
    stage.innerHTML = '<div class="hint">اختار العددين اللي يبدأوا المسألة ويعملوا ١٠</div>' +
      '<div class="tiles" id="slots">' +
      '<button class="tile slot" data-slot="0">؟</button><button class="tile slot" data-slot="1">؟</button>' +
      '</div><div class="tiles" id="pool">' +
      nums.map(function (n, k) { return '<button class="tile" data-pool="' + k + '">' + ar(n) + '</button>'; }).join('') +
      '</div><div class="center"><button class="speak-btn" data-say="reorder">🔊 اسمعني</button></div>' +
      '<div id="step2"></div>';
    say('reorder');
    const slotsEl = stage.querySelector('#slots');
    stage.addEventListener('click', function (e) {
      const p = e.target.closest('[data-pool]');
      const sl = e.target.closest('[data-slot]');
      if (p && !p.classList.contains('ghost')) {
        const idx = slots.findIndex(function (v) { return v === null; });
        if (idx < 0) return;
        const n = nums[parseInt(p.dataset.pool, 10)];
        slots[idx] = {n: n, from: p};
        const slotBtn = slotsEl.children[idx];
        slotBtn.textContent = ar(n); slotBtn.classList.add('filled');
        p.classList.add('ghost');
        if (slots[0] && slots[1]) check();
      } else if (sl && sl.classList.contains('filled')) {
        const idx = parseInt(sl.dataset.slot, 10);
        if (!slots[idx]) return;
        slots[idx].from.classList.remove('ghost');
        slots[idx] = null;
        sl.textContent = '؟'; sl.classList.remove('filled');
      }
    });
    function reset() {
      slotsEl.classList.add('shake');
      setTimeout(function () {
        slotsEl.classList.remove('shake');
        for (let k = 0; k < 2; k++) { if (slots[k]) { slots[k].from.classList.remove('ghost'); slots[k] = null; } }
        Array.from(slotsEl.children).forEach(function (b) { b.textContent = '؟'; b.classList.remove('filled'); });
      }, 520);
    }
    function check() {
      const a = slots[0].n, b = slots[1].n;
      if (a + b !== 10) { say('wrongpair'); reset(); return; }
      const rest = nums.filter(function (n) { return n !== a && n !== b; })[0];
      say('goodten');
      const step2 = stage.querySelector('#step2');
      step2.innerHTML = '<div class="problem" style="margin-top:12px">' + ar(a) + ' + ' + ar(b) + ' = ١٠، وبعدين ١٠ + ' + ar(rest) + ' = ؟</div>';
      Audio2.seq(['n' + a, 'plus', 'n' + b, 'n10', 'plus', 'n' + rest, 'howmuch']);
      step2.appendChild(keypad(function (v) {
        if (v === 10 + rest) { say('correct'); addStars(1); i++; confetti(14); setTimeout(round, 500); return true; }
        say('wrong'); showFeedback(step2, 'حاول تاني 💪', false); return false;
      }));
    }
  }
  round();
}

/* ============================================================
   3) الأقواس
   ============================================================ */
const PARENS = [[20,7,3],[16,13,7],[15,12,8],[40,9,11]];
function startParens() {
  currentModule = 'parens';
  let i = 0;
  const s = screen(header('الأقواس', 'حطّ الأقواس حوالين العددين اللي يعملوا عشرة أو عشرين') + '<div class="stage" id="stage"></div>');
  const stage = s.querySelector('#stage');
  function round() {
    if (i >= PARENS.length) return finishScreen('برافو! الأقواس بقت سهلة', 'splitadd', 'التالي: فكّك في الجمع');
    const n = PARENS[i];
    stage.innerHTML = '<div class="hint">دوس على المكان اللي تحب تحط فيه الأقواس</div>' +
      '<div class="tiles expr" id="expr">' +
      '<button class="tile" disabled aria-label="العدد ' + ar(n[0]) + '">' + ar(n[0]) + '</button>' +
      '<button class="tile slot" data-gap="0" aria-label="حطّ الأقواس هنا">( )</button>' +
      '<button class="tile" disabled aria-label="العدد ' + ar(n[1]) + '">' + ar(n[1]) + '</button>' +
      '<button class="tile slot" data-gap="1" aria-label="حطّ الأقواس هنا">( )</button>' +
      '<button class="tile" disabled aria-label="العدد ' + ar(n[2]) + '">' + ar(n[2]) + '</button>' +
      '</div><div class="center"><button class="speak-btn" data-say="parens">🔊 اسمعني</button></div>' +
      '<div id="step2"></div>';
    say('parens');
    const expr = stage.querySelector('#expr');
    expr.addEventListener('click', function (e) {
      const g = e.target.closest('[data-gap]'); if (!g) return;
      const k = parseInt(g.dataset.gap, 10);
      const sum = n[k] + n[k + 1];
      if (sum >= 10 && sum % 10 === 0) {
        say('goodten');
        const inside = ar(n[k]) + ' + ' + ar(n[k + 1]);
        const outside = k === 0 ? '(' + inside + ') + ' + ar(n[2]) : ar(n[0]) + ' + (' + inside + ')';
        const total = n[0] + n[1] + n[2];
        const step2 = stage.querySelector('#step2');
        step2.innerHTML = '<div class="problem" style="margin-top:12px">' + outside + ' = ؟</div>' +
          '<div class="hint">' + ar(n[k]) + ' + ' + ar(n[k + 1]) + ' = ' + ar(sum) + '، وبعدين زوّد الباقي</div>';
        Audio2.seq(['goodten', 'n' + n[k], 'plus', 'n' + n[k + 1], 'n' + sum, 'howmuch']);
        step2.appendChild(keypad(function (v) {
          if (v === total) { say('correct'); addStars(1); i++; confetti(14); setTimeout(round, 500); return true; }
          say('wrong'); showFeedback(step2, 'حاول تاني 💪', false); return false;
        }));
      } else {
        say('wrongpair');
        g.classList.add('shake');
        setTimeout(function () { g.classList.remove('shake'); }, 500);
      }
    });
  }
  round();
}

/* ============================================================
   4) فصل الأعداد (جمع وطرح)
   ============================================================ */
const SPLIT_ADD = [{big:48,small:7},{big:36,small:8},{big:24,small:8,mode:'big'},{big:27,small:5},{big:37,small:5,mode:'big'},{big:58,small:6},{big:45,small:9}];
const SPLIT_SUB = [{big:52,small:7},{big:63,small:8},{big:41,small:6},{big:75,small:9},{big:84,small:7}];
function startSplit(kind) {
  const isAdd = kind === 'add';
  currentModule = isAdd ? 'splitadd' : 'splitsub';
  const data = isAdd ? SPLIT_ADD : SPLIT_SUB;
  let i = 0;
  const s = screen(header(isAdd ? 'فكّك في الجمع' : 'فكّك في الطرح',
    isAdd ? 'فكّك العدد الصغير عشان نكمّل للعشرة' : 'فكّك العدد الصغير عشان ننزل لعشرة كاملة') + '<div class="stage" id="stage"></div>');
  const stage = s.querySelector('#stage');
  const subEl = s.querySelector('h2.sub');
  function setSub(txt) { if (subEl) subEl.textContent = txt; }
  function round() {
    if (i >= data.length) {
      return finishScreen(isAdd ? 'عرفت تفكّك في الجمع!' : 'عرفت تفكّك في الطرح!',
        isAdd ? 'splitsub' : 'exercises', isAdd ? 'التالي: فكّك في الطرح' : 'التالي: تمارين الدرس');
    }
    const r = data[i];
    if (isAdd && r.mode === 'big') return bigRound(r);
    setSub(isAdd ? 'فكّك العدد الصغير عشان نكمّل للعشرة' : 'فكّك العدد الصغير عشان ننزل لعشرة كاملة');
    const need = isAdd ? (10 - (r.big % 10)) % 10 : (r.big % 10);
    const rest = r.small - need;
    const roundBig = isAdd ? r.big + need : r.big - need;
    const total = isAdd ? r.big + r.small : r.big - r.small;
    const op = isAdd ? '+' : '−';
    stage.innerHTML = '<div class="problem"><span class="num">' + ar(r.big) + '</span> ' + op + ' <span class="num">' + ar(r.small) + '</span></div>' +
      '<div class="hint">' + (isAdd ? 'نفكّك ' + ar(r.small) + ' لعددين: الأول يوصّلنا لعشرة كاملة' : 'نفكّك ' + ar(r.small) + ': الأول ينزّلنا لعشرة كاملة') + '</div>' +
      '<div class="center"><button class="speak-btn" data-say="split">🔊 اسمعني</button></div>' +
      '<div id="s1"></div><div id="s2"></div><div id="s3"></div>';
    say('split');
    const s1 = stage.querySelector('#s1');
    s1.innerHTML = '<div class="problem" style="font-size:26px;margin-top:10px">كام محتاجين عشان ' + ar(r.big) + ' تبقى ' + ar(roundBig) + '؟</div>';
    Audio2.seq(['n' + r.big, isAdd ? 'plus' : 'minus', 'howmuch']);
    s1.appendChild(keypad(function (v) {
      if (v !== need) { say('wrong'); showFeedback(s1, 'حاول تاني 💪', false); return false; }
      say('correct'); addStars(1);
      const s2 = stage.querySelector('#s2');
      s2.innerHTML = '<div class="problem" style="font-size:26px;margin-top:14px">تمام! وكام فاضل من ' + ar(r.small) + '؟</div>';
      s2.appendChild(keypad(function (v2) {
        if (v2 !== rest) { say('wrong'); showFeedback(s2, 'حاول تاني 💪', false); return false; }
        say('correct'); addStars(1);
        const s3 = stage.querySelector('#s3');
        const line = isAdd
          ? ar(r.big) + ' + ' + ar(need) + ' = ' + ar(roundBig) + '، وبعدين ' + ar(roundBig) + ' + ' + ar(rest) + ' = ؟'
          : ar(r.big) + ' − ' + ar(need) + ' = ' + ar(roundBig) + '، وبعدين ' + ar(roundBig) + ' − ' + ar(rest) + ' = ؟';
        s3.innerHTML = '<div class="problem" style="font-size:26px;margin-top:14px">' + line + '</div>';
        s3.appendChild(keypad(function (v3) {
          if (v3 !== total) { say('wrong'); showFeedback(s3, 'حاول تاني 💪', false); return false; }
          say('correct'); addStars(1); i++; confetti(16);
          setTimeout(round, 600); return true;
        }));
        return true;
      }));
      return true;
    }));
  }
  function bigRound(r) {
    setSub('فكّك العدد الكبير لعشرات وآحاد');
    const tens = Math.floor(r.big / 10) * 10;
    const ones = r.big % 10;
    const inner = ones + r.small;
    const total = r.big + r.small;
    stage.innerHTML = '<div class="problem"><span class="num">' + ar(r.big) + '</span> + <span class="num">' + ar(r.small) + '</span></div>' +
      '<div class="hint">دلوقتي نفكّك العدد الكبير ' + ar(r.big) + '</div>' +
      '<div class="center"><button class="speak-btn" data-say="splitbig">🔊 اسمعني</button></div>' +
      '<div id="b1"></div><div id="b2"></div><div id="b3"></div>';
    say('splitbig');
    const b1 = stage.querySelector('#b1');
    b1.innerHTML = '<div class="problem" style="font-size:26px;margin-top:10px">' + ar(r.big) + ' = ' + ar(tens) + ' + ⬜</div>';
    b1.appendChild(keypad(function (v) {
      if (v !== ones) { say('wrong'); showFeedback(b1, 'حاول تاني 💪', false); return false; }
      say('correct'); addStars(1);
      const b2 = stage.querySelector('#b2');
      b2.innerHTML = '<div class="problem" style="font-size:26px;margin-top:14px">' + ar(ones) + ' + ' + ar(r.small) + ' = ؟</div>';
      b2.appendChild(keypad(function (v2) {
        if (v2 !== inner) { say('wrong'); showFeedback(b2, 'حاول تاني 💪', false); return false; }
        say('correct'); addStars(1);
        const b3 = stage.querySelector('#b3');
        b3.innerHTML = '<div class="problem" style="font-size:26px;margin-top:14px">' + ar(tens) + ' + ' + ar(inner) + ' = ؟</div>';
        b3.appendChild(keypad(function (v3) {
          if (v3 !== total) { say('wrong'); showFeedback(b3, 'حاول تاني 💪', false); return false; }
          say('correct'); addStars(1); i++; confetti(16);
          setTimeout(round, 600); return true;
        }));
        return true;
      }));
      return true;
    }));
  }
  round();
}

/* ============================================================
   5) تمارين الدرس: صل / أكمل / أعداد ناقصة / اكتشف الخطأ
   ============================================================ */
const MATCH_PAIRS = [['١٢ + ١٨','١٨ + ١٢'],['٣ + ١١ + ٧','٣ + ٧ + ١١'],['٩ + ١٧','١٧ + ٩'],['٢٠ + ٦ + ٤','٢٠ + ٤ + ٦']];
const FILLS = [
  {text:'٦ + ١٣ = ١٣ + ⬜', ans:6, hint:'خاصية الإبدال: نفس الأعداد بترتيب تاني'},
  {text:'٨ + ٩ + ٢ = ٨ + ٢ + ⬜', ans:9, hint:'رتّب بحيث ٨ + ٢ يعملوا ١٠'},
  {text:'٢٠ + ٥ + ٥ = ⬜ + ٢٠', ans:10, hint:'٥ + ٥ = ١٠'}
];
const MISSING = [
  {text:'(٩ + ٧) + ١٣ = ٩ + (٧ + ⬜)', ans:13, hint:'نفس الأعداد، الأقواس بس اللي اتنقلت'},
  {text:'(١١ + ٨) + ١٢ = ١١ + (٨ + ⬜)', ans:12, hint:'نفس الأعداد، الأقواس بس اللي اتنقلت'}
];
const ERRORS = [
  {expr:'١٦ + ٢٤ + ٦', steps:['= ١٦ + (٢٤ + ٦)','= ١٦ + ٢٠','= ٣٦'], wrong:1, why:'٢٤ + ٦ = ٣٠ مش ٢٠، فالناتج ٤٦'},
  {expr:'٤٥ + ١٥ + ٥', steps:['= ٤٥ + (١٥ + ٥)','= ٤٥ + ٢٠','= ٧٥'], wrong:2, why:'٤٥ + ٢٠ = ٦٥ مش ٧٥'}
];
function startExercises() {
  currentModule = 'exercises';
  const s = screen(header('تمارين الدرس', 'صل • أكمل • أعداد ناقصة • اكتشف الخطأ') + '<div class="stage" id="stage"></div>');
  const stage = s.querySelector('#stage');
  const subEl = s.querySelector('h2.sub');
  function setSub(txt) { if (subEl) subEl.textContent = txt; }
  let stageIdx = 0;
  function next() {
    stageIdx++;
    if (stageIdx === 1) return matchGame();
    if (stageIdx === 2) return fillGame();
    if (stageIdx === 3) return missingGame();
    if (stageIdx === 4) return errorGame();
    return finishScreen('خلصت كل التمارين!', 'word', 'التالي: مسائل حياتية');
  }
  function matchGame() {
    setSub('صل كل عملية بالعملية اللي تساويها');
    const right = shuffle(MATCH_PAIRS.map(function (p, k) { return {t: p[1], k: k}; }));
    stage.innerHTML = '<div class="hint">صل كل عملية بالعملية اللي تساويها</div><div class="match"><div class="col" id="left">' +
      MATCH_PAIRS.map(function (p, k) { return '<button class="match-item" data-side="l" data-k="' + k + '">' + p[0] + '</button>'; }).join('') +
      '</div><div class="col" id="right">' +
      right.map(function (o) { return '<button class="match-item" data-side="r" data-k="' + o.k + '">' + o.t + '</button>'; }).join('') +
      '</div></div><div id="mfb"></div>';
    let selL = null, matched = 0;
    stage.addEventListener('click', function (e) {
      const b = e.target.closest('.match-item'); if (!b || b.classList.contains('matched')) return;
      if (b.dataset.side === 'l') {
        if (selL) selL.classList.remove('sel');
        selL = b; b.classList.add('sel');
        return;
      }
      if (!selL) { toast('اختار من الشمال الأول'); return; }
      if (selL.dataset.k === b.dataset.k) {
        selL.classList.remove('sel'); selL.classList.add('matched'); b.classList.add('matched');
        selL = null; matched++; say('correct'); addStars(1);
        if (matched === MATCH_PAIRS.length) { confetti(20); setTimeout(next, 700); }
      } else {
        say('wrongpair'); b.classList.add('shake');
        const tmp = selL; tmp.classList.remove('sel'); selL = null;
        setTimeout(function () { b.classList.remove('shake'); }, 500);
      }
    });
  }
  function fillGame() {
    setSub('أكمل العدد الناقص');
    let k = 0;
    function one() {
      if (k >= FILLS.length) return next();
      const f = FILLS[k];
      stage.innerHTML = '<div class="hint">' + f.hint + '</div><div class="problem" style="font-size:30px">' + f.text + '</div><div id="k"></div>';
      const kk = stage.querySelector('#k');
      kk.appendChild(keypad(function (v) {
        if (v === f.ans) { say('correct'); addStars(1); k++; confetti(10); setTimeout(one, 500); return true; }
        say('wrong'); showFeedback(kk, 'حاول تاني 💪', false); return false;
      }));
    }
    one();
  }
  function missingGame() {
    setSub('الأعداد الناقصة — نفس الأعداد والأقواس بتتحرك');
    let k = 0;
    function one() {
      if (k >= MISSING.length) return next();
      const f = MISSING[k];
      stage.innerHTML = '<div class="hint">' + f.hint + '</div><div class="problem" style="font-size:30px">' + f.text + '</div><div id="k"></div>';
      const kk = stage.querySelector('#k');
      kk.appendChild(keypad(function (v) {
        if (v === f.ans) { say('correct'); addStars(1); k++; confetti(10); setTimeout(one, 500); return true; }
        say('wrong'); showFeedback(kk, 'حاول تاني 💪', false); return false;
      }));
    }
    one();
  }
  function errorGame() {
    setSub('اكتشف الخطأ في الحل');
    let k = 0;
    function one() {
      if (k >= ERRORS.length) return next();
      const it = ERRORS[k];
      stage.innerHTML = '<div class="hint">اكتشف الخطأ: دوس على السطر الغلط</div>' +
        '<div class="problem" style="font-size:30px;direction:ltr">' + it.expr + '</div>' +
        '<div class="steps" id="steps">' + it.steps.map(function (st, idx) { return '<button class="step" data-i="' + idx + '">' + st + '</button>'; }).join('') + '</div><div id="efb"></div>';
      stage.querySelector('#steps').addEventListener('click', function (e) {
        const b = e.target.closest('.step'); if (!b) return;
        const idx = parseInt(b.dataset.i, 10);
        if (idx === it.wrong) {
          b.classList.add('wrongpick'); say('correct'); addStars(1); k++; confetti(14);
          const fb = stage.querySelector('#efb');
          fb.innerHTML = '<div class="feedback good">أيوه! ' + it.why + '</div>';
          setTimeout(one, 1500);
        } else {
          say('wrong'); b.classList.add('shake');
          setTimeout(function () { b.classList.remove('shake'); }, 450);
        }
      });
    }
    one();
  }
  next();
}

/* ============================================================
   6) مسائل حياتية
   ============================================================ */
const STORIES = [
  {emo:'🌷', text:'في الحديقة ١٦ زهرة صفراء، و٢٣ زهرة حمراء، وفُتحت ٧ زهور حمراء جديدة. كام زهرة في الحديقة؟', nums:[16,23,7], key:'story1'},
  {emo:'🐟', text:'في الحوض الكبير ١٠ سمكات، وفي الحوض الصغير ٢٦ سمكة، وأضفنا ٤ سمكات للصغير. كام سمكة؟', nums:[10,26,4], key:'story2'},
  {emo:'⚽', text:'في فناء المدرسة ٨ تلاميذ من الفصل الأول، و١٣ من الفصل الثاني، ووصل ٧ تلاميذ كمان. كام تلميذ؟', nums:[8,13,7], key:'story3'},
  {emo:'🚌', text:'الأتوبيس فيه ٢٦ راكب، وطلع ٤ راكب، وبعدها طلع ٦ راكب. كام راكب في الأتوبيس؟', nums:[26,4,6], key:'story4'},
  {emo:'📚', text:'المكتبة فيها ١٤ كتاب قصص، و٦ كتب علوم، ووصل ١٦ كتاب جديد. كام كتاب؟', nums:[14,6,16], key:'story5'}
];
function startWord() {
  currentModule = 'word';
  let i = 0;
  const s = screen(header('مسائل حياتية', 'دوّر على العددين اللي يسهّلوا الحساب') + '<div class="stage" id="stage"></div>');
  const stage = s.querySelector('#stage');
  function round() {
    if (i >= STORIES.length) return finishScreen('حليت كل المسائل!', 'challenge', 'التالي: التحدي');
    const st = STORIES[i];
    stage.innerHTML = '<div class="story"><span class="emoji">' + st.emo + '</span>' + st.text + '</div>' +
      '<div class="center" style="margin-top:12px"><button class="speak-btn" data-say="' + st.key + '">🔊 اقرأ لي المسألة</button></div>' +
      '<div class="hint" style="margin-top:12px">دوس على العددين اللي يعملوا عشرة أو عشرين</div>' +
      '<div id="ph"></div><div id="st2"></div>';
    say(st.key);
    pairTask(stage.querySelector('#ph'), st.nums, 'mult', function (x, y, sum) {
      say('goodten');
      const rest = st.nums.filter(function (n) { return n !== x && n !== y; })[0];
      const total = st.nums.reduce(function (a, b) { return a + b; }, 0);
      stage.querySelector('#ph').innerHTML = '<div class="problem">' + ar(x) + ' + ' + ar(y) + ' = ' + ar(sum) + '، وبعدين ' + ar(sum) + ' + ' + ar(rest) + ' = ؟</div>';
      const st2 = stage.querySelector('#st2');
      Audio2.seq(['n' + sum, 'plus', 'n' + rest, 'howmuch']);
      st2.appendChild(keypad(function (v) {
        if (v === total) { say('correct'); addStars(1); i++; confetti(16); setTimeout(round, 600); return true; }
        say('wrong'); showFeedback(st2, 'حاول تاني 💪', false); return false;
      }));
    });
  }
  round();
}

/* ============================================================
   7) التحدي المختلط
   ============================================================ */
function challengeQuestion() {
  const gens = [
    function () { const a = 2 + rnd(8); return {q: ar(a) + ' + ⬜ = ١٠', ans: 10 - a}; },
    function () { const a = 2 + rnd(8); const b = 11 + rnd(9); return {q: ar(a) + ' + ' + ar(b) + ' = ' + ar(b) + ' + ⬜', ans: a}; },
    function () { const a = 11 + rnd(15); return {q: '١٠ + ' + ar(a) + ' = ؟', ans: 10 + a}; },
    function () { const b = 30 + rnd(60); const n = 1 + rnd(8); const rest = 1 + rnd(8); return {q: ar(b) + ' + ' + ar(n) + ' = ' + ar(b + n) + '، وبعدين ' + ar(b + n) + ' + ' + ar(rest) + ' = ؟', ans: b + n + rest}; },
    function () { const b = 30 + rnd(60); const n = 1 + rnd(8); const rest = 1 + rnd(8); return {q: ar(b) + ' − ' + ar(n) + ' = ' + ar(b - n) + '، وبعدين ' + ar(b - n) + ' − ' + ar(rest) + ' = ؟', ans: b - n - rest}; },
    function () { const a = 2 + rnd(8); const c = 2 + rnd(8); const b = 11 + rnd(10); return {q: ar(a) + ' + ' + ar(b) + ' + ' + ar(10 - a) + ' = ١٠ + ⬜', ans: b}; },
    function () { const a = 2 + rnd(8); const b = 10 - a; const t = 10 + rnd(3) * 10; return {q: '(' + ar(a) + ' + ' + ar(b) + ') + ' + ar(t) + ' = ؟', ans: 10 + t}; }
  ];
  const g = gens[rnd(gens.length)]();
  const opts = [g.ans];
  const cands = [g.ans + 1, g.ans - 1, g.ans + 10, g.ans - 10, g.ans + 2];
  while (opts.length < 4) {
    const c = cands[rnd(cands.length)];
    if (c > 0 && opts.indexOf(c) < 0) opts.push(c);
  }
  return {q: g.q, ans: g.ans, opts: shuffle(opts)};
}
function startChallenge() {
  currentModule = 'challenge';
  let score = 0, left = 60, q = null, timer = null, over = false;
  const s = screen(header('التحدي المختلط', '٦٠ ثانية — كل إجابة صح بنجمة') +
    '<div class="score-chip"><span id="scoreChip">النقط: ٠</span><span id="timeChip">⏱️ ٦٠</span></div>' +
    '<div class="timer-wrap"><i id="bar"></i></div>' +
    '<div class="stage" id="stage"></div>');
  const stage = s.querySelector('#stage');
  function tick() {
    left--;
    const tc = s.querySelector('#timeChip'); if (tc) tc.textContent = '⏱️ ' + ar(left);
    const bar = s.querySelector('#bar'); if (bar) bar.style.width = Math.max(0, (left / 60) * 100) + '%';
    if (left <= 0) return end();
  }
  function nextQ() {
    if (over) return;
    q = challengeQuestion();
    stage.innerHTML = '<div class="problem" style="font-size:28px">' + q.q + '</div>' +
      '<div class="opts">' + q.opts.map(function (o) { return '<button class="opt" data-v="' + o + '">' + ar(o) + '</button>'; }).join('') + '</div>';
  }
  stage.addEventListener('click', function (e) {
    const b = e.target.closest('.opt'); if (!b || over) return;
    const v = parseInt(b.dataset.v, 10);
    if (v === q.ans) {
      b.classList.add('good'); score++; addStars(1); say('correct');
      const sc = s.querySelector('#scoreChip'); if (sc) sc.textContent = 'النقط: ' + ar(score);
      setTimeout(nextQ, 260);
    } else {
      b.classList.add('bad'); say('wrong');
      Array.from(stage.querySelectorAll('.opt')).forEach(function (o) { if (parseInt(o.dataset.v, 10) === q.ans) o.classList.add('good'); });
      setTimeout(nextQ, 700);
    }
  });
  function end() {
    if (over) return;
    over = true; clearInterval(timer);
    const best = Math.max(state.best || 0, score);
    state.best = best; state.plays = (state.plays || 0) + 1;
    if (score >= 5) markDone('challenge');
    save();
    say('timesup');
    const stars3 = score >= 12 ? '⭐⭐⭐' : score >= 7 ? '⭐⭐' : '⭐';
    const s2 = screen('<div style="text-align:center;padding:16px 6px"><div style="font-size:60px">' + (score >= 7 ? '🎉' : '💪') + '</div>' +
      '<h1 class="title">الوقت خلص!</h1><div class="stars-row">' + stars3 + '</div>' +
      '<div class="stat"><span>نقطك</span><b>' + ar(score) + '</b></div>' +
      '<div class="stat"><span>أحسن نتيجة</span><b>' + ar(best) + '</b></div>' +
      '<div class="center"><button class="speak-btn" data-mod="challenge">العب تاني ↻</button><button class="back" data-act="home">الرئيسية</button></div></div>');
    s2.addEventListener('click', function (e) { const b = e.target.closest('[data-mod]'); if (b) startChallenge(); });
    if (score >= 7) confetti(40);
  }
  timer = setInterval(tick, 1000);
  say('timer');
  nextQ();
}

/* ============================================================
   8) شاشة التقدّم
   ============================================================ */
function startProgress() {
  const dc = doneCount(), tm = totalModules();
  const pct = Math.round((dc / tm) * 100);
  const badges = [
    {emo:'🔟', lbl:'ملك العشرة', on: !!state.done.make10},
    {emo:'🔁', lbl:'نجم الترتيب', on: !!state.done.swap},
    {emo:'( )', lbl:'خبير الأقواس', on: !!state.done.parens},
    {emo:'🌳', lbl:'بطل التفكيك', on: !!state.done.splitadd && !!state.done.splitsub},
    {emo:'🏞️', lbl:'حلّال المسائل', on: !!state.done.word},
    {emo:'⏱️', lbl:'وحش التحدي', on: !!state.done.challenge},
    {emo:'🌟', lbl:'جامع النجوم', on: state.stars >= 50}
  ];
  const s = screen(header('تقدّمي', 'نجومك وشاراتك') +
    '<div class="stat"><span>نجومي</span><b>⭐ ' + ar(state.stars) + '</b></div>' +
    '<div class="stat" style="flex-direction:column;align-items:stretch"><div style="display:flex;justify-content:space-between"><span>المحطات اللي خلصتها</span><b>' + ar(dc) + ' / ' + ar(tm) + '</b></div><div class="bar"><i style="width:' + pct + '%"></i></div></div>' +
    '<div class="stat"><span>أحسن نتيجة في التحدي</span><b>' + ar(state.best || 0) + '</b></div>' +
    '<h2 class="sub" style="margin-top:16px">الشارات</h2><div class="badges">' +
    badges.map(function (b) { return '<div class="badge' + (b.on ? '' : ' locked') + '">' + b.emo + ' ' + b.lbl + '</div>'; }).join('') +
    '</div>');
  return s;
}

/* ============================================================
   INSTALL (PWA)
   ============================================================ */
const Install = {
  deferred: null,
  get standalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  },
  get ios() {
    const ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  },
  get dismissed() { try { return localStorage.getItem('mhm_install_dismissed') === '1'; } catch (e) { return false; } },
  dismiss() { try { localStorage.setItem('mhm_install_dismissed', '1'); } catch (e) {} },
  init() {
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      Install.deferred = e;
      Install.refresh();
    });
    window.addEventListener('appinstalled', () => {
      Install.deferred = null;
      Install.dismiss();
      toast('اتثبتت اللعبة على جهازك 🎉');
      Install.refresh();
    });
    const btn = $('#installBtn');
    if (btn) btn.addEventListener('click', () => Install.start());
    window.addEventListener('load', () => Install.refresh());
  },
  refresh() {
    const btn = $('#installBtn');
    if (btn) btn.classList.toggle('hidden', Install.standalone);
    const card = document.getElementById('installCard');
    if (card) card.classList.toggle('hidden', Install.standalone || Install.dismissed);
    const hint = document.getElementById('installHint');
    if (hint) hint.textContent = Install.deferred ? 'دوس وهتلاقي اللعبة على شاشتك' : (Install.ios ? 'سفاري: مشاركة ← إضافة إلى الشاشة الرئيسية' : 'من قائمة المتصفح: تثبيت التطبيق');
    const label = document.getElementById('installBtnLabel');
    if (label) label.textContent = Install.deferred ? 'ثبّت الآن' : 'إزاي أثبّت';
  },
  async start() {
    if (Install.standalone) { toast('اللعبة متثبتة على جهازك أصلاً 👍'); return; }
    if (Install.deferred) {
      const ev = Install.deferred;
      Install.deferred = null;
      try {
        ev.prompt();
        const choice = await ev.userChoice;
        if (choice && choice.outcome === 'accepted') {
          Install.dismiss();
          toast('تمام! اللعبة هتظهر على شاشتك 🎉');
          Install.refresh();
          return;
        }
        toast('ماشي، لو غيرت رأيك الزر موجود');
        Install.refresh();
        return;
      } catch (e) { /* fall through to instructions */ }
    }
    Install.instructions();
  },
  instructions() {
    const box = document.getElementById('installSheet');
    if (!box) return;
    const ios = Install.ios;
    box.innerHTML = '<div class="sheet-card">' +
      '<div class="sheet-emo">' + (ios ? '🧭' : '📲') + '</div>' +
      '<h3>ثبّت اللعبة على شاشتك</h3>' +
      (ios
        ? '<ol><li>دوس على زرار المشاركة <b>⤴︎</b> تحت في سفاري.</li><li>اختار <b>«إضافة إلى الشاشة الرئيسية»</b>.</li><li>دوس <b>«إضافة»</b>.</li></ol>'
        : '<ol><li>دوس على <b>⋮</b> فوق في المتصفح.</li><li>اختار <b>«تثبيت التطبيق»</b> أو <b>«إضافة إلى الشاشة الرئيسية»</b>.</li><li>أكّد <b>«تثبيت»</b>.</li></ol>') +
      '<button class="sheet-ok" data-sheet-close>تمام</button></div>';
    box.classList.remove('hidden');
  },
  closeSheet() { const b = document.getElementById('installSheet'); if (b) b.classList.add('hidden'); }
};

/* ============================================================
   BOOT
   ============================================================ */
document.addEventListener('click', function (e) {
  const b = e.target.closest('[data-act="home"]');
  if (b) { homeScreen(); return; }
  if (e.target.closest('[data-sheet-close]')) { Install.closeSheet(); return; }
  const sp = e.target.closest('[data-say]');
  if (sp) { say(sp.dataset.say); return; }
});
function boot() {
  paintStars();
  homeScreen();
  const shareBtn = $('#shareBtn');
  if (shareBtn) shareBtn.addEventListener('click', async function () {
    const data = {title: 'حساب ذهني مع محمود', text: 'لعبة الحساب الذهني — الصف الثاني', url: location.href};
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(location.href); toast('اتنسخ اللينك ✂️'); }
    } catch (err) {}
  });
  Install.init();
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
  Audio2.init();
}
boot();
