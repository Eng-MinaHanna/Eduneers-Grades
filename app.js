'use strict';
/* موقع درجات Group K — يقرأ من الشيت الجماعي ويكتب فيه وفي ملف الطالب الفردي. */
const CFG = (typeof window !== 'undefined' && window.GROUP_K_CONFIG) || {};
const COLLECTIVE_ID = CFG.collectiveId;
const STUDENT_FILES = CFG.studentFiles || {};
const TASK_COLS = {1:'G',2:'H',3:'J',4:'K',5:'M',6:'N',7:'P',8:'Q',9:'R',10:'S',11:'V',12:'W',13:'Y',14:'Z',15:'AC',16:'AD',17:'AE'};
const TASK_GROUPS = [
  {label:'Design', tasks:[1,2,3,4,5,6,7,8,9,10]},
  {label:'Technical office', tasks:[11,12,13,14]},
  {label:'Light current', tasks:[15,16,17]},
];
const FIELDS = [
  {key:'main', label:'Main', max:70},
  {key:'attendance', label:'حضور', max:15},
  {key:'feedback', label:'Feedback', max:5},
  {key:'attitude', label:'Attitude', max:5},
  {key:'quiz', label:'Quiz', max:null},
  {key:'bonus', label:'Bonus', max:null},
];
const PRE_LABELS = ['Autocad', 'Dialux Evo', 'Excel'];

function colLetter(idx) { // 0-based -> A, B, ... Z, AA
  let s = ''; idx += 1;
  while (idx > 0) { const r = (idx - 1) % 26; s = String.fromCharCode(65 + r) + s; idx = Math.floor((idx - 1) / 26); }
  return s;
}
function individualCol(task) { return colLetter(7 + task - 1); } // Task1=H ... Task17=X
function numOrBlank(v) {
  if (v === '' || v === null || v === undefined) return '';
  const n = Number(v);
  return Number.isNaN(n) ? v : n;
}
function attitudeCombined(feedback, attitude) {
  const a = feedback === '' || feedback == null, b = attitude === '' || attitude == null;
  if (a && b) return '';
  return (Number(feedback) || 0) + (Number(attitude) || 0);
}
function taskSum(t) {
  return FIELDS.reduce((s, f) => s + (Number(t[f.key]) || 0), 0);
}
/* تحويل قيم grade sheet A1:AE422 لطلاب */
function parseStudents(values) {
  const students = [];
  const cell = (r, c) => (values[r] && values[r][c] !== undefined ? values[r][c] : '');
  const colIdx = {};
  Object.entries(TASK_COLS).forEach(([task, letter]) => {
    let n = 0; for (const ch of letter) n = n * 26 + (ch.charCodeAt(0) - 64);
    colIdx[task] = n - 1;
  });
  for (let r = 2; r + 6 < values.length + 1 && r < values.length; r += 7) {
    const code = String(cell(r, 1) || '').trim();
    if (!code || !STUDENT_FILES[code]) continue;
    const tasks = {};
    for (let task = 1; task <= 17; task++) {
      const c = colIdx[task];
      tasks[task] = {
        main: numOrBlank(cell(r, c)), attendance: numOrBlank(cell(r + 1, c)),
        feedback: numOrBlank(cell(r + 2, c)), attitude: numOrBlank(cell(r + 3, c)),
        quiz: numOrBlank(cell(r + 4, c)), bonus: numOrBlank(cell(r + 5, c)),
      };
    }
    students.push({
      code, name: String(cell(r, 0) || '').trim(), row: r + 1, // 1-based block start
      pre: [numOrBlank(cell(r, 2)), numOrBlank(cell(r, 3)), numOrBlank(cell(r, 4))],
      tasks,
    });
  }
  return students;
}
/* نطاقات وقيم الحفظ لطالب/تاسك */
function savePayloads(student, task) {
  const t = student.tasks[task];
  const col = TASK_COLS[task];
  return {
    collective: {
      spreadsheetId: COLLECTIVE_ID,
      range: `'grade sheet'!${col}${student.row}:${col}${student.row + 5}`,
      values: [[t.main], [t.attendance], [t.feedback], [t.attitude], [t.quiz], [t.bonus]],
    },
    individual: {
      spreadsheetId: STUDENT_FILES[student.code],
      range: `Sheet1!${individualCol(task)}2:${individualCol(task)}6`,
      values: [[t.main], [t.attendance], [attitudeCombined(t.feedback, t.attitude)], [t.quiz], [t.bonus]],
    },
  };
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { parseStudents, savePayloads, attitudeCombined, taskSum, individualCol, TASK_COLS };
}

