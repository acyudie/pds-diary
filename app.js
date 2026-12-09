// 우리 PDS 다이어리 (Plan · Do · See)
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged,
  signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut,
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache,
  doc, setDoc, deleteDoc, onSnapshot, collection, query, where, documentId, orderBy, getDocs,
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const VERSION = '1.1';
const fbApp = initializeApp(firebaseConfig);
const auth = initializeAuth(fbApp, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
auth.languageCode = 'ko';
let db;
try {
  db = initializeFirestore(fbApp, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
} catch (e) {
  db = initializeFirestore(fbApp, { localCache: memoryLocalCache() });
}

/* ---------- 기본값 ---------- */
const DEFAULT_CATS = [
  { id: 'work', n: '일·업무', c: '#FFE066' },
  { id: 'study', n: '공부·성장', c: '#9AD0F5' },
  { id: 'health', n: '운동·건강', c: '#A8E6A1' },
  { id: 'family', n: '가족·관계', c: '#FFC59E' },
  { id: 'home', n: '집안일', c: '#E6D3BC' },
  { id: 'rest', n: '휴식·취미', c: '#D7C4F2' },
  { id: 'move', n: '이동', c: '#D5D5D5' },
  { id: 'sleep', n: '수면', c: '#B9C6E8' },
  { id: 'waste', n: '딴짓', c: '#FFB3A7' },
];
const PALETTE = ['#FFE066', '#9AD0F5', '#A8E6A1', '#FFC59E', '#E6D3BC', '#D7C4F2', '#D5D5D5', '#B9C6E8', '#FFB3A7', '#8FE3D8', '#C9E265', '#F5C2E7'];
const DEF = { name: '', dayStart: 3, font: 'clean', size: 'm', cats: DEFAULT_CATS, intro: false };
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const ST_ICON = ['', '✓', '△', '✕'];
const ST_NAME = ['아직', '완료', '일부', '못함'];
const TRACK = ['', 'O', '△', 'X'];
const SYM = { O: '○', '△': '△', X: '✕' };
const SEE_TPL = '잘한 점: \n아쉬운 점: \n감사한 일: \n내일은: ';

const ICON = {
  gear: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  day: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="16" height="17" rx="2"/><path d="M8 2.5v3M16 2.5v3M4 9h16M8 13h3M8 17h6"/></svg>',
  week: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 10h18M8 10v10M13 10v10"/></svg>',
  month: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18"/><circle cx="8" cy="13.5" r=".9" fill="currentColor"/><circle cx="12" cy="13.5" r=".9" fill="currentColor"/><circle cx="16" cy="13.5" r=".9" fill="currentColor"/><circle cx="8" cy="17" r=".9" fill="currentColor"/><circle cx="12" cy="17" r=".9" fill="currentColor"/></svg>',
  year: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.8z"/></svg>',
  memo: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4M8 12h8M8 16h6"/></svg>',
};
const TABS = [
  { id: 'day', label: '오늘', icon: ICON.day },
  { id: 'week', label: '주간', icon: ICON.week },
  { id: 'month', label: '월간', icon: ICON.month },
  { id: 'year', label: '연간', icon: ICON.year },
  { id: 'memo', label: '메모', icon: ICON.memo },
];

/* ---------- 작은 도구 ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
const mondayOf = (d) => addDays(d, -((d.getDay() + 6) % 7));
const mkey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const rid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
const dayStart = () => Number(S.set.dayStart ?? 3);
const rowH = () => (S.set.size === 'l' ? 52 : 44);
function diaryToday() {
  const n = new Date();
  const t = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  return n.getHours() < dayStart() ? addDays(t, -1) : t;
}
function nowT() { const n = new Date(); let t = n.getHours() + n.getMinutes() / 60; if (t < dayStart()) t += 24; return t; }
function timeLabel(t) {
  const h = Math.floor(t + 1e-6); const m = Math.round((t - h) * 60); const hh = ((h % 24) + 24) % 24;
  return `${hh < 12 ? '오전' : '오후'} ${hh % 12 === 0 ? 12 : hh % 12}:${pad(m)}`;
}
function shortTime(t) { const h = Math.floor(t + 1e-6); const m = Math.round((t - h) * 60); const hh = ((h % 24) + 24) % 24; return `${hh % 12 === 0 ? 12 : hh % 12}:${pad(m)}`; }
function hourName(h) { const hh = ((h % 24) + 24) % 24; return `${hh < 12 ? '오전' : '오후'} ${hh % 12 === 0 ? 12 : hh % 12}시`; }
function fmtDur(h) { const hh = Math.floor(h + 1e-6); const mm = Math.round((h - hh) * 60); if (!hh) return `${mm}분`; return mm ? `${hh}시간 ${mm}분` : `${hh}시간`; }
function weekLabel(ws) {
  const th = addDays(ws, 3);
  return `${th.getMonth() + 1}월 ${Math.ceil(th.getDate() / 7)}주차`;
}
function relDay(d) {
  const diff = Math.round((d - diaryToday()) / 86400000);
  if (diff === -1) return '어제'; if (diff === 1) return '내일';
  return diff < 0 ? `${-diff}일 전` : `${diff}일 뒤`;
}
function cat(id) { return S.set.cats.find((c) => c.id === id) || { id, n: '기타', c: '#E2E2E2' }; }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), 2600); }
function autosize(el) { el.style.height = 'auto'; el.style.height = Math.max(el.scrollHeight, 44) + 'px'; }

/* ---------- 상태와 저장소 ---------- */
const S = { user: null, set: { ...DEF }, view: 'day', date: null, week: null, month: null, year: null, ready: false };
let cleanups = [];
let pendingName = '';
const P = {
  set: () => `users/${S.user.uid}/meta/settings`,
  day: (k) => `users/${S.user.uid}/days/${k}`,
  week: (k) => `users/${S.user.uid}/weeks/${k}`,
  month: (k) => `users/${S.user.uid}/months/${k}`,
  year: (k) => `users/${S.user.uid}/years/${k}`,
  days: () => `users/${S.user.uid}/days`,
  notes: () => `users/${S.user.uid}/notes`,
};

const store = new Map();
function entry(path) {
  let e = store.get(path);
  if (e) return e;
  e = { data: null, loaded: false, dirty: false, timer: 0, subs: new Set(), unsub: null };
  store.set(path, e);
  e.unsub = onSnapshot(doc(db, path), (snap) => {
    if (e.dirty) return;
    if (snap.metadata.hasPendingWrites && e.loaded) return;
    e.data = snap.exists() ? snap.data() : {};
    e.loaded = true;
    e.subs.forEach((f) => f(e.data, false));
  }, (err) => {
    console.warn(path, err);
    e.loaded = true; e.data = e.data || {};
    e.subs.forEach((f) => f(e.data, false));
  });
  return e;
}
const dget = (path) => entry(path).data || {};
function watch(path, fn) {
  const e = entry(path); e.subs.add(fn);
  if (e.loaded) fn(e.data || {}, false);
  const off = () => e.subs.delete(fn);
  cleanups.push(off);
  return off;
}
function mut(path, fn) {
  const e = entry(path);
  const d = structuredClone(e.data || {});
  fn(d); d._u = Date.now();
  e.data = d; e.dirty = true; e.loaded = true;
  clearTimeout(e.timer); e.timer = setTimeout(() => flush(path), 300);
  e.subs.forEach((f) => f(d, true));
  return d;
}
function flush(path) {
  const e = store.get(path);
  if (!e || !e.dirty) return;
  e.dirty = false; clearTimeout(e.timer);
  setDoc(doc(db, path), e.data).catch((err) => toast('저장하지 못했어요. 잠시 뒤 다시 해 주세요 (' + (err.code || err.message) + ')'));
}
function flushAll() { store.forEach((e, p) => e.dirty && flush(p)); }
function dropStore() { store.forEach((e) => { clearTimeout(e.timer); e.unsub && e.unsub(); }); store.clear(); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushAll(); });
window.addEventListener('pagehide', flushAll);

function watchRange(colPath, a, b, fn) {
  const q = query(collection(db, colPath), where(documentId(), '>=', a), where(documentId(), '<=', b));
  const merge = (m) => {
    for (const [p, e] of store) {
      if (!p.startsWith(colPath + '/') || !e.data) continue;
      const id = p.slice(colPath.length + 1);
      if (id >= a && id <= b && (e.dirty || e.loaded)) m[id] = e.data;
    }
    return m;
  };
  let last = {};
  const off = onSnapshot(q, (snap) => { const m = {}; snap.forEach((d) => { m[d.id] = d.data(); }); last = m; fn(merge({ ...m })); }, (err) => console.warn(err));
  cleanups.push(off);
  return { refresh: () => fn(merge({ ...last })) };
}

// 입력칸을 문서 값과 묶는다 (입력 중에는 바깥 갱신이 덮어쓰지 않게)
function bindField(el, path, get, set) {
  const apply = (d) => { if (document.activeElement === el) return; const v = get(d) ?? ''; if (el.value !== v) { el.value = v; if (el.tagName === 'TEXTAREA') autosize(el); } };
  watch(path, apply);
  el.addEventListener('input', () => { mut(path, (d) => set(d, el.value)); if (el.tagName === 'TEXTAREA') autosize(el); });
  el.addEventListener('blur', () => flush(path));
}

/* ---------- 설정 적용 ---------- */
function applySettings() {
  document.body.classList.toggle('hand', S.set.font === 'hand');
  document.body.classList.toggle('big', S.set.size === 'l');
}

/* ---------- 화면 뼈대 ---------- */
function shell() {
  $('#app').innerHTML = `
  <header class="top"><div class="top-in" id="top"></div></header>
  <main id="view"></main>
  <button class="fab" id="fab" data-act="quick" aria-label="방금 한 일 기록">＋ 방금 한 일</button>
  <nav class="tabs" id="tabs">${TABS.map((t) => `<button data-tab="${t.id}">${t.icon}<span>${t.label}</span></button>`).join('')}</nav>`;
}
function setTop(html) { $('#top').innerHTML = html; }
function render(keepScroll) {
  cleanups.forEach((f) => { try { f(); } catch (e) { /* 무시 */ } });
  cleanups = [];
  closeSheet();
  $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === S.view));
  $('#fab').hidden = S.view !== 'day';
  document.body.dataset.view = S.view;
  ({ day: viewDay, week: viewWeek, month: viewMonth, year: viewYear, memo: viewMemo })[S.view]();
  if (!keepScroll) window.scrollTo(0, 0);
}
function go(view, opts = {}) {
  S.view = view;
  if (opts.date) S.date = opts.date;
  render(opts.keepScroll);
}