/* ---------- واجهة المتصفح ---------- */
if (typeof document !== 'undefined') {
  const $ = (id) => document.getElementById(id);
  let tokenClient = null, accessToken = null;
  let students = [], mode = 'task', currentTask = 1, currentStudent = null, showGroups = false;
  const saveTimers = {}, saveSeq = {};

  if (localStorage.getItem('gk-theme') === 'dark') document.body.classList.add('dark');
  $('themeBtn').onclick = () => {
    document.body.classList.toggle('dark');
    localStorage.setItem('gk-theme', document.body.classList.contains('dark') ? 'dark' : 'light');
  };

  function showError(el, msg) { el.textContent = msg; el.hidden = !msg; }
  function apiErrorText(status) {
    if (status === 401) return 'انتهت جلسة الدخول، سجّل دخول تاني.';
    if (status === 403) return 'الحساب ده مالوش صلاحية على الشيتات. ادخل بحساب مالك الشيتات.';
    if (status === 404) return 'الشيت مش موجود أو مالكش وصول ليه.';
    return 'حصل خطأ من جوجل (' + status + ')، جرّب تاني.';
  }
  async function sheetsFetch(path, options) {
    const res = await fetch('https://sheets.googleapis.com/v4/spreadsheets/' + path, {
      ...options,
      headers: { Authorization: 'Bearer ' + accessToken, 'Content-Type': 'application/json' },
    });
    if (!res.ok) throw new Error(apiErrorText(res.status));
    return res.json();
  }
  async function loadData() {
    $('loading').hidden = false; showError($('appError'), '');
    try {
      const data = await sheetsFetch(
        COLLECTIVE_ID + '/values/' + encodeURIComponent("'grade sheet'!A1:AE422"));
      students = parseStudents(data.values || []);
      if (!students.length) throw new Error('ما لقيناش طلاب في الشيت، اتأكد إنك داخل بحساب مالك الشيتات.');
      if (!currentStudent) currentStudent = students[0].code;
      renderAll();
    } catch (e) {
      showError($('appError'), e.message + ' ');
      const b = document.createElement('button');
      b.className = 'btn small'; b.textContent = 'إعادة المحاولة'; b.onclick = loadData;
      $('appError').appendChild(b);
    } finally { $('loading').hidden = true; }
  }
  async function writeRange(p) {
    await sheetsFetch(p.spreadsheetId + '/values/' + encodeURIComponent(p.range) +
      '?valueInputOption=USER_ENTERED', { method: 'PUT', body: JSON.stringify({ values: p.values }) });
  }
  async function saveStudentTask(student, task, stateEl) {
    const key = student.code + ':' + task;
    const seq = (saveSeq[key] = (saveSeq[key] || 0) + 1);
    stateEl.textContent = '⏳ بيحفظ…'; stateEl.className = 'save-state saving';
    try {
      const p = savePayloads(student, task);
      await writeRange(p.collective);
      await writeRange(p.individual);
      if (saveSeq[key] === seq) { stateEl.textContent = '✓ اتحفظ'; stateEl.className = 'save-state saved'; }
    } catch (e) {
      if (saveSeq[key] === seq) {
        stateEl.textContent = '✗ ما اتحفظش — ' + e.message; stateEl.className = 'save-state failed';
      }
    }
  }
  function queueSave(student, task, stateEl) {
    const key = student.code + ':' + task;
    stateEl.textContent = '…'; stateEl.className = 'save-state saving';
    clearTimeout(saveTimers[key]);
    saveTimers[key] = setTimeout(() => saveStudentTask(student, task, stateEl), 800);
  }

  /* ---------- بناء الواجهة ---------- */
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function fieldsGrid(student, task) {
    const wrap = el('div', 'fields');
    const t = student.tasks[task];
    FIELDS.forEach((f) => {
      const box = el('div', 'field');
      box.appendChild(el('label', '', f.label + (f.max ? ' / ' + f.max : '')));
      const input = document.createElement('input');
      input.type = 'number'; input.inputMode = 'decimal'; input.step = 'any'; input.min = '0';
      if (f.max) input.max = f.max;
      input.value = t[f.key] === '' ? '' : t[f.key];
      input.dataset.key = f.key;
      box.appendChild(input);
      wrap.appendChild(box);
    });
    return wrap;
  }
  function wireCard(card, student, task) {
    const stateEl = card.querySelector('.save-state');
    const sumEl = card.querySelector('.sum-badge');
    card.querySelectorAll('input[data-key]').forEach((input) => {
      input.addEventListener('input', () => {
        const f = FIELDS.find((x) => x.key === input.dataset.key);
        const raw = input.value.trim();
        let valid = raw === '' || (!Number.isNaN(Number(raw)) && Number(raw) >= 0 && (!f.max || Number(raw) <= f.max));
        input.classList.toggle('invalid', !valid);
        if (!valid) { stateEl.textContent = 'قيمة بره المدى المسموح'; stateEl.className = 'save-state failed'; return; }
        student.tasks[task][f.key] = raw === '' ? '' : Number(raw);
        sumEl.textContent = 'المجموع ' + taskSum(student.tasks[task]);
        queueSave(student, task, stateEl);
        if (mode === 'task') renderSummary();
      });
    });
  }
  function studentCard(student, task) {
    const card = el('article', 'student');
    const head = el('div', 'student-head');
    const who = el('div', 'who');
    who.appendChild(el('div', 'avatar', student.name.trim().charAt(0) || '؟'));
    const titles = el('div');
    titles.appendChild(el('h3', '', student.name));
    titles.appendChild(el('div', 'code', student.code));
    who.appendChild(titles);
    head.appendChild(who);
    const right = el('div');
    right.appendChild(el('span', 'save-state', ''));
    right.appendChild(document.createTextNode(' '));
    right.appendChild(el('span', 'sum-badge', 'المجموع ' + taskSum(student.tasks[task])));
    head.appendChild(right);
    card.appendChild(head);
    card.appendChild(fieldsGrid(student, task));
    wireCard(card, student, task);
    return card;
  }
  function preCard(student) {
    const card = el('article', 'student');
    const head = el('div', 'student-head');
    const who = el('div', 'who');
    who.appendChild(el('div', 'avatar', student.name.trim().charAt(0) || '؟'));
    const titles = el('div');
    titles.appendChild(el('h3', '', student.name));
    titles.appendChild(el('div', 'code', student.code));
    who.appendChild(titles); head.appendChild(who);
    head.appendChild(el('span', 'save-state', 'عرض فقط — بتتعدل من تاباتها'));
    card.appendChild(head);
    const grid = el('div', 'pre-grid');
    PRE_LABELS.forEach((label, i) => {
      const box = el('div', 'field');
      box.appendChild(el('label', '', label + ' / 70'));
      const input = document.createElement('input');
      input.value = student.pre[i] === '' ? '' : student.pre[i]; input.readOnly = true;
      box.appendChild(input); grid.appendChild(box);
    });
    card.appendChild(grid);
    return card;
  }
  function filtered() {
    const q = $('searchInput').value.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) => s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q));
  }
  function renderSummary() {
    const box = $('summary'); box.innerHTML = '';
    if (currentTask === 'pre') {
      box.appendChild(stat(students.length, 'طالب'));
      box.appendChild(stat('عرض فقط', 'Pre-diploma'));
      return;
    }
    const sums = students.map((s) => s.tasks[currentTask])
      .filter((t) => t.main !== '').map(taskSum);
    const avg = sums.length ? (sums.reduce((a, b) => a + b, 0) / sums.length).toFixed(1) : '—';
    box.appendChild(stat(sums.length + ' / ' + students.length, 'اترصد لهم'));
    box.appendChild(stat(avg, 'المتوسط'));
    box.appendChild(stat(sums.length ? Math.max(...sums) : '—', 'الأعلى'));
    box.appendChild(stat(students.length - sums.length, 'ناقصين'));
    function stat(v, label) {
      const d = el('div', 'stat'); d.appendChild(el('b', '', String(v))); d.appendChild(el('span', '', label)); return d;
    }
  }
  function renderTaskChips() {
    const box = $('taskChips'); box.innerHTML = '';
    const addChip = (value, label) => {
      const c = el('button', 'chip' + (currentTask === value ? ' active' : ''), label);
      c.type = 'button';
      c.onclick = () => { currentTask = value; renderAll(); };
      box.appendChild(c);
    };
    addChip('pre', 'Pre-diploma');
    if (showGroups) {
      TASK_GROUPS.forEach((g) => {
        box.appendChild(el('div', 'group-label', g.label));
        g.tasks.forEach((t) => addChip(t, 'Task ' + t));
      });
    } else {
      for (let t = 1; t <= 17; t++) addChip(t, 'Task ' + t);
    }
  }
  function renderStudentChips() {
    const box = $('studentChips'); box.innerHTML = '';
    filtered().forEach((s) => {
      const c = el('button', 'chip' + (currentStudent === s.code ? ' active' : ''), s.code.replace('EDUR9', '') + ' — ' + s.name);
      c.type = 'button';
      c.onclick = () => { currentStudent = s.code; renderAll(); };
      box.appendChild(c);
    });
  }
  function renderList() {
    const list = $('list'); list.innerHTML = '';
    if (mode === 'task') {
      const rows = filtered();
      rows.forEach((s) => list.appendChild(currentTask === 'pre' ? preCard(s) : studentCard(s, currentTask)));
      $('emptyMsg').hidden = rows.length > 0;
    } else {
      const s = students.find((x) => x.code === currentStudent) || students[0];
      if (!s) return;
      list.appendChild(preCard(s));
      for (let t = 1; t <= 17; t++) {
        const card = studentCard(s, t);
        card.querySelector('.student-head h3').textContent = 'Task ' + t;
        card.querySelector('.code').textContent = s.name + ' · ' + s.code;
        list.appendChild(card);
      }
      $('emptyMsg').hidden = true;
    }
  }
  function renderAll() {
    $('modeTask').classList.toggle('active', mode === 'task');
    $('modeStudent').classList.toggle('active', mode === 'student');
    $('taskPicker').hidden = mode !== 'task';
    $('studentPicker').hidden = mode !== 'student';
    if (mode === 'task') { renderTaskChips(); renderSummary(); } else renderStudentChips();
    renderList();
  }
  $('modeTask').onclick = () => { mode = 'task'; renderAll(); };
  $('modeStudent').onclick = () => { mode = 'student'; renderAll(); };
  $('toggleGroups').onclick = () => {
    showGroups = !showGroups;
    $('toggleGroups').textContent = showGroups ? 'إخفاء المجموعات' : 'إظهار المجموعات';
    renderTaskChips();
  };
  $('searchInput').addEventListener('input', () => { if (mode === 'student') renderStudentChips(); renderList(); });
  $('refreshBtn').onclick = loadData;

  /* ---------- تسجيل الدخول ---------- */
  /* الجلسة محفوظة في المتصفح: تحديث الصفحة ما يخرّجكش، والخروج يدوي بس.
     توكن جوجل بينتهي بعد ساعة، فبنخزنه لحد انتهائه وبعدين نجدده بصمت
     (prompt فاضي) طالما حساب جوجل نفسه لسه مسجل في المتصفح. */
  const AUTH_KEY = 'gk-auth';
  let refreshTimer = null, silentAttempt = false;
  function saveAuth(email, expiresInSec) {
    localStorage.setItem(AUTH_KEY, JSON.stringify({
      accessToken, email: email || '',
      expiresAt: Date.now() + (Number(expiresInSec) || 3600) * 1000,
    }));
  }
  function storedAuth() {
    try { return JSON.parse(localStorage.getItem(AUTH_KEY) || 'null'); }
    catch (e) { return null; }
  }
  function scheduleSilentRefresh(expiresAt) {
    clearTimeout(refreshTimer);
    const delay = Math.max(5000, expiresAt - Date.now() - 5 * 60 * 1000);
    refreshTimer = setTimeout(() => {
      if (!tokenClient || !accessToken) return;
      silentAttempt = true;
      const saved = storedAuth();
      tokenClient.requestAccessToken({ prompt: '', hint: saved ? saved.email : undefined });
    }, delay);
  }
  function enterApp(email, expiresAt) {
    if (email) { $('userEmail').textContent = email; $('userEmail').hidden = false; }
    $('loginView').hidden = true; $('appView').hidden = false;
    $('refreshBtn').hidden = false; $('logoutBtn').hidden = false;
    scheduleSilentRefresh(expiresAt);
    loadData();
  }
  function initAuth() {
    if (!window.google || !google.accounts) { setTimeout(initAuth, 300); return; }
    tokenClient = google.accounts.oauth2.initTokenClient({
      client_id: CFG.googleClientId,
      scope: 'https://www.googleapis.com/auth/spreadsheets openid email profile',
      callback: async (resp) => {
        if (resp.error) {
          if (silentAttempt && accessToken) { silentAttempt = false; return; } // لسه شغالين بالتوكن الحالي
          silentAttempt = false;
          showError($('loginError'), 'تسجيل الدخول ما كملش، جرّب تاني.');
          return;
        }
        silentAttempt = false;
        const wasInApp = !$('appView').hidden;
        accessToken = resp.access_token;
        let email = (storedAuth() || {}).email || '';
        try {
          const u = await fetch('https://www.googleapis.com/oauth2/v3/userinfo',
            { headers: { Authorization: 'Bearer ' + accessToken } }).then((r) => r.json());
          if (u.email) email = u.email;
        } catch (e) { /* الإيميل اختياري */ }
        saveAuth(email, resp.expires_in);
        const expiresAt = storedAuth().expiresAt;
        if (wasInApp) scheduleSilentRefresh(expiresAt); // تجديد صامت من غير إعادة تحميل
        else enterApp(email, expiresAt);
      },
    });
    // استرجاع الجلسة بعد تحديث الصفحة
    const saved = storedAuth();
    if (saved && saved.accessToken && saved.expiresAt > Date.now() + 30000) {
      accessToken = saved.accessToken;
      enterApp(saved.email, saved.expiresAt);
    } else if (saved && saved.email) {
      // التوكن انتهى بس إنت ما عملتش خروج: جدّد بصمت
      silentAttempt = true;
      tokenClient.requestAccessToken({ prompt: '', hint: saved.email });
    }
  }
  $('loginBtn').onclick = () => {
    showError($('loginError'), '');
    if (!tokenClient) { showError($('loginError'), 'جوجل لسه بيحمّل، استنى ثانية وجرّب تاني.'); return; }
    silentAttempt = false;
    tokenClient.requestAccessToken();
  };
  $('logoutBtn').onclick = () => {
    if (accessToken && window.google) google.accounts.oauth2.revoke(accessToken, () => {});
    accessToken = null; students = [];
    clearTimeout(refreshTimer);
    localStorage.removeItem(AUTH_KEY);
    $('appView').hidden = true; $('loginView').hidden = false;
    $('refreshBtn').hidden = true; $('logoutBtn').hidden = true; $('userEmail').hidden = true;
  };
  initAuth();
}