/* ---------- 오늘(하루) ---------- */
function viewDay() {
  const d = S.date; const key = ymd(d); const path = P.day(key); const mpath = P.month(mkey(d));
  const isToday = key === ymd(diaryToday());
  setTop(`
    <button class="nb" data-act="day-prev" aria-label="이전 날">‹</button>
    <label class="ttl">
      <b>${d.getMonth() + 1}월 ${d.getDate()}일 ${WD[d.getDay()]}요일</b>
      <small>${isToday ? '오늘' : relDay(d)} · ${d.getFullYear()}년</small>
      <input type="date" class="pick" value="${key}" data-change="day-pick" aria-label="날짜 고르기">
    </label>
    <button class="nb" data-act="day-next" aria-label="다음 날">›</button>
    ${isToday ? '' : '<button class="today-btn" data-act="day-today">오늘</button>'}
    <button class="gear" data-act="settings" aria-label="설정">${ICON.gear}</button>`);
  $('#view').innerHTML = `
    ${S.set.intro ? '' : `<section class="card intro">
      <h2>이렇게 써요</h2>
      <ol>
        <li><b>PLAN</b> 왼쪽 칸에 할 일을 적고, 네모를 누르면 ✓ 완료, △ 일부, ✕ 못함으로 바뀌어요.</li>
        <li><b>DO</b> 오른쪽 빈 곳을 누르면 그 시간에 실제로 한 일을 색깔(형광펜)로 적어요. 아래 <b>＋ 방금 한 일</b> 버튼이 제일 빨라요.</li>
        <li><b>SEE</b> 하루 끝에 맨 아래 칸에 돌아보기를 써요. 시간 쓴 곳은 색깔별로 자동 합계가 나와요.</li>
      </ol>
      <button class="primary sm" data-act="intro-done">알겠어요</button>
    </section>`}
    <section class="card hb-card" id="hb"></section>
    <section class="pds" id="pds"></section>
    <section class="card" id="sum"></section>
    <section class="card see-card">
      <div class="card-h"><h2>SEE <span>오늘 돌아보기</span></h2><button class="link" data-act="see-tpl">질문 넣기</button></div>
      <textarea id="see" rows="4" placeholder="잘한 점, 아쉬운 점, 감사한 일, 내일 바꿀 점을 편하게 적어요"></textarea>
      <div class="score"><span>오늘 만족도</span><div id="score"></div></div>
    </section>`;

  watch(mpath, (md) => { $('#hb').innerHTML = drawHabits(md, d.getDate()); });
  let sig = '';
  watch(path, (dd) => {
    const ns = JSON.stringify([dd.plan || {}, dd.do || [], dd.score || 0]);
    if (ns === sig) return; sig = ns;
    $('#pds').innerHTML = drawPds(dd, isToday);
    $('#sum').innerHTML = drawSum([dd], '오늘 시간을 쓴 곳');
    $('#score').innerHTML = [1, 2, 3, 4, 5].map((n) => `<button class="sc ${(dd.score || 0) >= n ? 'on' : ''}" data-act="score" data-n="${n}" aria-label="${n}점">${n}</button>`).join('');
  });
  const see = $('#see');
  bindField(see, path, (dd) => dd.see, (dd, v) => { dd.see = v; });
  autosize(see);

  if (isToday) {
    const tick = setInterval(() => {
      const ln = $('#nowline'); if (!ln) return;
      ln.style.top = ((nowT() - dayStart()) * rowH()) + 'px';
    }, 60000);
    cleanups.push(() => clearInterval(tick));
  }
  // 처음 열 때 지금 시각(또는 첫 기록) 근처로 이동
  requestAnimationFrame(() => {
    const dd = dget(path);
    let t = isToday ? nowT() - 1.5 : Math.min(...(dd.do || []).map((b) => b.s), 8);
    if (!isFinite(t)) t = 8;
    const pds = $('#pds'); if (!pds) return;
    const y = pds.getBoundingClientRect().top + window.scrollY + (t - dayStart()) * rowH() - 140;
    window.scrollTo(0, Math.max(0, y));
  });
}

function drawHabits(md, day) {
  const hs = (md.habits || []).map((t, i) => ({ t, i })).filter((x) => x.t && x.t.trim());
  if (!hs.length) return `<div class="hb-empty"><span>이번 달 습관을 정하면 여기서 매일 체크할 수 있어요.</span><button class="link" data-act="go-month">정하러 가기</button></div>`;
  return `<div class="hb-row">${hs.map((x) => {
    const v = md.track?.[x.i]?.[day] || '';
    const cls = { O: 'o', '△': 'p', X: 'x' }[v] || 'n';
    return `<button class="hb ${cls}" data-act="hb" data-i="${x.i}"><span>${esc(x.t)}</span><b>${SYM[v] || ''}</b></button>`;
  }).join('')}</div>`;
}

function layout(items) {
  const res = []; let group = []; let groupEnd = -1; let laneEnds = [];
  const finish = () => { const n = laneEnds.length; group.forEach((i) => { res[i].n = n; }); group = []; laneEnds = []; groupEnd = -1; };
  items.forEach((b, i) => {
    if (group.length && b.s >= groupEnd) finish();
    let lane = laneEnds.findIndex((e) => e <= b.s + 1e-6);
    if (lane < 0) { lane = laneEnds.length; laneEnds.push(b.e); } else laneEnds[lane] = b.e;
    res[i] = { i: lane, n: 1 }; group.push(i); groupEnd = Math.max(groupEnd, b.e);
  });
  if (group.length) finish();
  return res;
}

function drawPds(dd, isToday) {
  const ds = dayStart(); const RH = rowH(); const plan = dd.plan || {};
  const dos = (dd.do || []).slice().sort((a, b) => a.s - b.s || a.e - b.e);
  const nt = nowT(); const curH = Math.floor(nt);
  let planRows = ''; let timeRows = '';
  for (let i = 0; i < 24; i++) {
    const h = ds + i; const p = plan[h] || {}; const st = p.s || 0; const hh = h % 24;
    planRows += `<div class="pr" style="height:${RH}px"><button class="ck s${st}" data-act="plan-ck" data-h="${h}" aria-label="${hourName(h)} 계획 체크">${ST_ICON[st]}</button><div class="pt s${st}" data-act="plan-edit" data-h="${h}">${esc(p.t || '')}</div></div>`;
    const ap = hh === 0 || i === 0 ? 'am' : (hh === 12 ? 'pm' : '');
    timeRows += `<div class="tr ${isToday && h === curH ? 'cur' : ''}" style="height:${RH}px"><b>${hh % 12 === 0 ? 12 : hh % 12}</b>${ap ? `<i>${i === 0 && hh >= 12 ? 'pm' : ap}</i>` : ''}</div>`;
  }
  const lanes = layout(dos);
  const blocks = dos.map((b, idx) => {
    const L = lanes[idx]; const c = cat(b.c);
    const top = (b.s - ds) * RH; const hgt = Math.max((b.e - b.s) * RH - 3, 16);
    return `<div class="blk" data-act="do-edit" data-id="${b.id}" style="top:${top + 1.5}px;height:${hgt}px;left:calc(${(L.i / L.n) * 100}% + 3px);width:calc(${100 / L.n}% - 6px);--c:${c.c}">
      <span class="bt">${esc(b.t || c.n)}</span>${hgt > 38 ? `<span class="bm">${shortTime(b.s)}~${shortTime(b.e)} · ${esc(c.n)}</span>` : ''}</div>`;
  }).join('');
  const nowLine = isToday ? `<div class="nowline" id="nowline" style="top:${(nt - ds) * RH}px"></div>` : '';
  return `
    <div class="pds-head"><span>PLAN</span><span></span><span>DO</span></div>
    <div class="pds-body" style="--rh:${RH}px">
      <div class="plan-col">${planRows}</div>
      <div class="time-col">${timeRows}</div>
      <div class="do-col" data-act="do-empty" style="height:${RH * 24}px">${blocks}</div>
      ${nowLine}
    </div>`;
}

function sumCats(dayList) {
  const m = new Map(); let total = 0;
  dayList.forEach((dd) => (dd?.do || []).forEach((b) => { const h = Math.max(0, b.e - b.s); m.set(b.c, (m.get(b.c) || 0) + h); total += h; }));
  return { list: [...m.entries()].map(([id, h]) => ({ c: cat(id), h })).sort((a, b) => b.h - a.h), total };
}
function drawSum(dayList, title) {
  const { list, total } = sumCats(dayList);
  if (!total) return `<div class="card-h"><h2>${title}</h2></div><p class="muted">DO 칸에 기록하면 어디에 시간을 썼는지 색깔별로 모아서 보여 드려요.</p>`;
  const bar = list.map((x) => `<span style="flex:${x.h};background:${x.c.c}" title="${esc(x.c.n)}"></span>`).join('');
  const rows = list.map((x) => `<li><i style="background:${x.c.c}"></i><span>${esc(x.c.n)}</span><b>${fmtDur(x.h)}</b><em>${Math.round((x.h / total) * 100)}%</em></li>`).join('');
  return `<div class="card-h"><h2>${title}</h2><span class="muted">기록 ${fmtDur(total)}</span></div><div class="bar">${bar}</div><ul class="legend">${rows}</ul>`;
}

/* ---------- 편집 창 (아래에서 올라오는 창) ---------- */
function sheet(html, bind) {
  const root = $('#sheet-root');
  root.innerHTML = `<div class="ov"></div><div class="sh" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  root.classList.add('open');
  document.body.classList.add('noscroll');
  root.querySelector('.ov').addEventListener('click', closeSheet);
  const sh = root.querySelector('.sh');
  $$('[data-close]', sh).forEach((b) => b.addEventListener('click', closeSheet));
  bind && bind(sh);
}
function closeSheet() {
  const r = $('#sheet-root'); if (!r || !r.classList.contains('open')) return;
  if (r._onClose) { const f = r._onClose; r._onClose = null; f(); }
  r.classList.remove('open'); r.innerHTML = ''; document.body.classList.remove('noscroll');
}
if (window.visualViewport) {
  const vv = window.visualViewport;
  const upd = () => { const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop); document.documentElement.style.setProperty('--kb', kb + 'px'); };
  vv.addEventListener('resize', upd); vv.addEventListener('scroll', upd);
}

function timeOptions(sel, from, to) {
  let o = '';
  for (let t = from; t <= to + 1e-6; t += 0.5) o += `<option value="${t}" ${Math.abs(t - sel) < 1e-6 ? 'selected' : ''}>${timeLabel(t)}${t >= 24 ? ' (밤)' : ''}</option>`;
  return o;
}
function catChips(sel) {
  return `<div class="cats">${S.set.cats.map((c) => `<button type="button" class="cat ${c.id === sel ? 'on' : ''}" data-cat="${c.id}" style="--c:${c.c}">${esc(c.n)}</button>`).join('')}</div>`;
}

function openDo(key, blk) {
  const ds = dayStart(); const path = P.day(key);
  const isNew = !blk.id; let c = blk.c || S.set.lastCat || S.set.cats[0]?.id;
  sheet(`
    <h3>DO <span>${isNew ? '실제로 한 일 적기' : '기록 고치기'}</span></h3>
    <label class="fld">무엇을 했나요<input id="f-t" maxlength="80" value="${esc(blk.t || '')}" placeholder="예: 주간보고 작성, 필라테스" enterkeyhint="done"></label>
    <div class="row2">
      <label class="fld">시작<select id="f-s">${timeOptions(blk.s, ds, ds + 23.5)}</select></label>
      <label class="fld">끝<select id="f-e">${timeOptions(blk.e, ds + 0.5, ds + 24)}</select></label>
    </div>
    <div class="quick-dur"><span>길이</span>${[0.5, 1, 1.5, 2, 3].map((h) => `<button type="button" data-dur="${h}">${fmtDur(h)}</button>`).join('')}</div>
    <div class="fld-l">형광펜 색 (어디에 쓴 시간인가요)</div>
    ${catChips(c)}
    <div class="btns">${isNew ? '' : '<button type="button" class="danger" id="f-del">지우기</button>'}<button type="button" class="ghost" data-close>닫기</button><button type="button" class="primary" id="f-save">저장</button></div>`, (sh) => {
    const fs = $('#f-s', sh); const fe = $('#f-e', sh); const ft = $('#f-t', sh);
    $$('.cat', sh).forEach((b) => b.addEventListener('click', () => { c = b.dataset.cat; $$('.cat', sh).forEach((x) => x.classList.toggle('on', x === b)); }));
    $$('[data-dur]', sh).forEach((b) => b.addEventListener('click', () => { const e = Math.min(Number(fs.value) + Number(b.dataset.dur), ds + 24); fe.value = String(e); }));
    fs.addEventListener('change', () => { if (Number(fe.value) <= Number(fs.value)) fe.value = String(Math.min(Number(fs.value) + 1, ds + 24)); });
    const save = () => {
      const s = Number(fs.value); const e = Number(fe.value);
      if (e <= s) { toast('끝 시각이 시작보다 늦어야 해요'); return; }
      mut(path, (d) => {
        d.do = d.do || [];
        const item = { id: blk.id || rid(), s, e, t: ft.value.trim(), c };
        const i = d.do.findIndex((x) => x.id === item.id);
        if (i >= 0) d.do[i] = item; else d.do.push(item);
      });
      mut(P.set(), (st) => { st.lastCat = c; }); S.set.lastCat = c;
      flush(path); closeSheet();
    };
    $('#f-save', sh).addEventListener('click', save);
    ft.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); save(); } });
    const del = $('#f-del', sh);
    if (del) del.addEventListener('click', () => { mut(path, (d) => { d.do = (d.do || []).filter((x) => x.id !== blk.id); }); flush(path); closeSheet(); });
    if (isNew) setTimeout(() => ft.focus(), 250);
  });
}

function openPlan(key, h) {
  const path = P.day(key); const p = dget(path).plan?.[h] || {}; let st = p.s || 0;
  sheet(`
    <h3>PLAN <span>${hourName(h)}</span></h3>
    <label class="fld">할 일<input id="p-t" maxlength="80" value="${esc(p.t || '')}" placeholder="예: 10시 회의 준비" enterkeyhint="done"></label>
    <div class="fld-l">결과</div>
    <div class="seg st">${ST_NAME.map((n, i) => `<button type="button" data-st="${i}" class="${i === st ? 'on' : ''}">${ST_ICON[i] ? ST_ICON[i] + ' ' : ''}${n}</button>`).join('')}</div>
    <button type="button" class="link block" id="p-todo">이 계획을 DO에 그대로 기록하기</button>
    <div class="btns"><button type="button" class="danger" id="p-del">비우기</button><button type="button" class="ghost" data-close>닫기</button><button type="button" class="primary" id="p-save">저장</button></div>`, (sh) => {
    const pt = $('#p-t', sh);
    $$('[data-st]', sh).forEach((b) => b.addEventListener('click', () => { st = Number(b.dataset.st); $$('[data-st]', sh).forEach((x) => x.classList.toggle('on', x === b)); }));
    const save = () => { mut(path, (d) => { d.plan = d.plan || {}; const t = pt.value.trim(); if (!t && !st) delete d.plan[h]; else d.plan[h] = { t, s: st }; }); flush(path); closeSheet(); };
    $('#p-save', sh).addEventListener('click', save);
    pt.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); save(); } });
    $('#p-del', sh).addEventListener('click', () => { mut(path, (d) => { if (d.plan) delete d.plan[h]; }); flush(path); closeSheet(); });
    $('#p-todo', sh).addEventListener('click', () => { const t = pt.value.trim(); save(); setTimeout(() => openDo(key, { s: h, e: h + 1, t }), 50); });
    if (!p.t) setTimeout(() => pt.focus(), 250);
  });
}

function quickDo() {
  const key = ymd(S.date); const dd = dget(P.day(key)); const ds = dayStart();
  if (ymd(S.date) !== ymd(diaryToday())) {
    const last = Math.max(...(dd.do || []).map((b) => b.e), 9);
    const s0 = Math.min(last, ds + 23);
    openDo(key, { s: s0, e: Math.min(s0 + 1, ds + 24) }); return;
  }
  let e = Math.round(nowT() * 2) / 2;
  const ends = (dd.do || []).map((b) => b.e).filter((x) => x <= e && x >= e - 6);
  let s = ends.length ? Math.max(...ends) : Math.floor(e) - 1;
  if (e - s < 0.5) s = e - 0.5;
  s = Math.max(ds, s); e = Math.min(Math.max(e, s + 0.5), ds + 24);
  openDo(key, { s, e });
}

/* ---------- 주간 ---------- */
function viewWeek() {
  const ws = S.week; const wk = ymd(ws); const path = P.week(wk); const we = addDays(ws, 6);
  setTop(`
    <button class="nb" data-act="week-prev" aria-label="이전 주">‹</button>
    <div class="ttl"><b>${weekLabel(ws)}</b><small>${ws.getMonth() + 1}/${ws.getDate()} ~ ${we.getMonth() + 1}/${we.getDate()}</small></div>
    <button class="nb" data-act="week-next" aria-label="다음 주">›</button>
    <button class="gear" data-act="settings" aria-label="설정">${ICON.gear}</button>`);
  $('#view').innerHTML = `
    <section class="card">
      <div class="card-h"><h2>이번 주 꼭 지킬 것 <span>3~5개</span></h2></div>
      <div id="goals">${[0, 1, 2, 3, 4].map((i) => `<div class="goal"><button class="gck" data-act="goal-ck" data-i="${i}" aria-label="완료 표시"></button><input data-goal="${i}" maxlength="60" placeholder="${['예: 매일 7시 기상', '예: 운동 3번', '예: 책 30분', '', ''][i]}"></div>`).join('')}</div>
    </section>
    <section class="card">
      <div class="card-h"><h2>이번 주 한 줄</h2></div>
      <textarea id="w-words" rows="2" placeholder="이번 주를 시작하며 마음에 둘 글귀나 다짐"></textarea>
    </section>
    <section class="card"><div class="card-h"><h2>한 주 시간표</h2><span class="muted">날짜를 누르면 그날로 가요</span></div><div id="wgrid"></div></section>
    <section class="card" id="wsum"></section>
    <section class="card"><div class="card-h"><h2>매일의 SEE</h2></div><div id="wsee"></div></section>
    <section class="card">
      <div class="card-h"><h2>한 주 돌아보기</h2></div>
      <textarea id="w-review" rows="3" placeholder="이번 주 잘한 것, 다음 주에 바꿀 것"></textarea>
    </section>`;
  $$('[data-goal]').forEach((inp) => { const i = Number(inp.dataset.goal); bindField(inp, path, (d) => d.goals?.[i]?.t, (d, v) => { d.goals = d.goals || []; while (d.goals.length < 5) d.goals.push({ t: '', d: false }); d.goals[i].t = v; }); });
  watch(path, (d) => { $$('.gck').forEach((b) => { const on = !!d.goals?.[Number(b.dataset.i)]?.d; b.classList.toggle('on', on); b.textContent = on ? '✓' : ''; }); });
  bindField($('#w-words'), path, (d) => d.words, (d, v) => { d.words = v; });
  bindField($('#w-review'), path, (d) => d.review, (d, v) => { d.review = v; });
  watchRange(P.days(), wk, ymd(we), (m) => {
    const days = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(ws, i));
    $('#wgrid').innerHTML = drawWeekGrid(days, m);
    $('#wsum').innerHTML = drawSum(days.map((x) => m[ymd(x)]), '이번 주 시간을 쓴 곳');
    $('#wsee').innerHTML = days.map((x) => {
      const dd = m[ymd(x)] || {}; const line = (dd.see || '').split('\n').map((s) => s.trim()).filter(Boolean)[0] || '';
      return `<button class="see-row" data-act="open-day" data-k="${ymd(x)}"><b>${x.getDate()}<small>${WD[x.getDay()]}</small></b><span>${line ? esc(line) : '<i>아직 없어요</i>'}</span>${dd.score ? `<em>${dd.score}점</em>` : ''}</button>`;
    }).join('');
  });
}
function drawWeekGrid(days, m) {
  const ds = dayStart(); const H = 9; const today = ymd(diaryToday());
  const head = days.map((x) => `<button class="wg-h ${ymd(x) === today ? 'today' : ''}" data-act="open-day" data-k="${ymd(x)}">${WD[x.getDay()]}<b>${x.getDate()}</b></button>`).join('');
  const hours = Array.from({ length: 9 }, (_, i) => ds + i * 3).map((h) => `<span style="top:${(h - ds) * H}px">${h % 24}</span>`).join('');
  const cols = days.map((x) => {
    const dd = m[ymd(x)] || {}; const plan = dd.plan || {};
    const pc = Object.values(plan).filter((p) => p.t).length; const done = Object.values(plan).filter((p) => p.s === 1).length;
    return `<button class="wg-c" data-act="open-day" data-k="${ymd(x)}" style="height:${24 * H}px">${(dd.do || []).map((b) => `<i style="top:${(b.s - ds) * H}px;height:${Math.max((b.e - b.s) * H, 2)}px;background:${cat(b.c).c}"></i>`).join('')}${pc ? `<em>${done}/${pc}</em>` : ''}</button>`;
  }).join('');
  return `<div class="wg"><div class="wg-top"><span></span>${head}</div><div class="wg-body"><div class="wg-hours" style="height:${24 * H}px">${hours}</div>${cols}</div></div><p class="muted small">칸 아래 숫자는 PLAN 완료/계획 수예요.</p>`;
}

/* ---------- 월간 ---------- */
function viewMonth() {
  const { y, m } = S.month; const k = `${y}-${pad(m + 1)}`; const path = P.month(k); const n = daysInMonth(y, m);
  setTop(`
    <button class="nb" data-act="month-prev" aria-label="이전 달">‹</button>
    <div class="ttl"><b>${y}년 ${m + 1}월</b><small>MONTHLY</small></div>
    <button class="nb" data-act="month-next" aria-label="다음 달">›</button>
    <button class="gear" data-act="settings" aria-label="설정">${ICON.gear}</button>`);
  $('#view').innerHTML = `
    <section class="card"><div class="card-h"><h2>이달의 목표</h2></div><textarea id="m-goal" rows="2" placeholder="이번 달에 꼭 이루고 싶은 것"></textarea></section>
    <section class="card cal-card"><div id="cal"></div><p class="muted small">날짜를 누르면 일정을 적거나 그날 다이어리를 열 수 있어요.</p></section>
    <section class="card">
      <div class="card-h"><h2>습관 체크 <span>Task Tracker</span></h2></div>
      <div class="habit-names">${[0, 1, 2, 3, 4].map((i) => `<input data-habit="${i}" maxlength="20" placeholder="${['예: 아침 10분 운동', '예: 저녁 30분 독서', '예: 영어 공부', '습관 4 (선택)', '습관 5 (선택)'][i]}">`).join('')}</div>
      <div id="track"></div>
      <p class="muted small">칸을 누를 때마다 O(지킴) → △(조금) → X(못함) → 빈칸 순서로 바뀌어요. 오늘 화면 위쪽에서도 바로 체크할 수 있어요.</p>
    </section>`;
  bindField($('#m-goal'), path, (d) => d.goal, (d, v) => { d.goal = v; });
  $$('[data-habit]').forEach((inp) => { const i = Number(inp.dataset.habit); bindField(inp, path, (d) => d.habits?.[i], (d, v) => { d.habits = d.habits || ['', '', '', '', '']; while (d.habits.length < 5) d.habits.push(''); d.habits[i] = v; }); });
  let md = {}; let days = {};
  let first = true;
  const draw = () => {
    $('#cal').innerHTML = drawCal(y, m, md, days);
    const old = $('#track .tk'); const sl = old ? old.scrollLeft : null;
    $('#track').innerHTML = drawTrack(y, m, n, md);
    const tk = $('#track .tk'); if (!tk) return;
    if (sl !== null && !first) tk.scrollLeft = sl;
    else { const cur = tk.querySelector('.tc.cur'); if (cur) { const off = cur.getBoundingClientRect().left - tk.getBoundingClientRect().left + tk.scrollLeft; tk.scrollLeft = Math.max(0, off - 96 - (tk.clientWidth - 96) / 2 + 14); } }
    first = false;
  };
  watch(path, (d) => { md = d; draw(); });
  watchRange(P.days(), `${k}-01`, `${k}-${pad(n)}`, (mm) => { days = mm; draw(); });
}
function drawCal(y, m, md, days) {
  const first = new Date(y, m, 1); const lead = (first.getDay() + 6) % 7; const n = daysInMonth(y, m); const today = ymd(diaryToday());
  let cells = '';
  for (let i = 0; i < lead; i++) cells += '<div class="cc empty"></div>';
  for (let dd = 1; dd <= n; dd++) {
    const k = `${y}-${pad(m + 1)}-${pad(dd)}`; const ev = md.events?.[dd] || ''; const day = days[k] || {}; const wd = new Date(y, m, dd).getDay();
    const has = (day.do || []).length; const sc = day.score || 0;
    cells += `<button class="cc ${k === today ? 'today' : ''} ${wd === 0 ? 'sun' : ''} ${wd === 6 ? 'sat' : ''}" data-act="cal-day" data-d="${dd}"><b>${dd}</b>${ev ? `<span class="ev">${esc(ev)}</span>` : ''}<span class="dots">${has ? '<i class="d-do"></i>' : ''}${sc ? `<i class="d-sc s${sc}"></i>` : ''}</span></button>`;
  }
  return `<div class="cal-h">${['월', '화', '수', '목', '금', '토', '일'].map((w) => `<span>${w}</span>`).join('')}</div><div class="cal">${cells}</div><div class="cal-key"><span><i class="d-do"></i>DO 기록</span><span><i class="d-sc s4"></i>만족도</span></div>`;
}
function drawTrack(y, m, n, md) {
  const hs = (md.habits || []).map((t, i) => ({ t, i })).filter((x) => x.t && x.t.trim());
  if (!hs.length) return '<p class="muted">위 칸에 습관 이름을 적으면 체크표가 생겨요.</p>';
  const today = diaryToday(); const upto = (today.getFullYear() === y && today.getMonth() === m) ? today.getDate() : (new Date(y, m, 1) < today ? n : 0);
  const head = Array.from({ length: n }, (_, i) => `<span class="${(new Date(y, m, i + 1).getDay() === 0) ? 'sun' : ''}">${i + 1}</span>`).join('');
  const rows = hs.map((x) => {
    const tr = md.track?.[x.i] || {}; const ok = Object.entries(tr).filter(([dd, v]) => v === 'O' && Number(dd) <= Math.max(upto, 0)).length;
    const cells = Array.from({ length: n }, (_, i) => { const v = tr[i + 1] || ''; const cls = { O: 'o', '△': 'p', X: 'x' }[v] || ''; return `<button class="tc ${cls} ${i + 1 === upto && today.getMonth() === m ? 'cur' : ''}" data-act="track" data-i="${x.i}" data-d="${i + 1}">${SYM[v] || ''}</button>`; }).join('');
    return `<div class="tk-row"><div class="tk-name"><b>${esc(x.t)}</b><small>${upto ? Math.round((ok / upto) * 100) : 0}%</small></div><div class="tk-cells">${cells}</div></div>`;
  }).join('');
  return `<div class="tk"><div class="tk-scroll"><div class="tk-row tk-head"><div class="tk-name"></div><div class="tk-cells">${head}</div></div>${rows}</div></div>`;
}

/* ---------- 연간 ---------- */
function viewYear() {
  const y = S.year; const path = P.year(String(y));
  setTop(`
    <button class="nb" data-act="year-prev" aria-label="이전 해">‹</button>
    <div class="ttl"><b>${y}년</b><small>YEARLY</small></div>
    <button class="nb" data-act="year-next" aria-label="다음 해">›</button>
    <button class="gear" data-act="settings" aria-label="설정">${ICON.gear}</button>`);
  $('#view').innerHTML = `
    <section class="card"><div class="card-h"><h2>LOOK BACK <span>${y - 1}년 돌아보기</span></h2></div>
      <textarea id="y-back" rows="4" placeholder="지난 한 해를 달마다 떠올리며 좋았던 점, 아쉬웠던 점을 적어요"></textarea></section>
    <section class="card"><div class="card-h"><h2>LOOK FORWARD <span>${y}년 내다보기</span></h2></div>
      <textarea id="y-fwd" rows="4" placeholder="올해 꼭 이루고 싶은 것, 되고 싶은 모습"></textarea></section>
    <section class="card" id="ystat"></section>
    <section class="card"><div class="card-h"><h2>한 해 일정</h2><span class="muted">생일, 기념일, 휴가, 큰 일정</span></div>
      <div class="ymonths">${Array.from({ length: 12 }, (_, i) => `<label class="ym"><b>${i + 1}월</b><textarea data-ym="${i + 1}" rows="2"></textarea></label>`).join('')}</div></section>`;
  bindField($('#y-back'), path, (d) => d.back, (d, v) => { d.back = v; });
  bindField($('#y-fwd'), path, (d) => d.fwd, (d, v) => { d.fwd = v; });
  $$('[data-ym]').forEach((ta) => { const i = ta.dataset.ym; bindField(ta, path, (d) => d.months?.[i], (d, v) => { d.months = d.months || {}; d.months[i] = v; }); });
  watchRange(P.days(), `${y}-01-01`, `${y}-12-31`, (mm) => {
    const vals = Object.values(mm); const rec = vals.filter((d) => (d.do || []).length || d.see).length;
    const scores = vals.map((d) => d.score).filter(Boolean); const avg = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : '-';
    const { list, total } = sumCats(vals);
    $('#ystat').innerHTML = `<div class="card-h"><h2>${y}년 기록</h2></div><div class="stats"><div><b>${rec}</b><span>기록한 날</span></div><div><b>${avg}</b><span>평균 만족도</span></div><div><b>${Math.round(total)}<small>시간</small></b><span>기록한 시간</span></div></div>${total ? `<div class="bar">${list.map((x) => `<span style="flex:${x.h};background:${x.c.c}"></span>`).join('')}</div><ul class="legend">${list.slice(0, 5).map((x) => `<li><i style="background:${x.c.c}"></i><span>${esc(x.c.n)}</span><b>${fmtDur(x.h)}</b><em>${Math.round((x.h / total) * 100)}%</em></li>`).join('')}</ul>` : ''}`;
  });
}

/* ---------- 메모 ---------- */
function viewMemo() {
  setTop(`<div class="ttl"><b>메모</b><small>NOTE</small></div><button class="gear" data-act="settings" aria-label="설정">${ICON.gear}</button>`);
  $('#view').innerHTML = `<button class="primary wide" data-act="memo-new">＋ 새 메모</button><div id="memos"></div>`;
  const off = onSnapshot(query(collection(db, P.notes()), orderBy('_u', 'desc')), (snap) => {
    if (!snap.size) { $('#memos').innerHTML = '<p class="muted center">아직 메모가 없어요. 책 구절, 아이디어, 장보기 목록 무엇이든 적어 두세요.</p>'; return; }
    let html = '';
    snap.forEach((d) => {
      const v = d.data(); const dt = new Date(v._u || 0);
      html += `<button class="memo" data-act="memo-open" data-id="${d.id}"><b>${esc(v.t || '제목 없음')}</b><span>${esc((v.b || '').slice(0, 80))}</span><small>${dt.getMonth() + 1}/${dt.getDate()} ${pad(dt.getHours())}:${pad(dt.getMinutes())}</small></button>`;
    });
    $('#memos').innerHTML = html;
  }, (err) => console.warn(err));
  cleanups.push(off);
}
function openMemo(id) {
  const path = `${P.notes()}/${id}`;
  sheet(`
    <h3>메모</h3>
    <input id="n-t" class="memo-title" maxlength="60" placeholder="제목">
    <textarea id="n-b" class="memo-body" placeholder="내용을 적어요. 자동으로 저장돼요."></textarea>
    <div class="btns"><button type="button" class="danger" id="n-del">지우기</button><button type="button" class="primary" data-close>다 썼어요</button></div>`, (sh) => {
    const t = $('#n-t', sh); const b = $('#n-b', sh);
    const offs = [];
    const wrap = (fn) => { const before = cleanups.length; fn(); offs.push(...cleanups.splice(before)); };
    wrap(() => { bindField(t, path, (d) => d.t, (d, v) => { d.t = v; }); bindField(b, path, (d) => d.b, (d, v) => { d.b = v; }); });
    $('#sheet-root')._onClose = () => { offs.forEach((f) => f()); flush(path); };
    $('#n-del', sh).addEventListener('click', async () => {
      if (!confirm('이 메모를 지울까요?')) return;
      const e = store.get(path); if (e) { clearTimeout(e.timer); e.dirty = false; e.unsub && e.unsub(); store.delete(path); }
      $('#sheet-root')._onClose = null;
      await deleteDoc(doc(db, path)).catch(() => {});
      closeSheet();
    });
    if (!dget(path).t && !dget(path).b) setTimeout(() => t.focus(), 250);
  });
}

/* ---------- 설정 ---------- */
function openSettings() {
  const st = S.set;
  sheet(`
    <h3>설정</h3>
    <label class="fld">내 이름<input id="s-name" maxlength="20" value="${esc(st.name || '')}" placeholder="예: 정희"></label>
    <div class="row2">
      <label class="fld">하루 시작 시각<select id="s-ds">${[0, 1, 2, 3, 4, 5, 6].map((h) => `<option value="${h}" ${h === dayStart() ? 'selected' : ''}>오전 ${h === 0 ? 12 : h}시</option>`).join('')}</select></label>
      <label class="fld">글자 크기<select id="s-size"><option value="m" ${st.size !== 'l' ? 'selected' : ''}>보통</option><option value="l" ${st.size === 'l' ? 'selected' : ''}>크게</option></select></label>
    </div>
    <div class="fld-l">기록 글씨체</div>
    <div class="seg" id="s-font"><button type="button" data-f="clean" class="${st.font !== 'hand' ? 'on' : ''}">깔끔하게</button><button type="button" data-f="hand" class="${st.font === 'hand' ? 'on' : ''} hand-sample">손글씨 느낌</button></div>
    <div class="fld-l">형광펜 색 (분류)</div>
    <div id="s-cats"></div>
    <button type="button" class="link block" id="s-addcat">＋ 분류 추가</button>
    <div class="set-box">
      <p><b>사용법</b></p>
      <p>PLAN 칸에 할 일을 적고 네모를 눌러 결과를 표시해요. DO 칸 빈 곳을 누르면 그 시간에 한 일을 색깔로 적어요. SEE 칸에는 하루 돌아보기를 써요.</p>
      <p>휴대폰과 컴퓨터에서 같은 이메일로 로그인하면 내용이 똑같이 보여요. 인터넷이 끊겨도 적을 수 있고, 연결되면 자동으로 저장돼요.</p>
    </div>
    <div class="btns col">
      <button type="button" class="ghost" id="s-export">내 다이어리 백업 파일 받기</button>
      <button type="button" class="ghost" id="s-out">로그아웃 (${esc(S.user.email)})</button>
    </div>
    <p class="muted small center">우리 PDS 다이어리 v${VERSION}</p>
    <div class="btns"><button type="button" class="primary" data-close>닫기</button></div>`, (sh) => {
    const save = (fn) => { mut(P.set(), fn); };
    $('#s-name', sh).addEventListener('input', (e) => save((d) => { d.name = e.target.value; }));
    $('#s-ds', sh).addEventListener('change', (e) => save((d) => { d.dayStart = Number(e.target.value); }));
    $('#s-size', sh).addEventListener('change', (e) => save((d) => { d.size = e.target.value; }));
    $$('#s-font button', sh).forEach((b) => b.addEventListener('click', () => { save((d) => { d.font = b.dataset.f; }); $$('#s-font button', sh).forEach((x) => x.classList.toggle('on', x === b)); }));
    const drawCats = () => {
      $('#s-cats', sh).innerHTML = S.set.cats.map((c, i) => `<div class="cat-edit"><button type="button" class="sw" data-i="${i}" style="background:${c.c}" aria-label="색 바꾸기"></button><input data-i="${i}" value="${esc(c.n)}" maxlength="12"><button type="button" class="x" data-i="${i}" aria-label="분류 지우기">✕</button></div>`).join('');
      $$('#s-cats .sw', sh).forEach((b) => b.addEventListener('click', () => { const i = Number(b.dataset.i); save((d) => { d.cats = structuredClone(S.set.cats); const cur = PALETTE.indexOf(d.cats[i].c); d.cats[i].c = PALETTE[(cur + 1) % PALETTE.length]; }); drawCats(); }));
      $$('#s-cats input', sh).forEach((inp) => inp.addEventListener('input', () => { const i = Number(inp.dataset.i); save((d) => { d.cats = structuredClone(S.set.cats); d.cats[i].n = inp.value; }); }));
      $$('#s-cats .x', sh).forEach((b) => b.addEventListener('click', () => { if (S.set.cats.length <= 1) return; if (!confirm('이 분류를 지울까요? 이미 적은 기록은 "기타"로 보여요.')) return; const i = Number(b.dataset.i); save((d) => { d.cats = structuredClone(S.set.cats); d.cats.splice(i, 1); }); drawCats(); }));
    };
    drawCats();
    $('#s-addcat', sh).addEventListener('click', () => { if (S.set.cats.length >= 14) { toast('분류는 14개까지 만들 수 있어요'); return; } save((d) => { d.cats = structuredClone(S.set.cats); d.cats.push({ id: rid(), n: '새 분류', c: PALETTE[d.cats.length % PALETTE.length] }); }); drawCats(); });
    $('#s-export', sh).addEventListener('click', exportAll);
    $('#s-out', sh).addEventListener('click', async () => { if (!confirm('로그아웃할까요? 다시 쓰려면 이메일로 로그인하면 돼요.')) return; flushAll(); closeSheet(); await signOut(auth); });
    $('#sheet-root')._onClose = () => { flush(P.set()); render(true); };
  });
}
async function exportAll() {
  toast('백업 파일을 만드는 중이에요');
  flushAll();
  const out = { app: 'pds-diary', version: VERSION, email: S.user.email, exportedAt: new Date().toISOString() };
  for (const c of ['meta', 'days', 'weeks', 'months', 'years', 'notes']) {
    const snap = await getDocs(collection(db, `users/${S.user.uid}/${c}`)); out[c] = {};
    snap.forEach((d) => { out[c][d.id] = d.data(); });
  }
  const blob = new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `pds-backup-${ymd(new Date())}.json`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}

/* ---------- 누르기 처리 ---------- */
function cycleTrack(path, i, day) {
  mut(path, (d) => { d.track = d.track || {}; d.track[i] = d.track[i] || {}; const cur = TRACK.indexOf(d.track[i][day] || ''); const nx = TRACK[(cur + 1) % TRACK.length]; if (nx) d.track[i][day] = nx; else delete d.track[i][day]; });
}
document.addEventListener('click', (ev) => {
  const tab = ev.target.closest('[data-tab]');
  if (tab) {
    const v = tab.dataset.tab;
    if (v === 'day' && S.view === 'day') S.date = diaryToday();
    if (S.view === 'day' && v !== 'day') { S.week = mondayOf(S.date); S.month = { y: S.date.getFullYear(), m: S.date.getMonth() }; S.year = S.date.getFullYear(); }
    go(v); return;
  }
  const a = ev.target.closest('[data-act]'); if (!a || !S.user || a.closest('#sheet-root')) return;
  const act = a.dataset.act; const key = S.date ? ymd(S.date) : '';
  switch (act) {
    case 'day-prev': S.date = addDays(S.date, -1); render(); break;
    case 'day-next': S.date = addDays(S.date, 1); render(); break;
    case 'day-today': S.date = diaryToday(); render(); break;
    case 'settings': openSettings(); break;
    case 'intro-done': mut(P.set(), (d) => { d.intro = true; }); S.set.intro = true; a.closest('.intro').remove(); break;
    case 'go-month': S.month = { y: S.date.getFullYear(), m: S.date.getMonth() }; go('month'); break;
    case 'hb': cycleTrack(P.month(mkey(S.date)), a.dataset.i, S.date.getDate()); break;
    case 'plan-ck': { const h = Number(a.dataset.h); mut(P.day(key), (d) => { d.plan = d.plan || {}; const p = d.plan[h] || { t: '', s: 0 }; p.s = ((p.s || 0) + 1) % 4; if (!p.t && !p.s) delete d.plan[h]; else d.plan[h] = p; }); break; }
    case 'plan-edit': openPlan(key, Number(a.dataset.h)); break;
    case 'do-edit': { const b = (dget(P.day(key)).do || []).find((x) => x.id === a.dataset.id); if (b) openDo(key, b); break; }
    case 'do-empty': { if (ev.target !== a) break; const r = a.getBoundingClientRect(); const t = dayStart() + Math.floor(((ev.clientY - r.top) / rowH()) * 2) / 2; openDo(key, { s: t, e: Math.min(t + 1, dayStart() + 24) }); break; }
    case 'quick': quickDo(); break;
    case 'score': { const n = Number(a.dataset.n); mut(P.day(key), (d) => { d.score = d.score === n ? 0 : n; }); break; }
    case 'see-tpl': { const ta = $('#see'); ta.value = ta.value.trim() ? ta.value.replace(/\s*$/, '\n\n') + SEE_TPL : SEE_TPL; ta.dispatchEvent(new Event('input')); ta.focus(); break; }
    case 'week-prev': S.week = addDays(S.week, -7); render(); break;
    case 'week-next': S.week = addDays(S.week, 7); render(); break;
    case 'goal-ck': { const i = Number(a.dataset.i); mut(P.week(ymd(S.week)), (d) => { d.goals = d.goals || []; while (d.goals.length < 5) d.goals.push({ t: '', d: false }); d.goals[i].d = !d.goals[i].d; }); break; }
    case 'open-day': S.date = parseYmd(a.dataset.k); go('day'); break;
    case 'month-prev': { const { y, m } = S.month; S.month = m ? { y, m: m - 1 } : { y: y - 1, m: 11 }; render(); break; }
    case 'month-next': { const { y, m } = S.month; S.month = m < 11 ? { y, m: m + 1 } : { y: y + 1, m: 0 }; render(); break; }
    case 'cal-day': openCalDay(Number(a.dataset.d)); break;
    case 'track': cycleTrack(P.month(`${S.month.y}-${pad(S.month.m + 1)}`), a.dataset.i, Number(a.dataset.d)); break;
    case 'year-prev': S.year -= 1; render(); break;
    case 'year-next': S.year += 1; render(); break;
    case 'memo-new': openMemo(rid()); break;
    case 'memo-open': openMemo(a.dataset.id); break;
    default: break;
  }
});
document.addEventListener('change', (ev) => {
  const t = ev.target;
  if (t.dataset && t.dataset.change === 'day-pick' && t.value) { S.date = parseYmd(t.value); render(); }
});
function openCalDay(dd) {
  const { y, m } = S.month; const path = P.month(`${y}-${pad(m + 1)}`); const ev = dget(path).events?.[dd] || ''; const d = new Date(y, m, dd);
  sheet(`
    <h3>${m + 1}월 ${dd}일 ${WD[d.getDay()]}요일</h3>
    <label class="fld">이날 일정<input id="c-ev" maxlength="40" value="${esc(ev)}" placeholder="예: 학과 회의, 하준이 생일" enterkeyhint="done"></label>
    <div class="btns"><button type="button" class="ghost" id="c-open">이날 다이어리 열기</button><button type="button" class="primary" id="c-save">저장</button></div>`, (sh) => {
    const inp = $('#c-ev', sh);
    const save = () => { mut(path, (x) => { x.events = x.events || {}; const v = inp.value.trim(); if (v) x.events[dd] = v; else delete x.events[dd]; }); flush(path); closeSheet(); };
    $('#c-save', sh).addEventListener('click', save);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
    $('#c-open', sh).addEventListener('click', () => { closeSheet(); S.date = d; go('day'); });
  });
}

// 오늘 화면에서 옆으로 밀면 하루 넘기기
let sx = 0; let sy = 0; let st0 = 0;
document.addEventListener('touchstart', (e) => { if (S.view !== 'day' || e.touches.length !== 1) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; st0 = Date.now(); }, { passive: true });
document.addEventListener('touchend', (e) => {
  if (S.view !== 'day' || !st0 || $('#sheet-root').classList.contains('open')) return;
  const dx = e.changedTouches[0].clientX - sx; const dy = e.changedTouches[0].clientY - sy; const dt = Date.now() - st0; st0 = 0;
  if (dt < 600 && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) { S.date = addDays(S.date, dx < 0 ? 1 : -1); render(); }
}, { passive: true });
window.addEventListener('offline', () => toast('인터넷이 끊겼어요. 계속 적으면 연결될 때 자동으로 저장돼요'));
window.addEventListener('online', () => toast('다시 연결됐어요'));

/* ---------- 로그인 ---------- */
const AUTH_ERR = {
  'auth/invalid-email': '이메일 주소 형식을 확인해 주세요.',
  'auth/missing-password': '비밀번호를 입력해 주세요.',
  'auth/weak-password': '비밀번호는 6자 이상으로 만들어 주세요.',
  'auth/email-already-in-use': '이미 가입된 이메일이에요. 로그인 탭에서 들어와 주세요.',
  'auth/invalid-credential': '이메일 또는 비밀번호가 맞지 않아요.',
  'auth/wrong-password': '이메일 또는 비밀번호가 맞지 않아요.',
  'auth/user-not-found': '가입되지 않은 이메일이에요. 처음 시작하기를 눌러 주세요.',
  'auth/too-many-requests': '여러 번 틀려서 잠시 막혔어요. 몇 분 뒤 다시 해 주세요.',
  'auth/network-request-failed': '인터넷 연결을 확인해 주세요.',
};
function authView(mode = 'in') {
  document.body.dataset.view = 'auth';
  $('#app').innerHTML = `
  <div class="auth">
    <div class="brand"><div class="logo">PDS</div><h1>우리 PDS 다이어리</h1><p>계획하고(Plan), 실천하고(Do), 돌아보는(See) 하루</p></div>
    <div class="seg" id="amode"><button type="button" data-m="in" class="${mode === 'in' ? 'on' : ''}">로그인</button><button type="button" data-m="up" class="${mode === 'up' ? 'on' : ''}">처음 시작하기</button></div>
    <form id="af" novalidate>
      ${mode === 'up' ? '<label class="fld">이름<input name="name" maxlength="20" autocomplete="nickname" placeholder="예: 정희"></label>' : ''}
      <label class="fld">이메일<input name="email" type="email" autocomplete="email" inputmode="email" autocapitalize="off" placeholder="평소 쓰는 이메일"></label>
      <label class="fld">비밀번호<input name="pw" type="password" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}" placeholder="${mode === 'up' ? '새로 만들 비밀번호 (6자 이상)' : '비밀번호'}"></label>
      <button class="primary wide" type="submit">${mode === 'up' ? '내 다이어리 만들기' : '로그인'}</button>
      <p class="err" id="aerr"></p>
      ${mode === 'in' ? '<button type="button" class="link block" id="forgot">비밀번호를 잊었어요</button>' : ''}
    </form>
    <p class="note">각자 자기 이메일로 가입하면 다이어리는 본인만 볼 수 있어요. 휴대폰과 컴퓨터 어디서 열어도 같은 내용이 보여요.</p>
  </div>`;
  $$('#amode button').forEach((b) => b.addEventListener('click', () => authView(b.dataset.m)));
  const f = $('#af'); const err = $('#aerr');
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); err.textContent = '';
    const email = f.email.value.trim(); const pw = f.pw.value;
    const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      if (mode === 'up') {
        if (pw.length < 6) throw { code: 'auth/weak-password' };
        pendingName = (f.name?.value || '').trim();
        await createUserWithEmailAndPassword(auth, email, pw);
      } else {
        await signInWithEmailAndPassword(auth, email, pw);
      }
    } catch (x) { err.textContent = AUTH_ERR[x.code] || ('잠시 문제가 생겼어요: ' + (x.code || x.message)); btn.disabled = false; }
  });
  const fg = $('#forgot');
  if (fg) fg.addEventListener('click', async () => {
    const email = f.email.value.trim(); if (!email) { err.textContent = '위 칸에 이메일을 먼저 적어 주세요.'; return; }
    try { await sendPasswordResetEmail(auth, email); err.textContent = ''; toast('비밀번호 바꾸는 메일을 보냈어요. 메일함을 확인해 주세요'); } catch (x) { err.textContent = AUTH_ERR[x.code] || x.code; }
  });
}

onAuthStateChanged(auth, (u) => {
  cleanups.forEach((f) => { try { f(); } catch (e) { /* 무시 */ } }); cleanups = [];
  dropStore();
  S.user = u; S.ready = false;
  if (!u) { authView('in'); return; }
  const setPath = P.set();
  let first = true;
  entry(setPath).subs.add((d) => {
    S.set = { ...DEF, ...d, cats: (d.cats && d.cats.length) ? d.cats : DEFAULT_CATS };
    applySettings();
    if (first) {
      first = false;
      if (!d.name && pendingName) { mut(setPath, (x) => { x.name = pendingName; }); pendingName = ''; }
      const t = diaryToday();
      S.date = t; S.week = mondayOf(t); S.month = { y: t.getFullYear(), m: t.getMonth() }; S.year = t.getFullYear(); S.view = 'day';
      shell(); render();
      S.ready = true;
    }
  });
  entry(setPath);
  if (entry(setPath).loaded) entry(setPath).subs.forEach((f) => f(entry(setPath).data || {}));
});
