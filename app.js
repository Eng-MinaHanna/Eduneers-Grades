/* ترحيل جلسة قديمة للمفتاح المشترك */
try {
  const olds = ['eduneers_grades_session','eduneers_attendance_session','eduneers_session_token'];
  if (!localStorage.getItem('eduneers_shared_session')) {
    for (const k of olds) {
      const v = localStorage.getItem(k);
      if (v) { localStorage.setItem('eduneers_shared_session', v); break; }
    }
  }
  // مسح المفاتيح القديمة دايماً عشان ما ترجّعش جلسة بعد تسجيل الخروج
  for (const k of olds) localStorage.removeItem(k);
} catch (e) {}
/* eduneers_session_migrate */
/* ثيم موحّد + روابط على نفس الاستضافة (audit 2026-12-28):
   على Vercel الروابط تفضل Vercel (جلسة منفصلة لكل دومين)، وعلى GitHub
   تفضل GitHub (جلسة مشتركة نفس الـorigin). نفس التاب دايماً. */
(function () {
  try {
    /* Host-aware sibling links (2026-12-30): the HTML carries the GitHub
       URLs; on a Vercel host every sibling link is rewritten to its Vercel
       twin, so a page never shows links to the other host. Ordered pairs:
       subpaths (platform/react) must match before their parent repo. */
    if (/\.vercel\.app$/.test(location.hostname)) {
      var pairs = [
        ['eng-minahanna.github.io/Eduneers-Dashboard/platform/', 'eduneers-platform-mina-hannas-projects.vercel.app/'],
        ['eng-minahanna.github.io/Eduneers-Dashboard/react/', 'eduneers-dashboard-react.vercel.app/'],
        ['eng-minahanna.github.io/Eduneers-Dashboard/', 'eduneers-dashboard.vercel.app/'],
        ['eng-minahanna.github.io/Eduneers-Owner/', 'eduneers-owner.vercel.app/'],
        ['eng-minahanna.github.io/Eduneers-Grades/', 'eduneers-grades.vercel.app/'],
        ['eng-minahanna.github.io/Eduneers-Attendance/', 'eduneers-attendance.vercel.app/'],
        ['eng-minahanna.github.io/Eduneers-Tools/', 'eduneers-tools.vercel.app/'],
        ['eng-minahanna.github.io/Team-Manager-Responsibilities/', 'team-manager-responsibilities.vercel.app/']
      ];
      document.querySelectorAll('a[href*="eng-minahanna.github.io/"]').forEach(function (a) {
        for (var i = 0; i < pairs.length; i++) {
          if (a.href.indexOf(pairs[i][0]) !== -1) { a.href = a.href.replace(pairs[i][0], pairs[i][1]); break; }
        }
      });
    }
  } catch (e) {}
})();
function eduneersTheme() {
  try {
    return localStorage.getItem('eduneers_theme') ||
      localStorage.getItem('eduneers_owner_theme') ||
      localStorage.getItem('gk-theme') || null;
  } catch (e) { return null; }
}
function applySharedTheme(theme, save) {
  var dark = theme === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.setAttribute('data-bs-theme', dark ? 'dark' : 'light');
  if (document.body) {
    document.body.classList.toggle('dark', dark);
    document.body.classList.toggle('dark-mode', dark);
  }
  var btn = document.getElementById('themeBtn');
  if (btn) btn.textContent = dark ? '☀' : '☾';
  if (save) {
    try {
      localStorage.setItem('eduneers_theme', dark ? 'dark' : 'light');
      localStorage.setItem('eduneers_owner_theme', dark ? 'dark' : 'light');
      localStorage.setItem('gk-theme', dark ? 'dark' : 'light');
    } catch (e) {}
  }
}
function toggleSharedTheme() {
  applySharedTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true);
}

/* روابط المنظومة في القائمة الجانبية حسب الدور (2026-12-30):
   قسم واحد host-aware (GitHub على GitHub وVercel على Vercel، من غير
   روابط للاستضافة التانية). الحضور/الدرجات/المالك في أقسامهم فوق
   بنفس التقييد بالدور؛ القسم ده للإدارة بس (منصة/داشبورد/أدوات/
   Team Manager). قبل معرفة الدور مخفي، ونفس التاب دايماً. */
function applySidebarRole(role) {
  var admin = ['Owner', 'CO-Founder', 'Team Manager', 'Cadre Manager'].indexOf(role) !== -1;
  var section = document.getElementById('sideSystemSection');
  if (section) {
    section.hidden = !admin;
    section.querySelectorAll('[data-sibling-link]').forEach(function (a) {
      a.hidden = !admin;
      try { a.classList.toggle('side-current', new URL(a.href).hostname === location.hostname); } catch (e) {}
    });
  }
  var sideAdmin = document.getElementById('sideAdminSection');
  if (sideAdmin) sideAdmin.hidden = !admin;
  var sideGrades = document.getElementById('sideGradesSection');
  if (sideGrades) sideGrades.hidden = !(admin || role === 'Coordinator');
  if (role) {
    var sideAttendance = document.getElementById('sideAttendanceSection');
    if (sideAttendance) sideAttendance.hidden = !(admin || role === 'Coordinator' || role === 'Cadre');
  }
}

/* eduneers_sso_click_handoff + central logout/redirect helpers (2026-12-28).
   Cross-site Vercel links get #sso=<session> appended at click time only —
   the token is never written into the DOM href. Same tab always. */
(function () {
  var SIBLINGS = {
    'eduneers-grades.vercel.app': 1, 'eduneers-attendance.vercel.app': 1,
    'eduneers-owner.vercel.app': 1, 'eduneers-dashboard.vercel.app': 1,
    'eduneers-dashboard-react.vercel.app': 1, 'eduneers-tools.vercel.app': 1,
    'team-manager-responsibilities.vercel.app': 1,
    'eduneers-platform-mina-hannas-projects.vercel.app': 1
  };
  function centralBase() {
    return (location.hostname === 'eduneers-grades.vercel.app'
      ? location.origin : 'https://eduneers-grades.vercel.app') + '/sso.html';
  }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var url;
    try { url = new URL(a.href); } catch (err) { return; }
    if (!SIBLINGS[url.hostname] || url.hostname === location.hostname) return;
    var tok = null;
    try { tok = localStorage.getItem('eduneers_shared_session'); } catch (err) {}
    if (!tok) return;
    e.preventDefault();
    var h = url.hash ? url.hash.slice(1) : '';
    h = h.split('&').filter(function (p) { return p && p.indexOf('sso=') !== 0; }).join('&');
    url.hash = (h ? h + '&' : '') + 'sso=' + encodeURIComponent(tok);
    location.href = url.href;
  }, true);
  window.__eduneersSsoRedirectOnce = function () {
    if (window.__eduneersLoggingOut) return false;
    if (!/\.vercel\.app$/.test(location.hostname)) return false;
    if (/[?&]sso_tried=1(&|$)/.test(location.search)) return false;
    try {
      if (sessionStorage.getItem('eduneers_sso_tried')) return false;
      sessionStorage.setItem('eduneers_sso_tried', '1');
    } catch (e) {}
    var ret = new URL(location.href);
    ret.hash = '';
    ret.searchParams.set('sso_tried', '1');
    location.replace(centralBase() + '?return=' + encodeURIComponent(ret.href));
    return true;
  };
  window.__eduneersCentralLogout = function () {
    if (!/\.vercel\.app$/.test(location.hostname)) return false;
    var ret = location.origin + location.pathname + '?sso_tried=1';
    location.href = centralBase() + '?logout=1&return=' + encodeURIComponent(ret);
    return true;
  };
})();
/* /eduneers_sso_click_handoff */


/* شريط تحميل حقيقي بالحالة لحد ما يظهر تم */
let loadRaf = null, loadPct = 0, loadLast = 0, loadActive = 0, loadGen = 0, loadFailText = null;
function loadFill(p) {
  const f = document.getElementById('loadBarFill');
  if (f) f.style.transform = 'scaleX(' + (p / 100) + ')';
}
function loadStart(text) {
  const bar = document.getElementById('loadBar');
  if (!bar) return;
  loadActive++; loadGen++;
  bar.hidden = false;
  bar.classList.remove('done', 'fail');
  document.getElementById('loadBarText').textContent = '⏳ ' + text;
  loadPct = 8;
  loadFill(loadPct);
  cancelAnimationFrame(loadRaf);
  loadLast = performance.now();
  // requestAnimationFrame-synced (runs at the display refresh rate, e.g.
  // 120Hz where available; no interval, no fps cap). Time-based easing so
  // the speed is identical at 60Hz and 120Hz. Transform only, no layout.
  const step = (now) => {
    const dt = Math.min(100, now - loadLast);
    loadLast = now;
    loadPct = Math.min(90, loadPct + (92 - loadPct) * (1 - Math.pow(0.92, dt / 220)));
    loadFill(loadPct);
    if (loadPct < 90) loadRaf = requestAnimationFrame(step);
  };
  loadRaf = requestAnimationFrame(step);
}
function loadDone(text) {
  const bar = document.getElementById('loadBar');
  if (!bar) return;
  loadActive = Math.max(0, loadActive - 1);
  if (loadActive > 0) return; // لسه في طلبات شغالة، ما نظهرش تم بدري
  if (loadFailText) { const f = loadFailText; loadFailText = null; loadActive = 1; loadFail(f); return; }
  cancelAnimationFrame(loadRaf);
  bar.classList.add('done');
  loadFill(100);
  document.getElementById('loadBarText').textContent = '✅ تم — ' + text;
  const gen = loadGen;
  setTimeout(() => { if (gen === loadGen && loadActive === 0) bar.hidden = true; }, 1800);
}
function loadFail(text) {
  const bar = document.getElementById('loadBar');
  if (!bar) return;
  loadActive = Math.max(0, loadActive - 1);
  if (loadActive > 0) { loadFailText = text; return; }
  cancelAnimationFrame(loadRaf);
  bar.classList.add('fail');
  loadFill(100);
  document.getElementById('loadBarText').textContent = '❗ ' + text;
  const gen = loadGen;
  setTimeout(() => { if (gen === loadGen && loadActive === 0) bar.hidden = true; }, 3500);
}
const LOAD_LABELS = {
  login: 'تسجيل الدخول', me: 'التأكد من حسابك', listUsers: 'تحميل المستخدمين',
  listGroups: 'تحميل الجروبات', myGroup: 'تحميل جروبك', addUser: 'إضافة المستخدم',
  updateUser: 'تعديل المستخدم', setGroupSheet: 'ربط شيت الجروب', setGroupRound: 'تحديد الراوند',
  listStudentFiles: 'تحميل روابط الطلاب', setStudentFile: 'ربط ملف الطالب',
  deleteStudentFile: 'حذف رابط الطالب', setOnlineTasks: 'تحديد المحاضرات الأونلاين',
  setCancelledTasks: 'إلغاء التاسكات', listAudit: 'تحميل سجل التعديلات',
  listNotifications: 'تحميل الإشعارات', markNotificationsRead: 'تأكيد الإشعارات',
  markAttendance: 'تسجيل الحضور والـAttitude', bulkSet: 'تطبيق الدرجة على الكل',
  bulkSetValues: 'حفظ درجات كل الطلاب', postAnnouncement: 'نشر الإعلان',
  listAnnouncements: 'تحميل الإعلانات', logout: 'تسجيل الخروج',
};
'use strict';
/* موقع درجات Eduneers — كل جروب له شيت جماعي مركزي واحد هو مصدر الحقيقة.
   الدخول والصلاحيات من Backend المنظومة، والكتابة في الجماعي بس، وبعدها
   الموقع ينده على الشيت نفسه يزامن الطالب للفردي فورياً لو رابط المزامنة مربوط. */
const CFG = (typeof window !== 'undefined' && window.EDUNEERS_GRADES_CONFIG) || {};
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
const excludedComps = {}; // task -> Set of component keys excluded from totals
function taskSum(t, online, task) {
  const ex = (task && excludedComps[task]) || null;
  return FIELDS.reduce((s, f) =>
    s + ((online && f.key === 'attendance') || (ex && ex.has(f.key)) ? 0 : (Number(t[f.key]) || 0)), 0);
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
    if (!/^[A-Za-z]\d+EDUR\d+$/i.test(code)) continue;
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
/* شكل A/B/C: تاب Sheet1 وكل طالب صف واحد — Pre في E-G ودرجة التاسك
   الأساسية بس في I-R ثم T-W ثم Y-AA. مفيش أعمدة حضور/فيدباك/كويز في
   الشيت ده، فالبنود دي بتفضل فاضية ومقفولة في الواجهة بدل ما تتكتب
   في خلايا غلط أو الموقع يقول مفيش طلاب. */
const ROW_TASK_COLS = [8,9,10,11,12,13,14,15,16,17,19,20,21,22,24,25,26];
function parseStudentsRow(values) {
  const students = [];
  const cell = (r, c) => (values[r] && values[r][c] !== undefined ? values[r][c] : '');
  for (let r = 0; r < values.length; r++) {
    const code = String(cell(r, 1) || '').trim();
    if (!/^[A-Za-z]\d+EDUR\d+$/i.test(code)) continue;
    const tasks = {};
    for (let task = 1; task <= 17; task++) {
      tasks[task] = { main: numOrBlank(cell(r, ROW_TASK_COLS[task - 1])),
        attendance: '', feedback: '', attitude: '', quiz: '', bonus: '' };
    }
    students.push({ code, name: String(cell(r, 0) || '').trim(), row: r + 1,
      pre: [numOrBlank(cell(r, 4)), numOrBlank(cell(r, 5)), numOrBlank(cell(r, 6))], tasks });
  }
  return students;
}
/* نطاق وقيم الحفظ في الشيت الجماعي لطالب/تاسك */
function savePayload(student, task, spreadsheetId, layout) {
  const t = student.tasks[task];
  if (layout === 'row') {
    return { spreadsheetId,
      range: `'Sheet1'!${colLetter(ROW_TASK_COLS[task - 1])}${student.row}`,
      values: [[t.main]] };
  }
  const col = TASK_COLS[task];
  return {
    spreadsheetId,
    range: `'grade sheet'!${col}${student.row}:${col}${student.row + 5}`,
    values: [[t.main], [t.attendance], [t.feedback], [t.attitude], [t.quiz], [t.bonus]],
  };
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { parseStudents, parseStudentsRow, savePayload, attitudeCombined, taskSum, TASK_COLS, ROW_TASK_COLS };
}

/* ---------- واجهة المتصفح ---------- */
if (typeof document !== 'undefined') {
  const $ = (id) => document.getElementById(id);
  let tokenClient = null, accessToken = null, tokenWaiters = [];
  let students = [], mode = 'task', currentTask = 1, currentStudent = null, showGroups = false, quickFilter = 'all';
  let me = null, groups = [], currentGroup = null, sessionToken = null, onlineTasks = [], cancelledTasks = [];
  let studentFilesMap = {};
  let sheetLayout = 'block'; // 'block' = grade sheet (K) | 'row' = Sheet1 (A/B/C)
  const ADMIN_ROLES = ['Owner', 'CO-Founder', 'Team Manager', 'Cadre Manager'];
  const WRITE_ROLES = ['Owner', 'CO-Founder', 'Team Manager'];
  const canEdit = () => me && (WRITE_ROLES.includes(me.role) || me.role === 'Coordinator');
  function isOnlineTask(task) { return onlineTasks.includes(task); }
  function isCancelledTask(task) { return cancelledTasks.includes(task); }
  function sumOf(student, task) { return taskSum(student.tasks[task], isOnlineTask(task), task); }
  const isAdmin = () => me && ADMIN_ROLES.includes(me.role);
  const saveTimers = {}, saveSeq = {};

  applySharedTheme(eduneersTheme() || 'dark', false);
  $('themeBtn').onclick = toggleSharedTheme;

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
    if (!res.ok) { const err = new Error(apiErrorText(res.status)); err.status = res.status; throw err; }
    return res.json();
  }
  async function loadData(userTap) {
    if (!currentGroup || !currentGroup.sheetId) return;
    if (!accessToken) { $('authorizeBar').hidden = false; return; }
    $('loading').hidden = false; showError($('appError'), '');
    if (userTap === true) loadStart('تحميل الدرجات…');
    try {
      let loaded = null;
      try {
        const data = await sheetsFetch(
          currentGroup.sheetId + '/values/' + encodeURIComponent("'grade sheet'!A1:AE1000"));
        const parsed = parseStudents(data.values || []);
        if (parsed.length) loaded = { layout: 'block', parsed };
      } catch (e) {
        // 401/403 مشكلة صلاحية حساب، مش شكل شيت: ما نغطيهاش بمحاولة تانية.
        if (e.status === 401 || e.status === 403) throw e;
      }
      if (!loaded) {
        // جروبات A/B/C شيتها Sheet1 صف واحد لكل طالب، ومفيهاش grade sheet.
        const data = await sheetsFetch(
          currentGroup.sheetId + '/values/' + encodeURIComponent("'Sheet1'!A1:AA1000"));
        const parsed = parseStudentsRow(data.values || []);
        if (parsed.length) loaded = { layout: 'row', parsed };
      }
      if (!loaded) throw new Error('ما لقيناش طلاب في الشيت ده. اتأكد إن الرابط لشيت الجروب الصح وإن حسابك له صلاحية عليه.');
      sheetLayout = loaded.layout;
      students = loaded.parsed;
      if (!students.some((x) => x.code === currentStudent)) currentStudent = students[0].code;
      renderAll(); updateEmptyState(); writeOnlineConfigToSheet();
      /* المتابعة/المتميزين: لو التاب مفتوح (أو رجع من آخر تاب محفوظ قبل
         ما البيانات توصل) لازم يترسم تاني بالبيانات الجديدة، وإلا يفضل
         فاضي/أصفار لحد ما تدوس التاب من جديد. */
      if (!$('dashboardPane').hidden || !$('topPane').hidden) renderDashboard();
      if (userTap === true) loadDone('تحميل الدرجات');
    } catch (e) {
      if (e.status === 401 || e.status === 403) {
        // توكن منتهي أو بتاع حساب تاني: امسحه واظهر زر السماح من جديد
        // بدل ما المستخدم يفضل واقف قدام خطأ صلاحية من غير طريق.
        accessToken = null;
        try { localStorage.removeItem(AUTH_KEY); } catch (err) {}
        $('authorizeBar').hidden = false;
      }
      if (userTap === true) loadFail('تحميل الدرجات: ' + e.message);
      updateEmptyState();
      showError($('appError'), e.message + ' ');
      const b = document.createElement('button');
      b.className = 'btn small'; b.textContent = 'إعادة المحاولة'; b.onclick = () => loadData(true);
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
      await writeRange(savePayload(student, task, currentGroup.sheetId, sheetLayout));
      // ننده على الشيت نفسه يزامن الطالب للفردي فورياً
      let syncNote = currentGroup.syncUrl ? ''
        : ' في الجماعي بس — رابط المزامنة الفورية مش مربوط، افتح إعدادات الشيت واربطه';
      if (currentGroup.syncUrl) {
        try {
          const res = await fetch(currentGroup.syncUrl, {
            method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ code: student.code, fileId: studentFilesMap[student.code] || '' }),
          });
          const text = await res.text();
          let out = null;
          try { out = JSON.parse(text); } catch (e) { /* رد HTML مش JSON */ }
          if (!out) {
            syncNote = ' (رابط المزامنة بيرد بصفحة جوجل مش بنتيجة: غالباً النشر مش Anyone أو النسخة قديمة)';
          } else if (!out.ok) {
            const reasons = {
              unknown_student: 'الشيت ما يعرفش كود الطالب ده',
              not_in_sheet: 'الطالب مش موجود في الشيت الجماعي',
              busy: 'المزامنة مشغولة، هتوصل بالمزامنة الدورية',
              server_error: 'خطأ في سكربت الشيت نفسه',
            };
            syncNote = ' (المزامنة الفورية: ' + (reasons[out.error] || out.error || 'رد غير معروف') + ')';
          }
        } catch (e) { syncNote = ' (مش قادر أوصل لرابط المزامنة أصلاً، اتأكد إنه بينتهي بـ /exec)'; }
      }
      if (saveSeq[key] === seq) {
        stateEl.textContent = '✓ اتحفظ' + syncNote;
        stateEl.className = 'save-state ' + (syncNote ? 'saving' : 'saved');
      }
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
  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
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
      if (!canEdit()) input.disabled = true;
      if (sheetLayout === 'row' && f.key !== 'main') {
        input.disabled = true;
        input.placeholder = 'مش في شيت الجروب';
        box.querySelector('label').textContent = f.label + ' (مش موجود في شيت الصف الواحد)';
      }
      if (isOnlineTask(task) || isCancelledTask(task)) {
        input.disabled = true;
        if (f.key === 'attendance') {
          input.placeholder = 'أونلاين';
          box.querySelector('label').textContent = 'حضور 🌐 أونلاين (مش بيتحسب)';
        }
      }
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
        sumEl.textContent = 'المجموع ' + sumOf(student, task);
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
    right.appendChild(el('span', 'sum-badge', isCancelledTask(task) ? '🚫 التاسك ملغي' : 'المجموع ' + sumOf(student, task) + (isOnlineTask(task) ? ' 🌐 أونلاين' : '')));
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
    const state = el('span', 'save-state', ''); head.appendChild(state);
    card.appendChild(head);
    const grid = el('div', 'pre-grid');
    PRE_LABELS.forEach((label, i) => {
      const box = el('div', 'field');
      box.appendChild(el('label', '', label + ' / 70'));
      const input = document.createElement('input');
      input.type = 'number'; input.min = '0'; input.max = '70'; input.step = 'any';
      input.value = student.pre[i] === '' ? '' : student.pre[i];
      input.disabled = !canEdit();
      input.addEventListener('input', () => {
        student.pre[i] = input.value === '' ? '' : Number(input.value);
        clearTimeout(saveTimers[student.code + ':pre']);
        state.textContent = '…'; state.className = 'save-state saving';
        saveTimers[student.code + ':pre'] = setTimeout(async () => {
          try {
            await writeRange({ spreadsheetId: currentGroup.sheetId,
              range: sheetLayout === 'row'
                ? `'Sheet1'!E${student.row}:G${student.row}`
                : `'grade sheet'!C${student.row}:E${student.row}`,
              values: [[student.pre[0], student.pre[1], student.pre[2]]] });
            state.textContent = '✓ اتحفظ في الجماعي'; state.className = 'save-state saved';
            if (currentGroup.syncUrl) {
              fetch(currentGroup.syncUrl, { method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify({ code: student.code, fileId: studentFilesMap[student.code] || '' }) })
                .then(() => { state.textContent = '✓ اتحفظ واتزامن للفردي'; }).catch(() => {});
            }
          } catch (e) { state.textContent = '❗ ' + e.message; state.className = 'save-state error'; }
        }, 700);
      });
      box.appendChild(input); grid.appendChild(box);
    });
    card.appendChild(grid);
    return card;
  }
  function filtered() {
    const q = $('searchInput').value.trim().toLowerCase();
    return students.filter((s) => {
      if (q && !s.name.toLowerCase().includes(q) && !s.code.toLowerCase().includes(q)) return false;
      if (quickFilter === 'missing' && currentTask !== 'pre') return s.tasks[currentTask].main === '';
      if (quickFilter === 'top' && currentTask !== 'pre') {
        return s.tasks[currentTask].main !== '' && sumOf(s, currentTask) >= 85;
      }
      if (quickFilter === 'risk') return studentStats(s).reasons.length > 0;
      return true;
    });
  }
  function renderSideInsights() {
    const topBox = $('sideTop'), riskBox = $('sideRisk');
    if (!topBox || !students.length) return;
    if (currentTask === 'pre') {
      topBox.innerHTML = '<p class="hint">اختار تاسك عشان تشوف أوائله.</p>';
    } else {
      const top = students.filter((s) => s.tasks[currentTask].main !== '')
        .sort((a, b) => sumOf(b, currentTask) - sumOf(a, currentTask)).slice(0, 5);
      topBox.innerHTML = top.map((s, i) => `
        <div class="top-risk-row"><span class="risk-rank">${i + 1}</span>
          <span class="risk-name">${escapeHtml(s.name)}</span>
          <b class="risk-score">${sumOf(s, currentTask)}</b></div>`).join('')
        || '<p class="hint">لسه مفيش درجات في التاسك ده.</p>';
    }
    const risk = students.map(studentStats).filter((x) => x.reasons.length)
      .sort((a, b) => (a.avg ?? 999) - (b.avg ?? 999)).slice(0, 5);
    riskBox.innerHTML = risk.map((x) => `
      <div class="top-risk-row"><span class="risk-name">${escapeHtml(x.student.name)}</span>
        <b class="risk-avg">${x.avg === null ? '—' : x.avg.toFixed(0)}</b></div>`).join('')
      || '<p class="hint">مفيش طلاب محتاجين متابعة 🎉</p>';
  }
  function renderSummary() {
    const box = $('summary'); box.innerHTML = '';
    if (currentTask === 'pre') {
      box.appendChild(stat(students.length, 'طالب'));
      box.appendChild(stat('قابلة للتعديل', 'Pre-diploma'));
      return;
    }
    const sums = students.filter((s) => s.tasks[currentTask].main !== '')
      .map((s) => sumOf(s, currentTask));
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
    const box = $('taskChips');
    const label = (t) => 'Task ' + t + (isCancelledTask(t) ? ' 🚫 ملغي' : isOnlineTask(t) ? ' 🌐 أونلاين' : '');
    let html = `<option value="pre" ${currentTask === 'pre' ? 'selected' : ''}>Pre-diploma</option>`;
    if (showGroups) {
      TASK_GROUPS.forEach((g) => {
        html += `<optgroup label="${g.label}">` + g.tasks.map((t) =>
          `<option value="${t}" ${currentTask === t ? 'selected' : ''}>${label(t)}</option>`).join('') + '</optgroup>';
      });
    } else {
      for (let t = 1; t <= 17; t++) html += `<option value="${t}" ${currentTask === t ? 'selected' : ''}>${label(t)}</option>`;
    }
    box.innerHTML = html;
    box.value = String(currentTask);
    box.onchange = () => { currentTask = box.value === 'pre' ? 'pre' : Number(box.value); renderAll(); if (window.__pushGradesSel) window.__pushGradesSel(); };
  }
  function renderStudentChips() {
    const box = $('studentChips');
    box.innerHTML = filtered().map((st) =>
      `<option value="${escapeHtml(st.code)}" ${currentStudent === st.code ? 'selected' : ''}>${escapeHtml(st.code.replace(/EDUR\d+$/, ''))} — ${escapeHtml(st.name)}</option>`).join('');
    if (currentStudent) box.value = currentStudent;
    box.onchange = () => { currentStudent = box.value; renderAll(); if (window.__pushGradesSel) window.__pushGradesSel(); };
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
    renderOnlineBox();
    renderSideInsights();
    renderList();
  }
  function renderOnlineBox() {
    const box = $('onlineBox');
    if (!box) return;
    const mayMark = me && (me.role === 'Owner' || me.role === 'Team Manager');
    box.hidden = !(mode === 'task' && currentTask !== 'pre' && (mayMark || isOnlineTask(currentTask) || isCancelledTask(currentTask)));
    const btn = $('onlineToggle');
    btn.hidden = !mayMark;
    btn.textContent = isOnlineTask(currentTask)
      ? '↩️ إرجاع Task ' + currentTask + ' أوفلاين'
      : '🌐 تحديد Task ' + currentTask + ' أونلاين (كل الجروبات)';
    const cancelBtn = $('cancelToggle');
    cancelBtn.hidden = !mayMark;
    cancelBtn.textContent = isCancelledTask(currentTask)
      ? '↩️ عدم إلغاء Task ' + currentTask
      : '🚫 إلغاء Task ' + currentTask + ' (كل الجروبات)';
    $('onlineNote').textContent = isCancelledTask(currentTask)
      ? '🚫 التاسك ده ملغي على كل الجروبات: إدخال الدرجات مقفول، ومش بيتحسب في أي متوسط أو متابعة.'
      : isOnlineTask(currentTask)
        ? '🌐 المحاضرة دي أونلاين على كل الجروبات: إدخال الدرجات مقفول فيها، ودرجة الحضور مش بتتحسب.'
        : 'الأونلاين والإلغاء بيطبقوا على كل الجروبات. الأونلاين يقفل الإدخال والحضور ما يتحسبش، والإلغاء يشيل التاسك من كل الحسابات.';
  }
  $('onlineToggle').onclick = async () => {
    if (!currentGroup || currentTask === 'pre') return;
    const set = new Set(onlineTasks);
    if (set.has(currentTask)) set.delete(currentTask); else set.add(currentTask);
    try {
      const out = await backend('setOnlineTasks', { onlineTasks: [...set] });
      onlineTasks = out.onlineTasks || [];
      saveCache();
      await writeOnlineConfigToSheet();
      renderGroupBar();
      renderAll();
    } catch (e) { alert(e.message); }
  };
  $('cancelToggle').onclick = async () => {
    if (!currentGroup || currentTask === 'pre') return;
    const set = new Set(cancelledTasks);
    if (set.has(currentTask)) set.delete(currentTask); else set.add(currentTask);
    try {
      const out = await backend('setCancelledTasks', { cancelledTasks: [...set] });
      cancelledTasks = out.cancelledTasks || [];
      if (Array.isArray(out.onlineTasks)) onlineTasks = out.onlineTasks;
      saveCache();
      await writeOnlineConfigToSheet();
      renderGroupBar();
      renderAll();
    } catch (e) { alert(e.message); }
  };
  async function writeOnlineConfigToSheet() {
    if (!currentGroup || !currentGroup.sheetId || !accessToken) return;
    try {
      const meta = await sheetsFetch(currentGroup.sheetId + '?fields=sheets.properties.title');
      const titles = (meta.sheets || []).map((x) => x.properties.title);
      if (!titles.includes('إعدادات')) {
        await sheetsFetch(currentGroup.sheetId + ':batchUpdate', {
          method: 'POST',
          body: JSON.stringify({
            requests: [{ addSheet: { properties: { title: 'إعدادات', hidden: true } } }],
          }),
        });
      }
      await sheetsFetch(currentGroup.sheetId + '/values/' +
        encodeURIComponent('إعدادات!A1:A2') + '?valueInputOption=RAW', {
        method: 'PUT',
        body: JSON.stringify({ values: [[JSON.stringify(onlineTasks)], [JSON.stringify(cancelledTasks)]] }),
      });
    } catch (e) { /* الموقع شغال من السجل، والشيت يتظبط بعدين */ }
  }
  $('modeTask').onclick = () => { if (mode !== 'task') { mode = 'task'; renderAll(); if (window.__pushGradesSel) window.__pushGradesSel(); } };
  $('modeStudent').onclick = () => { if (mode !== 'student') { mode = 'student'; renderAll(); if (window.__pushGradesSel) window.__pushGradesSel(); } };
  $('toggleGroups').onclick = () => {
    showGroups = !showGroups;
    $('toggleGroups').textContent = showGroups ? 'إخفاء المجموعات' : 'إظهار المجموعات';
    renderTaskChips();
  };
  $('searchInput').addEventListener('input', () => { if (mode === 'student') renderStudentChips(); renderList(); });
  $('quickFilter').onchange = () => {
    quickFilter = $('quickFilter').value;
    if (mode !== 'task') mode = 'task';
    renderAll();
    if (window.__pushGradesSel) window.__pushGradesSel();
  };
  $('refreshBtn').onclick = () => loadData(true);

  /* ---------- الدخول والصلاحيات ----------
     الهوية من Backend المنظومة (جلسة دائمة لحد الخروج اليدوي)،
     وصلاحية الشيتات من جوجل بتوكن منفصل بيتجدد بصمت. */
  const SESSION_KEY = 'eduneers_shared_session';
  const CACHE_KEY = 'eduneers_grades_cache';
  const AUTH_KEY = 'gk-auth';
  const LAST_GROUP_KEY = 'eduneers_grades_group';
  const ACCOUNT_PROBLEM = 'يوجد مشكلة في حسابك، برجاء الرجوع إلى المالك.';
  let refreshTimer = null;


  async function backend(action, payload = {}, idToken = null, opts = {}) {
  const label = LOAD_LABELS[action] || action;
  if (!opts.silent) loadStart(label + '…');
  try {
    const out = await backendRaw(action, payload, idToken);
    if (!opts.silent) loadDone(label);
    return out;
  } catch (e) {
    if (!opts.silent) loadFail(label + ': ' + e.message);
    throw e;
  }
  }
  async function backendRaw(action, payload = {}, idToken = null) {
    let res;
    try {
      res = await fetch(CFG.backendUrl, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, sessionToken, idToken, ...payload }),
      });
    } catch (e) { throw new Error('مش قادر أوصل للـBackend. اتأكد من النت وحاول تاني.'); }
    let data;
    try { data = await res.json(); }
    catch (e) { throw new Error('رد الـBackend مش مفهوم.'); }
    if (!data.ok) {
      const err = new Error(data.message || 'حصل خطأ.');
      err.code = data.error;
      throw err;
    }
    return data;
  }
  const isAccountGone = (e) => ['unauthorized', 'not_registered', 'disabled'].includes(e.code);

  function saveCache() {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ me, groups, currentGroup, onlineTasks, cancelledTasks }));
    } catch (e) { /* من غير كاش عادي */ }
  }
  function readCache() {
    try { return JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); }
    catch (e) { return null; }
  }
  function showView(name) {
    ['loginView', 'deniedView', 'appView'].forEach((v) => { $(v).hidden = v !== name; });
    // أقسام القائمة الجانبية + روابط المنظومة حسب الدور (الكادر/الكوردينتور/الإدارة)
    applySidebarRole(me ? me.role : null);
  }

  /* توكن الشيتات */
  function storedAuth() {
    try { return JSON.parse(localStorage.getItem(AUTH_KEY) || 'null'); }
    catch (e) { return null; }
  }
  function saveAuth(email, expiresInSec) {
    localStorage.setItem(AUTH_KEY, JSON.stringify({
      accessToken, email: email || (me && me.email) || '',
      expiresAt: Date.now() + (Number(expiresInSec) || 3600) * 1000,
    }));
    scheduleSilentRefresh();
  }
  function scheduleSilentRefresh() {
    clearTimeout(refreshTimer);
    const saved = storedAuth();
    if (!saved) return;
    const delay = Math.max(5000, saved.expiresAt - Date.now() - 5 * 60 * 1000);
    refreshTimer = setTimeout(() => { ensureSheetsToken(false); }, delay);
  }
  function ensureSheetsToken(interactive) {
    let saved = storedAuth();
    // توكن محفوظ من حساب جوجل تاني (جهاز مشترك/تبديل حساب) هيجيب 403
    // أو بيانات حساب غير صاحب الدخول: ارفضه واطلب سماح جديد.
    if (saved && me && saved.email && saved.email.toLowerCase() !== String(me.email || '').toLowerCase()) {
      try { localStorage.removeItem(AUTH_KEY); } catch (e) {}
      accessToken = null; saved = null;
    }
    if (accessToken && saved && saved.expiresAt > Date.now() + 30000) {
      return Promise.resolve(true);
    }
    if (saved && saved.accessToken && saved.expiresAt > Date.now() + 30000) {
      accessToken = saved.accessToken;
      scheduleSilentRefresh();
      return Promise.resolve(true);
    }
    if (!tokenClient) {
      // مكتبة جوجل لسه بتحمل: استنى لحد ما تجهز بدل ما نقول مفيش سماح.
      return new Promise((resolve) => {
        let tries = 0;
        const wait = () => {
          if (tokenClient) { ensureSheetsToken(interactive).then(resolve); return; }
          if (++tries > 30) { resolve(false); return; }
          setTimeout(wait, 300);
        };
        wait();
      });
    }
    return new Promise((resolve) => {
      tokenWaiters.push(resolve);
      tokenClient.requestAccessToken(interactive
        ? { hint: me ? me.email : undefined }
        : { prompt: '', hint: (me && me.email) || (saved && saved.email) || undefined });
    });
  }
  function initTokenClient() {
    tokenClient = google.accounts.oauth2.initTokenClient({
      client_id: CFG.googleClientId,
      scope: 'https://www.googleapis.com/auth/spreadsheets',
      callback: (resp) => {
        const ok = !resp.error && !!resp.access_token;
        if (ok) { accessToken = resp.access_token; saveAuth(me && me.email, resp.expires_in); }
        tokenWaiters.splice(0).forEach((r) => r(ok));
        if (ok && me && currentGroup && currentGroup.sheetId && !students.length) {
          $('authorizeBar').hidden = true;
          loadData();
        }
      },
    });
  }
  $('authorizeBtn').onclick = async () => {
    if (await ensureSheetsToken(true)) { $('authorizeBar').hidden = true; loadData(); }
  };

  /* شريط الجروب وإعداد الشيت */
  function renderGroupBar() {
    const admin = isAdmin();
    $('groupSelect').hidden = !admin;
    $('groupLabel').hidden = admin;
    if (admin) {
      $('groupSelect').innerHTML = groups.map((g) =>
        `<option value="${g.letter}" ${currentGroup && g.letter === currentGroup.letter ? 'selected' : ''}>` +
        `Group ${g.letter}${g.sheetId ? '' : ' (من غير شيت)'}</option>`).join('');
    } else if (currentGroup) {
      $('groupLabel').textContent = 'Group ' + currentGroup.letter;
    }
    const syncEl = $('syncStatus');
    if (currentGroup && currentGroup.syncUrl) {
      syncEl.textContent = '⚡ المزامنة الفورية مربوطة';
      syncEl.className = 'sync-status ok';
    } else {
      syncEl.textContent = '⚠️ المزامنة الفورية مش مربوطة';
      syncEl.className = 'sync-status warn';
    }
    const badge = $('onlineBadge');
    if (badge) {
      const parts = [];
      if (onlineTasks.length) parts.push('🌐 أونلاين: ' + onlineTasks.map((t) => 'Task ' + t).join('، '));
      if (cancelledTasks.length) parts.push('🚫 ملغي: ' + cancelledTasks.map((t) => 'Task ' + t).join('، '));
      badge.hidden = !parts.length;
      badge.textContent = parts.join(' · ');
    }
    const maySetup = me && (WRITE_ROLES.includes(me.role) || me.role === 'Coordinator');
    const noSheet = !currentGroup || !currentGroup.sheetId;
    $('sheetSetupForm').hidden = !maySetup;
    $('sheetSetupHint').textContent = noSheet
      ? 'شيت الجروب ده لسه مش مربوط. الصق رابط الشيت الجماعي مرة واحدة وهيتفتح على طول.'
      : 'تعديل رابط الشيت الجماعي أو رابط المزامنة الفورية للجروب ده.';
    if (currentGroup) {
      $('sheetUrlInput').value = currentGroup.sheetUrl || '';
      $('syncUrlInput').value = currentGroup.syncUrl || '';
    }
    $('list').innerHTML = noSheet ? '' : $('list').innerHTML;
    if (noSheet) { students = []; $('emptyMsg').hidden = true; }
    updateEmptyState();
  }
  function updateEmptyState() {
    const box = $('emptyState');
    if (!box) return;
    if (students.length) { box.hidden = true; return; }
    box.hidden = false;
    if (!currentGroup) {
      box.innerHTML = '<h2>مفيش جروب مختار</h2><p class="hint">اختار الجروب من القائمة اللي فوق جنب كلمة الجروب.</p>';
    } else if (!currentGroup.sheetId) {
      box.innerHTML = '<h2>Group ' + currentGroup.letter + ' لسه من غير شيت</h2>' +
        '<p class="hint">الجروب ده ما اتربطش بشيت جماعي لسه، فمفيش طلاب يظهروا. ' +
        'لو قصدك جروب تاني اختاره من القائمة فوق، أو اربط شيته من تاب 🔗 الربط.</p>';
    } else if (!accessToken) {
      box.innerHTML = '<h2>محتاجين إذن الوصول للشيتات</h2>' +
        '<p class="hint">دوس «السماح بالوصول للشيتات» فوق عشان الدرجات تظهر. ' +
        'الإذن ده من جوجل وبيتجدد لوحده بعد كده.</p>';
    } else {
      box.innerHTML = '<h2>لسه ما حملناش الطلاب</h2>' +
        '<p class="hint">لو الرسالة اللي فوق بتقول مفيش صلاحية، يبقى حساب ' +
        (me ? me.email : '') + ' مالوش وصول لشيت الجروب، ولازم مالك الشيت يشاركه معاه كمحرر.</p>';
    }
  }
  $('groupSelect').onchange = () => {
    currentGroup = groups.find((g) => g.letter === $('groupSelect').value) || null;
    if (currentGroup) localStorage.setItem(LAST_GROUP_KEY, currentGroup.letter);
    students = []; currentStudent = null;
    saveCache();
    renderGroupBar();
    loadStudentFiles();
    if (currentGroup && currentGroup.sheetId) loadData(true);
  };
  $('testSyncBtn').onclick = async () => {
    const url = $('syncUrlInput').value.trim() || (currentGroup && currentGroup.syncUrl) || '';
    const box = $('syncTestResult');
    box.hidden = false;
    if (!url) { box.textContent = '❗ مفيش رابط مزامنة مكتوب أصلاً.'; return; }
    box.textContent = '⏳ بنختبر رابط المزامنة…';
    try {
      const res = await fetch(url);
      const text = await res.text();
      let out = null;
      try { out = JSON.parse(text); } catch (e) { /* HTML */ }
      if (out && out.ok && out.service === 'group-k-sync') {
        box.textContent = '✅ رابط المزامنة شغال وبيرد صح. لو الدرجة لسه مش بتوصل فوري، المشكلة في كود الطالب أو ملفه.';
      } else if (out && out.service === 'eduneers-backend') {
        box.textContent = '❗ ده رابط الـBackend بتاع المنظومة، مش رابط مزامنة الشيت. الصق رابط Web App بتاع سكربت الشيت الجماعي.';
      } else if (!out) {
        box.textContent = '❗ الرابط بيرد بصفحة جوجل مش بنتيجة. غالباً النشر مش مضبوط: لازم Execute as: Me وAccess: Anyone، وبأحدث نسخة من الكود (Deploy ← Manage deployments ← New version).';
      } else {
        box.textContent = '❗ الرد مش متوقع: ' + text.slice(0, 120);
      }
    } catch (e) {
      box.textContent = '❗ مش قادر أوصل للرابط أصلاً. اتأكد إنه رابط /exec كامل وصح.';
    }
  };
  $('sheetSetupForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    showError($('sheetSetupError'), '');
    const sheetUrlIn = $('sheetUrlInput').value.trim();
    const syncUrlIn = $('syncUrlInput').value.trim();
    if (sheetUrlIn && !/\/spreadsheets\/d\/[A-Za-z0-9_-]+/.test(sheetUrlIn) &&
        !/^[A-Za-z0-9_-]{20,}$/.test(sheetUrlIn)) {
      showError($('sheetSetupError'), 'ده مش رابط Google Sheets. الصق رابط الشيت الجماعي نفسه (فيه /spreadsheets/d/)، مش رابط فولدر ولا رابط مزامنة.');
      return;
    }
    if (syncUrlIn && !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(syncUrlIn)) {
      showError($('sheetSetupError'), 'رابط المزامنة مش شكل Web App. لازم ينتهي بـ /exec.');
      return;
    }
    try {
      const data = await backend('setGroupSheet', {
        letter: currentGroup.letter,
        sheetUrl: $('sheetUrlInput').value.trim(),
        syncUrl: $('syncUrlInput').value.trim(),
      });
      currentGroup = data.group;
      groups = groups.map((g) => (g.letter === currentGroup.letter ? currentGroup : g));
      saveCache();
      renderGroupBar();
      if (currentGroup.sheetId) loadData();
    } catch (e) { showError($('sheetSetupError'), e.message); }
  });

  /* روابط الملفات الفردية: الرقم بس، والكود يتكون من الجروب والراوند */
  function codePreview() {
    const n = $('studentNumberInput').value.trim();
    if (!currentGroup || !n) return '—';
    return currentGroup.letter + Number(n) + 'EDUR' + (currentGroup.round || '11');
  }
  $('studentNumberInput').addEventListener('input', () => {
    $('studentCodePreview').textContent = codePreview();
  });
  /* Android/browser back button: undo the last in-site tap instead of
     leaving the site. Tab changes and the sidebar push a history
     entry; back closes the overlay first, then returns to the previous tab.
     The first entry is seeded with replaceState (and the restored tab
     replaces it), so back at the initial state exits normally — no trap.
     Auth/session/backend are untouched. */
  let __backTab = 'grades';
  let __backApplying = false;
  function __backState(tab, overlay, sel) { return { eduneersBack: 1, tab: tab, overlay: overlay || null, sel: sel || null }; }
  function __backPush(tab, overlay) {
    try {
      const cur = history.state;
      if (cur && cur.eduneersBack && cur.tab === tab && (cur.overlay || null) === (overlay || null)) return;
      history.pushState(__backState(tab, overlay), '', location.href);
    } catch (e) {}
  }
  function __backReplace(tab, overlay) {
    try { history.replaceState(__backState(tab, overlay), '', location.href); } catch (e) {}
  }
  function __backTabChange(which, opts) {
    const prev = __backTab;
    __backTab = which;
    if (__backApplying || (opts && opts.fromHistory)) return;
    if (opts && opts.restore) { __backReplace(which, null); return; }
    const cur = history.state;
    const overlayOpen = !!(cur && cur.eduneersBack && cur.overlay);
    if (which !== prev && !overlayOpen) __backPush(which, null);
    else if (overlayOpen) __backReplace(which, null); // choosing from an overlay consumes its entry
  }
  function __backShowSidebar(open) {
    const sb = document.getElementById('sidebar');
    const ov = document.getElementById('sidebarOverlay');
    if (sb) sb.hidden = !open;
    if (ov) ov.hidden = !open;
  }
  function __backOpenSidebar() {
    const sb = document.getElementById('sidebar');
    if (!sb || !sb.hidden) return;
    __backShowSidebar(true);
    __backPush(__backTab, 'sidebar');
  }
  function __backCloseSidebar() {
    const cur = history.state;
    if (cur && cur.eduneersBack && cur.overlay === 'sidebar') history.back();
    else __backShowSidebar(false);
  }
  window.addEventListener('popstate', (e) => {
    const s = e.state;
    __backApplying = true;
    try {
      if (s && s.eduneersBack) {
        if (s.tab && s.tab !== __backTab) setMainTab(s.tab, { fromHistory: true });
        if (s.sel) { mode = s.sel.mode; currentTask = s.sel.task; currentStudent = s.sel.student;
          quickFilter = s.sel.filter; $('quickFilter').value = quickFilter; renderAll(); }
        __backShowSidebar(s.overlay === 'sidebar');
      } else {
        __backShowSidebar(false);
      }
    } finally { __backApplying = false; }
  });
  __backReplace(__backTab, null); // seed initial entry; back here exits the site
  window.__pushGradesSel = function () {
    try { history.pushState(__backState(__backTab, null,
      { mode: mode, task: currentTask, student: currentStudent, filter: quickFilter }), '', location.href); } catch (e) {}
  };
  function setMainTab(which, opts) {
    if (['grades', 'links', 'dashboard', 'tools', 'top', 'certs', 'announce'].indexOf(which) < 0) which = 'grades';
    __backTabChange(which, opts);
    try { localStorage.setItem('eduneers_grades_tab', which); } catch (e) {}
    $('mainTabGrades').classList.toggle('active', which === 'grades');
    $('mainTabLinks').classList.toggle('active', which === 'links');
    $('mainTabDashboard').classList.toggle('active', which === 'dashboard');
    $('mainTabTools').classList.toggle('active', which === 'tools');
    $('mainTabTop').classList.toggle('active', which === 'top');
    $('mainTabCerts').classList.toggle('active', which === 'certs');
    $('mainTabAnnounce').classList.toggle('active', which === 'announce');
    [['mainTabGrades','grades'],['mainTabLinks','links'],['mainTabDashboard','dashboard'],
     ['mainTabTools','tools'],['mainTabTop','top'],['mainTabCerts','certs'],
     ['mainTabAnnounce','announce']].forEach(([id, name]) =>
      $(id).setAttribute('aria-selected', which === name ? 'true' : 'false'));
    $('sidebar').hidden = true;
    $('sidebarOverlay').hidden = true;
    $('gradesPane').hidden = which !== 'grades';
    $('linksPane').hidden = which !== 'links';
    $('dashboardPane').hidden = which !== 'dashboard';
    $('toolsPane').hidden = which !== 'tools';
    $('topPane').hidden = which !== 'top';
    $('certsPane').hidden = which !== 'certs';
    $('announcePane').hidden = which !== 'announce';
    document.body.classList.add('wide');
    if (which === 'links') {
      $('studentCodePreview').textContent = codePreview();
      loadStudentFiles().then(() => validateAllStudentFiles());
    }
    if (which === 'dashboard') renderDashboard();
    if (which === 'tools') renderTools(which);
    if (which === 'top') renderDashboard();
    if (which === 'certs') renderTools(which);
    if (which === 'announce') renderTools(which);
  }
  $('mainTabGrades').onclick = () => setMainTab('grades');
  $('mainTabLinks').onclick = () => setMainTab('links');
  $('mainTabDashboard').onclick = () => setMainTab('dashboard');
  $('mainTabTools').onclick = () => setMainTab('tools');
  $('mainTabTop').onclick = () => setMainTab('top');
  $('mainTabCerts').onclick = () => setMainTab('certs');
  $('mainTabAnnounce').onclick = () => setMainTab('announce');
  setTimeout(() => {
    const saved = location.hash === '#tools' ? 'tools'
      : (localStorage.getItem('eduneers_grades_tab') || 'grades');
    if (saved !== 'grades') setMainTab(saved, { restore: true });
  }, 800);

  /* لوحة المتابعة: نظرة عامة، نسبة خطر، توزيع مستوى، وجدول تفاصيل */
  let lecFrom = 1, lecTo = 17, selectedLec = 1; const excludedLecs = new Set();
  function inRange(t) { return t >= Math.min(lecFrom, lecTo) && t <= Math.max(lecFrom, lecTo) && !excludedLecs.has(t); }
  function rangeCount() { let n = 0; for (let t = 1; t <= 17; t++) if (inRange(t) && !isCancelledTask(t)) n++; return Math.max(1, n); }
  /* محاضرات الحضور المحسوبة (نفس تعريف أهلية الشهادة بالظبط): أوفلاين،
     غير ملغية، داخل الحصر، بند الحضور مش مستبعد، واتاخد فيها حضور فعلياً
     للجروب (طالب واحد على الأقل عنده قيمة حضور). غياب الطالب (فاضي) بصفر،
     والمحاضرة اللي لسه ما اتاخدش فيها حضور لأي حد بره المقام. */
  function attendanceLectures() {
    const lectures = [];
    for (let t = 1; t <= 17; t++) {
      if (!inRange(t) || isCancelledTask(t) || isOnlineTask(t)) continue;
      if (excludedComps[t] && excludedComps[t].has('attendance')) continue;
      if (students.some((st) => st.tasks[t].attendance !== '' && st.tasks[t].attendance != null)) {
        lectures.push(t);
      }
    }
    return lectures;
  }
  function studentStats(st) {
    const recorded = [];
    for (let t = 1; t <= 17; t++) {
      if (st.tasks[t].main !== '' && !isCancelledTask(t) && inRange(t)) recorded.push({ task: t, data: st.tasks[t] });
    }
    const avg = recorded.length
      ? recorded.reduce((sum, r) => sum + taskSum(r.data, isOnlineTask(r.task), r.task), 0) / recorded.length : null;
    const attLectures = attendanceLectures();
    const att = attLectures.length
      ? attLectures.reduce((sum, t) => sum + (Number(st.tasks[t].attendance) || 0), 0) / attLectures.length : null;
    const reasons = [];
    if (avg !== null && avg < 50) reasons.push('درجات قليلة');
    if (att !== null && att < 8) reasons.push('حضور قليل');
    if (rangeCount() - recorded.length >= 10) reasons.push('تاسكات ناقصة');
    const level = avg === null ? '—' : avg >= 85 ? 'ممتاز' : avg >= 70 ? 'جيد' : avg >= 50 ? 'مقبول' : 'ضعيف';
    const total = recorded.reduce((sum, r) => sum + taskSum(r.data, isOnlineTask(r.task), r.task), 0);
    return { student: st, recorded: recorded.length, missing: rangeCount() - recorded.length, avg, total, att, reasons, level };
  }
  async function bulkWrite(values, task, component) {
    if (sheetLayout !== 'row') {
      const out = await backend('bulkSetValues', {
        group: currentGroup.letter, task, component, values,
      });
      return out.count;
    }
    if (component !== 'main') {
      throw new Error('شيت الجروب ده صف واحد لكل طالب ومفيهوش عمود للبند ده — المتاح فيه درجة التاسك الأساسية بس.');
    }
    if (!accessToken) throw new Error('دوس «السماح بالوصول للشيتات» الأول عشان الحفظ يوصل للشيت.');
    const col = colLetter(ROW_TASK_COLS[task - 1]);
    const data = Object.keys(values).map((code) => {
      const st = students.find((x) => x.code === code);
      return st ? { range: `'Sheet1'!${col}${st.row}`, values: [[values[code]]] } : null;
    }).filter(Boolean);
    await sheetsFetch(currentGroup.sheetId + '/values:batchUpdate', {
      method: 'POST',
      body: JSON.stringify({ valueInputOption: 'USER_ENTERED', data }),
    });
    return data.length;
  }
  async function renderTools(which) {
    $('bulkTask').innerHTML = Array.from({ length: 17 }, (_, i) => i + 1).map((t) =>
      `<option value="${t}">Task ${t}${isCancelledTask(t) ? ' 🚫 ملغي' : isOnlineTask(t) ? ' 🌐 أونلاين' : ''}</option>`).join('');
    $('announceForm').hidden = !(me && ['Owner', 'Team Manager'].includes(me.role));
    // الـCadre Manager متابعة بس: أدوات الحفظ الجماعي مقفولة عنده في الواجهة والسيرفر.
    ['bulkGridBtn', 'bulkBtn', 'pasteSaveBtn', 'pastePreviewBtn'].forEach((id) => {
      if ($(id)) $(id).disabled = !canEdit();
    });
    renderBulkGrid();
    try {
      const out = await backend('listAnnouncements', {}, null, { silent: which !== 'announce' });
      $('announceList').innerHTML = (out.announcements || []).length
        ? out.announcements.map((a) =>
          `<div class="audit-row">📣 ${escapeHtml(a.message)}<div class="hint">${escapeHtml(a.createdBy)}</div></div>`).join('')
        : '<p class="hint">مفيش إعلانات.</p>';
    } catch (e) { $('announceList').innerHTML = '<p class="hint">مش قادر أجيب الإعلانات دلوقتي.</p>'; }
    const rows = [];
    for (let t = 1; t <= 17; t++) {
      const vals = isCancelledTask(t) ? [] : students.filter((st) => st.tasks[t].main !== '')
        .map((st) => taskSum(st.tasks[t], isOnlineTask(t), t));
      rows.push({ t, n: vals.length,
        avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null,
        max: vals.length ? Math.max(...vals) : null });
    }
    $('comparisonTable').innerHTML =
      '<div class="details-wrap"><table class="details-table"><thead><tr><th>التاسك</th><th>اتسجل لعدد</th>' +
      '<th>المتوسط</th><th>الأعلى</th><th>الحالة</th></tr></thead><tbody>' +
      rows.map((r) => `<tr><td>Task ${r.t}</td><td>${r.n}</td>` +
        `<td>${r.avg === null ? '—' : r.avg.toFixed(1)}</td><td>${r.max === null ? '—' : r.max}</td>` +
        `<td>${isCancelledTask(r.t) ? '🚫 ملغي' : isOnlineTask(r.t) ? '🌐 أونلاين' : '✅'}</td></tr>`).join('') +
      '</tbody></table></div>';
    renderCertDesigner();
    const top = students.map(studentStats).filter((x) => x.avg !== null)
      .sort((a, b) => b.total - a.total).slice(0, 10);
    $('certGrid').innerHTML = top.map((x, i) =>
      `<div class="certificate">
         <div class="cert-logo">⚡ Eduneers</div>
         <h3>شهادة تقدير</h3>
         <p>تُمنح هذه الشهادة إلى</p>
         <div class="cert-name">${escapeHtml(x.student.name)}</div>
         <p>${escapeHtml(x.student.code)} · Group ${currentGroup ? escapeHtml(currentGroup.letter) : ''}</p>
         <p>لتميّزه وحصوله على المركز ${i + 1} بمجموع كلي ${x.total.toFixed(0)}</p>
       </div>`).join('') || '<p class="hint">لسه مفيش درجات كفاية للشهادات.</p>';
  }
  function renderBulkGrid() {
    const component = $('bulkComponent').value;
    const task = Number($('bulkTask').value || 1);
    $('bulkGrid').innerHTML = students.map((st) =>
      `<label class="bulk-student"><span>${escapeHtml(st.name)}<small>${escapeHtml(st.code)}</small></span>
       <input type="number" min="0" step="any" data-code="${escapeHtml(st.code)}" ${canEdit() ? '' : 'disabled'}
         value="${escapeHtml(st.tasks[task][component] ?? '')}"></label>`).join('')
      || '<p class="hint">مفيش طلاب محملين.</p>';
  }
  $('bulkComponent').onchange = renderBulkGrid;
  $('bulkTask').onchange = renderBulkGrid;
  $('bulkGridBtn').onclick = async () => {
    const status = $('bulkGridStatus'); status.hidden = false;
    // ابعت اللي اتغيّر بس: خانة فاضية ما اتلمستش ما تمسحش قيمة
    // اتسجلت في الشيت بعد ما الصفحة حملت (حضور كادر مثلاً).
    const taskNow = Number($('bulkTask').value), compNow = $('bulkComponent').value;
    const values = {};
    document.querySelectorAll('#bulkGrid input[data-code]').forEach((input) => {
      const st = students.find((x) => x.code === input.dataset.code);
      const before = st ? st.tasks[taskNow][compNow] : '';
      const now = input.value === '' ? '' : Number(input.value);
      if (String(before ?? '') !== String(now)) values[input.dataset.code] = now;
    });
    if (!Object.keys(values).length) {
      status.textContent = 'مفيش تغييرات تتحفظ.';
      return;
    }
    status.textContent = '⏳ بنحفظ درجات كل الطلاب…';
    try {
      const count = await bulkWrite(values, Number($('bulkTask').value), $('bulkComponent').value);
      status.textContent = '✅ اتحفظت درجات ' + count + ' طالب في الشيت الجماعي، والمزامنة هتوصلها للفردي.';
      await loadData();
      renderBulkGrid();
    } catch (e) { status.textContent = '❗ ' + e.message; }
  };
  function parsePasted() {
    const codesRaw = $('pasteCodes').value.split(/\n/).map((x) => x.trim()).filter(Boolean);
    const gradesRaw = $('pasteGrades').value.split(/\n/).map((x) => x.trim()).filter(Boolean);
    const rows = [];
    codesRaw.forEach((raw, i) => {
      const m = raw.toUpperCase().match(/^(?:[A-Z])?(\d+)(?:EDUR\d*)?$/) ||
        raw.toUpperCase().match(/^(?:[A-Z])?(\d+)ED(?:UR\d*)?$/);
      const number = m ? Number(m[1]) : null;
      const student = number === null ? null
        : students.find((st) => Number((st.code.match(/\d+/) || [])[0]) === number);
      rows.push({ raw, number, student, grade: gradesRaw[i] });
    });
    return { rows, codesCount: codesRaw.length, gradesCount: gradesRaw.length };
  }
  function renderPastePreview() {
    const { rows, codesCount, gradesCount } = parsePasted();
    $('pastePreview').innerHTML =
      (codesCount !== gradesCount
        ? `<p class="error">❗ عدد الأكواد ${codesCount} وعدد الدرجات ${gradesCount}، لازم يبقوا قد بعض.</p>` : '') +
      '<div class="details-wrap"><table class="details-table"><thead><tr><th>#</th><th>الكود الملصوق</th>' +
      '<th>الطالب</th><th>الدرجة</th></tr></thead><tbody>' +
      rows.map((r, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(r.raw)}</td>` +
        `<td>${r.student ? escapeHtml(r.student.name) + ' (' + escapeHtml(r.student.code) + ')' : '❗ مش معروف'}</td>` +
        `<td>${escapeHtml(r.grade ?? '❗ مفيش درجة')}</td></tr>`).join('') +
      '</tbody></table></div>';
    return rows;
  }
  $('pastePreviewBtn').onclick = renderPastePreview;
  $('pasteSaveBtn').onclick = async () => {
    const status = $('pasteStatus'); status.hidden = false;
    const { rows, codesCount, gradesCount } = parsePasted();
    renderPastePreview();
    if (!rows.length) { status.textContent = '❗ الصق الأكواد والدرجات الأول.'; return; }
    if (codesCount !== gradesCount) { status.textContent = '❗ عدد الأكواد والدرجات مش قد بعض.'; return; }
    const unknown = rows.filter((r) => !r.student);
    if (unknown.length) {
      status.textContent = '❗ أكواد مش معروفة: ' + unknown.map((r) => r.raw).join('، ');
      return;
    }
    const seen = new Set(), dupes = [];
    rows.forEach((r) => {
      if (seen.has(r.student.code)) dupes.push(r.student.code);
      seen.add(r.student.code);
    });
    if (dupes.length) {
      status.textContent = '❗ أكواد مكررة في اللصق: ' + [...new Set(dupes)].join('، ') + ' — شيل التكرار الأول.';
      return;
    }
    const badGrade = rows.filter((r) => r.grade === undefined || r.grade === '' || Number.isNaN(Number(r.grade)));
    if (badGrade.length) {
      status.textContent = '❗ درجات مش أرقام عند: ' + badGrade.map((r) => r.student.code).join('، ');
      return;
    }
    const values = {};
    rows.forEach((r) => { values[r.student.code] = Number(r.grade); });
    status.textContent = '⏳ بنحفظ الدرجات الملصوقة…';
    try {
      const count = await bulkWrite(values, Number($('bulkTask').value), $('bulkComponent').value);
      status.textContent = '✅ اتحفظت درجات ' + count + ' طالب بالترتيب اللي لصقته.';
      await loadData();
      renderBulkGrid();
    } catch (e) { status.textContent = '❗ ' + e.message; }
  };
  $('bulkSameToggle').onclick = () => {
    const box = $('bulkSameBox');
    box.hidden = !box.hidden;
    $('bulkSameToggle').textContent = box.hidden ? 'إظهار: قيمة واحدة للكل' : 'إخفاء: قيمة واحدة للكل';
  };
  $('bulkBtn').onclick = async () => {
    const status = $('bulkStatus'); status.hidden = false;
    const value = $('bulkValue').value;
    if (value === '') { status.textContent = '❗ اكتب القيمة الأول.'; return; }
    if (!confirm('هيتسجل ' + value + ' لكل طلاب الجروب في Task ' + $('bulkTask').value + '، متأكد؟')) return;
    status.textContent = '⏳ بنطبق على كل الطلاب…';
    try {
      let count;
      if (sheetLayout === 'row') {
        const values = {};
        students.forEach((st) => { values[st.code] = Number(value); });
        count = await bulkWrite(values, Number($('bulkTask').value), $('bulkComponent').value);
      } else {
        const out = await backend('bulkSet', {
          group: currentGroup.letter, task: Number($('bulkTask').value),
          component: $('bulkComponent').value, value: Number(value),
        });
        count = out.count;
      }
      status.textContent = '✅ اتسجلت لـ ' + count + ' طالب في الشيت الجماعي، والمزامنة هتوصلها للفردي.';
      await loadData();
    } catch (e) { status.textContent = '❗ ' + e.message; }
  };
  $('announceBtn').onclick = async () => {
    const status = $('announceStatus'); status.hidden = false;
    try {
      await backend('postAnnouncement', { message: $('announceText').value.trim() });
      $('announceText').value = '';
      status.textContent = '✅ الإعلان اتنشر.';
      renderTools();
    } catch (e) { status.textContent = '❗ ' + e.message; }
  };
  $('printCertsBtn').onclick = () => window.print();
  function renderDashboard() {
    const lf = $('lecFrom'), lt = $('lecTo');
    if (lf && !lf.dataset.wired) {
      lf.dataset.wired = '1';
      lf.onchange = () => { lecFrom = Math.min(17, Math.max(1, Number(lf.value) || 1)); renderDashboard(); };
      lt.onchange = () => { lecTo = Math.min(17, Math.max(1, Number(lt.value) || 17)); renderDashboard(); };
    }
    if ($('excludeChips')) {
      $('excludeChips').innerHTML = Array.from({length:17},(_,i)=>i+1).map(t => {
        const ex = excludedComps[t] ? [...excludedComps[t]] : [];
        const mark = excludedLecs.has(t) ? '🚫 مستبعدة كلها · ' : (ex.length ? `✂️ مستبعد منها ${ex.length} · ` : '');
        return `<option value="${t}" ${selectedLec===t?'selected':''}>${mark}محاضرة ${t}${isCancelledTask(t)?' 🚫 ملغي':isOnlineTask(t)?' 🌐 أونلاين':''}</option>`;
      }).join('');
      $('excludeChips').value = String(selectedLec);
      $('excludeChips').onchange = () => { selectedLec = Number($('excludeChips').value); renderDashboard(); };
      const compLabels = { main:'📋 درجة التاسك', attendance:'✅ الحضور', feedback:'💬 الفيدباك', attitude:'⭐ السلوك Attitude', quiz:'📝 الكويز', bonus:'🎁 البونص' };
      const cur = excludedComps[selectedLec] || new Set();
      $('compChips').innerHTML =
        `<label class="comp-check ${excludedLecs.has(selectedLec)?'on':''}"><input type="checkbox" data-comp="all" ${excludedLecs.has(selectedLec)?'checked':''}> استبعاد محاضرة ${selectedLec} كلها</label>` +
        Object.keys(compLabels).map(k =>
          `<label class="comp-check ${cur.has(k)?'on':''}"><input type="checkbox" data-comp="${k}" ${cur.has(k)?'checked':''}> استبعاد ${compLabels[k]}</label>`).join('');
      $('compChips').querySelectorAll('[data-comp]').forEach(b => b.onchange = () => {
        const k = b.dataset.comp;
        if (k === 'all') {
          excludedLecs.has(selectedLec) ? excludedLecs.delete(selectedLec) : excludedLecs.add(selectedLec);
        } else {
          if (!excludedComps[selectedLec]) excludedComps[selectedLec] = new Set();
          excludedComps[selectedLec].has(k) ? excludedComps[selectedLec].delete(k) : excludedComps[selectedLec].add(k);
          if (!excludedComps[selectedLec].size) delete excludedComps[selectedLec];
        }
        renderDashboard();
      });
      $('rangeHint').textContent = `الحصر الحالي: من محاضرة ${Math.min(lecFrom,lecTo)} إلى ${Math.max(lecFrom,lecTo)}` +
        (excludedLecs.size ? ` · مستبعد: ${[...excludedLecs].sort((a,b)=>a-b).join('، ')}` : ' · مفيش محاضرات مستبعدة') +
        ` · المجموع والمتوسط والمتميزين محسوبين على ${rangeCount()} محاضرة.` +
        (Object.keys(excludedComps).length ? ` · استبعاد بنود: ${Object.entries(excludedComps).map(([t,set])=>`محاضرة ${t} (${[...set].join('، ')})`).join(' · ')}` : '');
    }
    if (!students.length) {
      $('kpiGrid').innerHTML = '<p class="hint">لسه مفيش بيانات طلاب محملة للجروب ده.</p>';
      $('riskGauge').innerHTML = ''; $('riskCount').innerHTML = '';
      $('atRiskList').innerHTML = ''; $('levelChart').innerHTML = '';
      $('taskChart').innerHTML = ''; $('reasonChart').innerHTML = '';
      $('detailsTable').innerHTML = ''; $('topStudents').innerHTML = '';
      return;
    }
    const stats = students.map(studentStats);
    const withAvg = stats.filter((x) => x.avg !== null);
    const overall = withAvg.length
      ? withAvg.reduce((sum, x) => sum + x.avg, 0) / withAvg.length : 0;
    const withAtt = stats.filter((x) => x.att !== null);
    const attPct = withAtt.length
      ? Math.round(100 * withAtt.reduce((sum, x) => sum + x.att, 0) / withAtt.length / 15) : 0;
    const recordedPct = students.length
      ? Math.round(100 * stats.reduce((sum, x) => sum + x.recorded, 0) / (students.length * rangeCount())) : 0;
    const atRisk = stats.filter((x) => x.reasons.length)
      .sort((a, b) => (a.avg ?? 999) - (b.avg ?? 999));
    const riskPct = students.length ? Math.round(100 * atRisk.length / students.length) : 0;

    const kpi = (v, label, icon, cls) =>
      `<div class="kpi ${cls}"><span>${label}</span><b>${v}</b><i>${icon}</i></div>`;
    $('kpiGrid').innerHTML =
      kpi(students.length, 'إجمالي الطلاب', '👥', 'kpi-blue') +
      kpi(attPct + '%', 'متوسط الحضور', '🗓️', 'kpi-green') +
      kpi(overall ? overall.toFixed(0) + '%' : '—', 'متوسط الدرجات', '🎓', 'kpi-pink') +
      kpi(recordedPct + '%', 'اكتمال التاسكات', '📝', 'kpi-cyan');

    const arc = 251 * riskPct / 100;
    $('riskGauge').innerHTML =
      `<svg viewBox="0 0 200 110" class="gauge-svg" aria-label="${riskPct}%">
         <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--border)" stroke-width="16" stroke-linecap="round"/>
         <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="#4f46e5" stroke-width="16"
           stroke-linecap="round" stroke-dasharray="${arc} 999"/>
       </svg>
       <div class="gauge-value">${riskPct}%</div>
       <div class="gauge-sub">من طلاب الجروب</div>`;
    $('riskCount').innerHTML = `<b>${atRisk.length}</b> طالب معرض للخطر ⚠️`;
    $('atRiskList').innerHTML = atRisk.length ? atRisk.slice(0, 10).map((x, i) => `
      <div class="top-risk-row">
        <span class="risk-rank">${i + 1}</span>
        <span class="risk-name">${escapeHtml(x.student.name)}</span>
        <b class="risk-score">${x.avg === null ? '—' : x.avg.toFixed(0)}</b>
      </div>`).join('')
      : '<p class="hint">مفيش طلاب معرضين للخطر حالياً 🎉</p>';

    const levels = [
      ['ممتاز', '#4f46e5', withAvg.filter((x) => x.avg >= 85).length],
      ['جيد', '#16a34a', withAvg.filter((x) => x.avg >= 70 && x.avg < 85).length],
      ['مقبول', '#f59e0b', withAvg.filter((x) => x.avg >= 50 && x.avg < 70).length],
      ['ضعيف', '#ec4899', withAvg.filter((x) => x.avg < 50).length],
    ];
    const totalLevel = Math.max(1, withAvg.length);
    $('levelChart').innerHTML =
      `<div class="level-count">عدد الطلاب <b>${withAvg.length}</b></div>
       <div class="stacked-bar">${levels.map(([label, color, n]) =>
         n ? `<div style="width:${100 * n / totalLevel}%;background:${color}" title="${label}: ${n}"></div>` : '').join('')}</div>
       <div class="level-legend">${levels.map(([label, color, n]) =>
         `<span><i style="background:${color}"></i>${label} <b>${n}</b></span>`).join('')}</div>`;

    const taskAvgs = [];
    for (let t = 1; t <= 17; t++) {
      const vals = isCancelledTask(t) ? [] : students.filter((st) => st.tasks[t].main !== '').map((st) => sumOf(st, t));
      taskAvgs.push(vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null);
    }
    const pts = taskAvgs.map((avg, i) => avg === null ? null
      : `${46 + i * (534 / 16)},${170 - Math.min(100, avg) * 1.5}`).filter(Boolean).join(' ');
    $('taskChart').innerHTML =
      `<svg viewBox="0 0 600 200" class="line-chart" dir="ltr">
         ${[0, 25, 50, 75, 100].map((v) =>
           `<line x1="46" x2="580" y1="${170 - v * 1.5}" y2="${170 - v * 1.5}" stroke="var(--border)"/>
            <text x="38" y="${174 - v * 1.5}" font-size="11" text-anchor="end" fill="var(--muted)">${v}</text>`).join('')}
         <polyline points="${pts}" fill="none" stroke="#4f46e5" stroke-width="3" stroke-linejoin="round"/>
         ${taskAvgs.map((avg, i) => avg === null ? '' :
           `<circle cx="${46 + i * (534 / 16)}" cy="${170 - Math.min(100, avg) * 1.5}" r="3.5" fill="#0ea5a4"/>
            <text x="${46 + i * (534 / 16)}" y="192" font-size="10" text-anchor="middle" fill="var(--muted)">${i + 1}</text>`).join('')}
       </svg>
       <p class="hint center">رقم التاسك من 1 لـ 17</p>`;

    const reasonCounts = ['درجات قليلة', 'حضور قليل', 'تاسكات ناقصة'].map((r) =>
      [r, stats.filter((x) => x.reasons.includes(r)).length]);
    const maxReason = Math.max(1, ...reasonCounts.map((r) => r[1]));
    $('reasonChart').innerHTML = reasonCounts.map(([label, n]) => `
      <div class="bar-row"><span>${label}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${100 * n / maxReason}%"></div></div>
        <span>${n}</span></div>`).join('');

    const medals = ['🥇', '🥈', '🥉'];
    const distinguished = withAvg.slice().sort((a, b) => b.total - a.total).slice(0, 10);
    $('topStudents').innerHTML = distinguished.map((x, i) => `
      <div class="top-student ${i < 3 ? 'podium' : ''}">
        <div class="top-student-rank">${medals[i] || (i + 1)}</div>
        <div class="top-student-name">${escapeHtml(x.student.name)}</div>
        <div class="code" dir="ltr">${escapeHtml(x.student.code)}</div>
        <div class="top-student-avg">${x.total.toFixed(0)}</div><div class="hint">المجموع الكلي</div>
        <div class="hint">حضور ${x.att === null ? '—' : Math.round(100 * x.att / 15) + '%'} · ${x.recorded}/${rangeCount()} تاسك</div>
      </div>`).join('') || '<p class="hint">لسه مفيش درجات مرصودة.</p>';

    const flag = (on, text) => on ? `<span class="flag-on">${text}</span>` : '<span class="flag-off">—</span>';
    $('detailsTable').innerHTML =
      `<thead><tr>
         <th>الكود</th><th>اسم الطالب</th><th>متوسط الدرجات</th><th>الحضور</th>
         <th>تاسكات مرصودة</th><th>المستوى</th><th>درجات قليلة</th>
         <th>حضور قليل</th><th>تاسكات ناقصة</th><th>معرض للخطر</th>
       </tr></thead><tbody>` +
      stats.slice().sort((a, b) => (a.avg ?? 999) - (b.avg ?? 999)).map((x) => `
        <tr class="${x.reasons.length ? 'row-risk' : ''}">
          <td dir="ltr">${escapeHtml(x.student.code)}</td>
          <td class="td-name">${escapeHtml(x.student.name)}</td>
          <td>${x.avg === null ? '—' : x.avg.toFixed(1)}</td>
          <td>${x.att === null ? '—' : Math.round(100 * x.att / 15) + '%'}</td>
          <td>${x.recorded} / ${rangeCount()}</td>
          <td>${x.level}</td>
          <td>${flag(x.reasons.includes('درجات قليلة'), 'درجات قليلة')}</td>
          <td>${flag(x.reasons.includes('حضور قليل'), 'حضور قليل')}</td>
          <td>${flag(x.reasons.includes('تاسكات ناقصة'), 'تاسكات ناقصة')}</td>
          <td>${x.reasons.length ? '<b class="flag-on">أيوه</b>' : 'لأ'}</td>
        </tr>`).join('') + '</tbody>';
  }

  async function loadStudentFiles() {
    if (!currentGroup || !sessionToken) return;
    try {
      const data = await backend('listStudentFiles', { letter: currentGroup.letter }, null, { silent: true });
      studentFilesMap = {};
      data.files.forEach((f) => { studentFilesMap[f.code] = f.fileId; });
      renderStudentFiles(data.files);
    } catch (e) { /* نسخة Backend قديمة: المزامنة تشتغل من غير روابط مسجلة */ }
  }
  function renderStudentFiles(files) {
    const mayEdit = canEdit();
    const summary = $('linksSummary');
    if (summary) {
      summary.innerHTML =
        `<div class="summary">
           <div class="stat"><b>${files.length}</b><span>رابط فردي مسجل</span></div>
           <div class="stat"><b>${students.length || '—'}</b><span>طالب في الجروب</span></div>
           <div class="stat"><b>${currentGroup && currentGroup.syncUrl ? '⚡' : '⚠️'}</b>
             <span>${currentGroup && currentGroup.syncUrl ? 'المزامنة مربوطة' : 'المزامنة مش مربوطة'}</span></div>
           <div class="stat"><b>${currentGroup ? currentGroup.round : '—'}</b><span>راوند الجروب</span></div>
         </div>`;
    }
    $('studentFileForm').hidden = !mayEdit;
    $('studentFilesList').innerHTML = files.length ? files.map((f) => `
      <div class="student-file-row">
        <b dir="ltr">${escapeHtml(f.code)}</b>
        <span class="file-status wait" data-code="${escapeHtml(f.code)}">لسه ما اتفحصش</span>
        <a href="${escapeHtml(f.fileUrl)}">فتح الملف ↗</a>
        ${mayEdit ? `<button class="btn small ghost delete-student-file" data-code="${escapeHtml(f.code)}" type="button">حذف</button>` : ''}
      </div>`).join('')
      : '<p class="hint">لسه مفيش روابط ملفات فردية مسجلة للجروب ده.</p>';
    document.querySelectorAll('.delete-student-file').forEach((btn) => {
      btn.onclick = async () => {
        try {
          await backend('deleteStudentFile', { letter: currentGroup.letter, code: btn.dataset.code });
          loadStudentFiles();
        } catch (e) { showError($('studentFileError'), e.message); }
      };
    });
  }
  $('studentFileForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    showError($('studentFileError'), '');
    $('studentFileOk').hidden = true;
    try {
      const expectedCode = codePreview();
      const urlText = $('studentFileUrlInput').value.trim();
      const idMatch = urlText.match(/\/spreadsheets\/d\/([A-Za-z0-9_-]+)/);
      if (idMatch && expectedCode !== '—') {
        const check = await validateStudentFile(
          { code: expectedCode, fileId: idMatch[1] }, true);
        if (check.ok === false) {
          showError($('studentFileError'), check.text + ' — ما اتسجلش، صلّح الرابط الأول.');
          return;
        }
      }
      const data = await backend('setStudentFile', {
        letter: currentGroup.letter,
        number: $('studentNumberInput').value.trim(),
        fileUrl: $('studentFileUrlInput').value.trim(),
      });
      $('studentFileOk').textContent = 'اتسجل ' + data.file.code + ' ✅';
      $('studentFileOk').hidden = false;
      $('studentNumberInput').value = '';
      $('studentFileUrlInput').value = '';
      $('studentCodePreview').textContent = codePreview();
      loadStudentFiles();
    } catch (e) { showError($('studentFileError'), e.message); }
  });

  async function afterLogin(data) {
    me = data.user;
    if (Array.isArray(data.onlineTasks)) onlineTasks = data.onlineTasks;
    if (Array.isArray(data.cancelledTasks)) cancelledTasks = data.cancelledTasks;
    if (me.role === 'Cadre') {
      $('deniedText').textContent =
        'حسابك (' + me.email + ') دوره Cadre في Group ' + (me.group || '—') +
        '، وموقع الدرجات للكوردينيتور والإدارة. مكانك موقع الحضور.';
      showView('deniedView');
      $('logoutBtn').hidden = false;
      return;
    }
    $('userEmail').textContent = me.name + ' — ' + me.role + (canEdit() ? '' : ' (متابعة بس)');
    $('userEmail').hidden = false;
    $('refreshBtn').hidden = false;
    $('logoutBtn').hidden = false;
    $('topTabs').hidden = false;
    document.body.classList.add('wide');
    showView('appView');
    if (isAdmin()) {
      try { groups = (await backend('listGroups', {}, null, { silent: true })).groups; }
      catch (e) { if (isAccountGone(e)) { forceOut(); return; } showError($('appError'), e.message); }
      const last = localStorage.getItem(LAST_GROUP_KEY);
      currentGroup = groups.find((g) => g.letter === last)
        || groups.find((g) => g.sheetId) || groups[0] || null;
    } else {
      currentGroup = data.group || null;
      groups = currentGroup ? [currentGroup] : [];
    }
    saveCache();
    renderGroupBar();
    loadStudentFiles();
    const gotToken = await ensureSheetsToken(false);
    if (!gotToken && currentGroup && currentGroup.sheetId) $('authorizeBar').hidden = false;
    if (currentGroup && currentGroup.sheetId) loadData();
    loadNotifications();
  }

  function forceOut(message) {
    sessionToken = null; me = null; groups = []; currentGroup = null; students = [];
    accessToken = null; clearTimeout(refreshTimer);
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(CACHE_KEY);
    localStorage.removeItem(AUTH_KEY);
    for (const k of ['eduneers_attendance_cache', 'eduneers_dashboard_cache', 'eduneers_id_token_fallback'])
      try { localStorage.removeItem(k); } catch (e) {}
    $('logoutBtn').hidden = true;
    $('refreshBtn').hidden = true;
    $('userEmail').hidden = true;
    $('topTabs').hidden = true;
    showView('loginView');
    initGoogleButton();
    showError($('loginError'), message || ACCOUNT_PROBLEM);
    if (window.__eduneersSsoRedirectOnce) window.__eduneersSsoRedirectOnce();
  }
  async function logout() {
    window.__eduneersLoggingOut = true;
    try { if (sessionToken) await backend('logout'); } catch (e) { /* امسح محلياً */ }
    if (accessToken && window.google) google.accounts.oauth2.revoke(accessToken, () => {});
    accessToken = null;
    clearTimeout(refreshTimer);
    localStorage.removeItem(AUTH_KEY);
    forceOut('');
    showError($('loginError'), '');
    if (window.google && google.accounts.id) google.accounts.id.disableAutoSelect();
    if (window.__eduneersCentralLogout) window.__eduneersCentralLogout();
  }
  $('logoutBtn').onclick = logout;
  $('deniedLogoutBtn').onclick = logout;

  let gisReady = false;
  function initGoogleButton() {
    if (!window.google || !google.accounts || !google.accounts.id) {
      setTimeout(initGoogleButton, 300);
      return;
    }
    if (!gisReady) {
      google.accounts.id.initialize({
        client_id: CFG.googleClientId, callback: onCredential, auto_select: false,
      });
      gisReady = true;
    }
    $('googleBtn').innerHTML = '';
    google.accounts.id.renderButton($('googleBtn'), {
      theme: 'filled_blue', size: 'large', text: 'signin_with', locale: 'ar', width: 300,
    });
  }
  async function onCredential(response) {
    showError($('loginError'), '');
    $('loginStatus').textContent = 'جاري التحقق من حسابك ودورك…';
    $('loginStatus').hidden = false;
    try {
      const data = await backend('login', {}, response.credential);
      sessionToken = data.sessionToken;
      localStorage.setItem(SESSION_KEY, sessionToken);
      try { sessionStorage.removeItem('eduneers_sso_tried'); } catch (e) {}
      $('loginStatus').hidden = true;
      await afterLogin(data);
    } catch (e) {
      $('loginStatus').hidden = true;
      showError($('loginError'), e.message);
    }
  }

  async function restoreOrLogin() {
    sessionToken = localStorage.getItem(SESSION_KEY);
    if (!sessionToken) { showView('loginView'); initGoogleButton(); return; }
    const cache = readCache();
    if (cache && cache.me && cache.me.role !== 'Cadre') {
      // دخول فوري بالبيانات المحلية، والتحقق في الخلفية
      me = cache.me; groups = cache.groups || []; currentGroup = cache.currentGroup || null; onlineTasks = cache.onlineTasks || []; cancelledTasks = cache.cancelledTasks || [];
      $('userEmail').textContent = me.name + ' — ' + me.role + (canEdit() ? '' : ' (متابعة بس)');
      $('userEmail').hidden = false;
      $('refreshBtn').hidden = false;
      $('logoutBtn').hidden = false;
      $('topTabs').hidden = false;
      document.body.classList.add('wide');
      showView('appView');
      renderGroupBar();
      ensureSheetsToken(false).then((ok) => {
        if (ok && currentGroup && currentGroup.sheetId) loadData();
        else if (currentGroup && currentGroup.sheetId) $('authorizeBar').hidden = false;
      });
    } else {
      showView('loginView');
      initGoogleButton();
      $('loginStatus').textContent = 'جاري التحقق من حسابك…';
      $('loginStatus').hidden = false;
    }
    try {
      const data = await backend('me', {}, null, { silent: true });
      $('loginStatus').hidden = true;
      await afterLogin(data);
    } catch (e) {
      if (isAccountGone(e)) { forceOut(ACCOUNT_PROBLEM); return; }
      if (!cache) {
        $('loginStatus').hidden = true;
        showError($('loginError'), e.message);
      } else {
        showError($('appError'), 'مش قادر أتحقق من السيرفر دلوقتي. ' + e.message);
      }
    }
  }

  function initAuth() {
    // استرجاع الجلسة المحفوظة ما يستناش مكتبة جوجل: لو المكتبة بطيئة
    // أو محجوبة، المستخدم المسجل يدخل بجلسته عادي، وزر الدخول وتوكن
    // الشيتات يجهزوا أول ما المكتبة توصل.
    restoreOrLogin();
    const waitGis = () => {
      if (!window.google || !google.accounts) { setTimeout(waitGis, 300); return; }
      if (!tokenClient) initTokenClient();
      if (!me) initGoogleButton();
    };
    waitGis();
  }
  /* ---------- إشعارات وتصدير وإنشاء جروب جديد ---------- */
  async function loadNotifications() {
    try {
      const out = await backend('listNotifications', {}, null, { silent: true });
      const list = (out.notifications || []).filter((n) => n && n.message);
      if (!list.length) { $('notifBar').hidden = true; return; }
      $('notifList').innerHTML = list.map((n) =>
        '<p class="notif-item">🔔 ' + escapeHtml(n.message) + '</p>').join('');
      $('notifBar').hidden = false;
    } catch (e) { /* نسخة Backend قديمة، من غير إشعارات */ }
  }
  $('notifRead').onclick = async () => {
    $('notifBar').hidden = true;
    try { await backend('markNotificationsRead', {}, null, { silent: true }); } catch (e) { /* عادي */ }
  };

  async function createSpreadsheet(title, sheetTitles) {
    return sheetsFetch('', {
      method: 'POST',
      body: JSON.stringify({
        properties: { title },
        sheets: sheetTitles.map((t) => ({ properties: { title: t } })),
      }),
    });
  }
  async function writeValues(spreadsheetId, range, values) {
    return sheetsFetch(spreadsheetId + '/values/' + encodeURIComponent(range) +
      '?valueInputOption=USER_ENTERED', {
      method: 'PUT', body: JSON.stringify({ values }),
    });
  }

  $('createGroupBtn').onclick = async () => {
    const status = $('createGroupStatus');
    const names = $('newStudentNames').value.split('\n').map((x) => x.trim()).filter(Boolean);
    status.hidden = false;
    if (!currentGroup) { status.textContent = '❗ اختار الجروب الأول.'; return; }
    if (!names.length) { status.textContent = '❗ اكتب أسماء الطلاب الأول، اسم في كل سطر.'; return; }
    if (!accessToken) { status.textContent = '❗ دوس «السماح بالوصول للشيتات» الأول.'; return; }
    const letter = currentGroup.letter;
    const round = currentGroup.round || 11;
    try {
      status.textContent = '⏳ بنعمل الشيت الجماعي…';
      const collective = await createSpreadsheet(
        'Diploma sheets Group ' + letter, ['grade sheet', 'إعدادات', 'كود المزامنة']);
      const header1 = ['NAME', 'CODE', 'pre diploma', '', '', 'grade(100)', 'Design', '', '', '', '', '', '', '', '', '', '', '', '', '', '', 'tech office', '', '', '', '', '', '', 'light current', '', '', 'اوائل الدبلومة'];
      const header2 = ['', '', 'Autocade', 'Dialux Evo', 'Excel', '', 'Task 1', 'Task 2', 'اوائل الربع الاول', 'TASK 3', 'TASK 4', 'اوائل الربع التاني', 'TASK 5', 'TASK 6', 'اوائل الربع التالت', 'TASK 7', 'TASK 8', 'TASK 9', 'TASK 10', 'اوائل الربع الاخير', 'اوائل التراك', 'TASK 11', 'TASK 12', 'اوائل النص الاول', 'TASK 13', 'TASK 14', 'اوائل النص التاني', 'اوائل التراك', 'TASK 15', 'TASK 16', 'TASK 17', ''];
      const labels = ['Main task. 70', 'attendance .15', 'feedback.5', 'attitude .5', 'online quize', 'bonus', 'sum'];
      const taskColLetters = ['G', 'H', 'J', 'K', 'M', 'N', 'P', 'Q', 'R', 'S', 'V', 'W', 'Y', 'Z', 'AC', 'AD', 'AE'];
      const rows = [header1, header2];
      names.forEach((name, i) => {
        const code = letter + (i + 1) + 'EDUR' + round;
        const startRow = 3 + i * 7;
        labels.forEach((label, off) => {
          const row = new Array(31).fill('');
          if (off === 0) { row[0] = name; row[1] = code; }
          row[5] = label;
          if (off === 6) {
            taskColLetters.forEach((col) => {
              const idx = col.split('').reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
              row[idx] = '=SUM(' + col + startRow + ':' + col + (startRow + 5) + ')';
            });
          }
          rows.push(row);
        });
      });
      await writeValues(collective.spreadsheetId, 'grade sheet!A1', rows);
      await writeValues(collective.spreadsheetId, 'إعدادات!A1:A2',
        [[JSON.stringify(onlineTasks)], [JSON.stringify(cancelledTasks)]]);
      await writeValues(collective.spreadsheetId, 'كود المزامنة!A1',
        [['الصق هنا سكربت المزامنة من المالك في Extensions ← Apps Script، وبعدين شغّل setup وانشره Web App.']]);
      const sheetUrl = 'https://docs.google.com/spreadsheets/d/' + collective.spreadsheetId + '/edit';
      const linked = await backend('setGroupSheet', { letter, sheetUrl });
      currentGroup = linked.group;
      status.textContent = '⏳ الشيت الجماعي اتعمل واتربط، بنعمل الملفات الفردية…';
      for (let i = 0; i < names.length; i++) {
        const code = letter + (i + 1) + 'EDUR' + round;
        const indiv = await createSpreadsheet(code, ['Sheet1']);
        const head = ['NO', 'NAME', 'CODE', 'grade(100)', 'Autocade pre diploma', 'Dialux Evo pre diploma', 'Excel pre diploma'];
        for (let t = 1; t <= 17; t++) head.push('Task ' + t);
        const iLabels = ['Main task. 70', 'attendance.15', 'attitude.10', 'online quize 25', 'bonus', 'sum'];
        const iRows = [head];
        iLabels.forEach((label, off) => {
          const row = new Array(24).fill('');
          if (off === 0) { row[0] = i + 1; row[1] = names[i]; row[2] = code; }
          row[3] = label;
          if (off === 5) {
            for (let c = 4; c < 24; c++) {
              let col = '', n = c + 1;
              while (n > 0) { col = String.fromCharCode(65 + (n - 1) % 26) + col; n = Math.floor((n - 1) / 26); }
              row[c] = '=SUM(' + col + '2:' + col + '6)';
            }
          }
          iRows.push(row);
        });
        await writeValues(indiv.spreadsheetId, 'Sheet1!A1', iRows);
        await backend('setStudentFile', {
          letter, number: i + 1,
          fileUrl: 'https://docs.google.com/spreadsheets/d/' + indiv.spreadsheetId + '/edit',
        });
        status.textContent = '⏳ اتعمل ' + (i + 1) + ' من ' + names.length + ' ملف فردي…';
      }
      status.textContent = '✅ خلصنا: الشيت الجماعي و' + names.length +
        ' ملف فردي اتعملوا واتربطوا بجروب ' + letter +
        '. فاضل خطوة واحدة: لصق سكربت المزامنة في الشيت الجماعي ونشره، وبعدين حط رابط المزامنة هنا.';
      renderGroupBar();
      loadStudentFiles();
      loadData();
    } catch (e) {
      status.textContent = '❗ وقفنا في النص: ' + e.message;
    }
  };


  /* قائمة المنصة الجانبية */
  const menuBtn = document.getElementById('menuBtn');
  if (menuBtn) {
    menuBtn.onclick = __backOpenSidebar;
    const closeSidebar = __backCloseSidebar;
    document.getElementById('sidebarClose').onclick = closeSidebar;
    document.getElementById('sidebarOverlay').onclick = closeSidebar;
  }

  /* ---------- مصمم الشهادات: صورة + سحب الاسم + خطوط + مستحقون ---------- */
  const CERT_FONTS = ['Playfair Display','Cinzel','Great Vibes','Allura','Pinyon Script','Alex Brush',
    'Dancing Script','Parisienne','Sacramento','Tangerine','Marcellus','Cormorant Garamond','EB Garamond',
    'Lora','Merriweather','Montserrat','Poppins','Raleway','Oswald','Bebas Neue','Anton','Lobster',
    'Pacifico','Satisfy','Kaushan Script','Amatic SC','Caveat','Shadows Into Light','Indie Flower',
    'Permanent Marker','Abril Fatface','Alfa Slab One','Righteous','Fredoka','Quicksand','Nunito',
    'Rubik','Cairo','Tajawal','Amiri','Scheherazade New','Reem Kufi','El Messiri','Marhey','Lemonada',
    'Italiana','Cormorant SC','Cinzel Decorative','Meddon','Herr Von Muellerhoff','Monsieur La Doulaise'];
  const certState = Object.assign(
    { x: 50, y: 50, font: 'Great Vibes', size: 45, color: '#1a2a4a', bold: false, spacing: 0, attMin: 75, taskMin: 75 },
    JSON.parse(localStorage.getItem('eduneers_cert_design') || '{}'));
  let certImage = null, certPreviewName = 'Student Name';
  const certEnNames = JSON.parse(localStorage.getItem('eduneers_cert_en_names') || '{}');
  function saveCertState() { localStorage.setItem('eduneers_cert_design', JSON.stringify(certState)); }
  function transliterate(name) {
    const map = { 'ا':'a','أ':'a','إ':'e','آ':'a','ب':'b','ت':'t','ث':'th','ج':'g','ح':'h','خ':'kh',
      'د':'d','ذ':'z','ر':'r','ز':'z','س':'s','ش':'sh','ص':'s','ض':'d','ط':'t','ظ':'z','ع':'a',
      'غ':'gh','ف':'f','ق':'q','ك':'k','ل':'l','م':'m','ن':'n','ه':'h','ة':'a','و':'w','ي':'y',
      'ى':'a','ؤ':'o','ئ':'e','ء':'','َ':'a','ُ':'o','ِ':'e','ّ':'','ْ':'' };
    const common = { 'محمد':'Mohamed','أحمد':'Ahmed','احمد':'Ahmed','محمود':'Mahmoud','يوسف':'Youssef',
      'عبدالرحمن':'Abdelrahman','عبد':'Abd','الرحمن':'Elrahman','حسن':'Hassan','حسين':'Hussein',
      'علي':'Ali','عمر':'Omar','عمرو':'Amr','خالد':'Khaled','سعيد':'Saeed','إبراهيم':'Ibrahim',
      'ابراهيم':'Ibrahim','إسماعيل':'Ismail','اسماعيل':'Ismail','مصطفى':'Mostafa','كريم':'Karim',
      'طارق':'Tarek','سامح':'Sameh','هاني':'Hany','وليد':'Walid','عماد':'Emad','جمال':'Gamal',
      'عادل':'Adel','رجب':'Ragab','خير':'Kheir','ياسين':'Yassin','نصر':'Nasr','عصام':'Essam',
      'علام':'Allam','عويس':'Oweis','دسوقي':'Desouky','إسراء':'Esraa','اسراء':'Esraa','منار':'Manar',
      'فاطمة':'Fatma','مريم':'Mariam','نور':'Nour','سارة':'Sara','هبة':'Heba','دينا':'Dina',
      'الله':'Allah','الدين':'Eldin','حافظ':'Hafez','عبدالفتاح':'Abdelfattah','عبدالعزيز':'Abdelaziz',
      'هشام':'Hesham','راضي':'Rady','عماد':'Emad','ابو':'Abu','الغيط':'Elgheit','سالم':'Salem' };
    return String(name || '').trim().split(/\s+/).map((w) => {
      if (common[w]) return common[w];
      let out = '';
      for (const ch of w) out += (map[ch] !== undefined ? map[ch] : ch);
      out = out.replace(/^al(?=[bcdfgklmnqrstz])/, 'el');
      return out ? out.charAt(0).toUpperCase() + out.slice(1) : out;
    }).join(' ');
  }
  /* أهلية الشهادة: الحضور بنفس مقام اللوحة/المتميزين (attendanceLectures:
     أوفلاين غير ملغية داخل الحصر اتاخد فيها حضور فعلياً للجروب، وبند الحضور
     المستبعد بره المقام؛ الفاضي بصفر، والأونلاين ما يتحسبش أبداً).
     التاسكات: main المسجل / محاضرات الحصر غير الملغية، والمحاضرة اللي بند
     الـmain مستبعد منها بره البسط والمقام. مقام صفر = الشرط ناجح (100%). */
  function certEligibleList() {
    const compExcluded = (t, key) => !!(excludedComps[t] && excludedComps[t].has(key));
    const attLectures = attendanceLectures();
    const taskLectures = [];
    for (let t = 1; t <= 17; t++) {
      if (!inRange(t) || isCancelledTask(t)) continue;
      if (!compExcluded(t, 'main')) taskLectures.push(t);
    }
    return students.map(studentStats).map((x) => {
      const attSum = attLectures.reduce((sum, t) => sum + (Number(x.student.tasks[t].attendance) || 0), 0);
      const recordedMain = taskLectures.filter((t) => x.student.tasks[t].main !== '').length;
      return {
        ...x,
        attPct: attLectures.length ? Math.round(100 * attSum / (15 * attLectures.length)) : 100,
        taskPct: taskLectures.length ? Math.round(100 * recordedMain / taskLectures.length) : 100,
      };
    }).filter((x) => x.attPct >= certState.attMin && x.taskPct >= certState.taskMin)
      .sort((a, b) => b.total - a.total);
  }
  function enNameOf(x) {
    return certEnNames[x.student.code] || transliterate(x.student.name);
  }
  function applyCertPreview() {
    const el = $('certNamePreview'); if (!el) return;
    el.textContent = certPreviewName;
    el.style.left = certState.x + '%'; el.style.top = certState.y + '%';
    el.style.fontFamily = `'${certState.font}', serif`;
    const stage = $('certStage');
    el.style.fontSize = (stage.clientWidth * certState.size / 1000) + 'px';
    el.style.color = certState.color;
    el.style.fontWeight = certState.bold ? '700' : '400';
    el.style.letterSpacing = (certState.spacing / 10) + 'px';
    $('certPos').textContent = `مكان الاسم: أفقي ${certState.x.toFixed(1)}% · رأسي ${certState.y.toFixed(1)}%` +
      (Math.abs(certState.x - 50) < 0.01 ? ' · في نص العرض بالظبط' : '') +
      (Math.abs(certState.y - 50) < 0.01 ? ' · في نص الطول بالظبط' : '');
    $('certSizeVal').textContent = certState.size;
    $('certSpacingVal').textContent = certState.spacing;
  }
  function renderCertDesigner() {
    const sel = $('certFont'); if (!sel) return;
    if (!sel.options.length) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=' +
        CERT_FONTS.map((f) => f.replace(/ /g, '+') + ':wght@400;700').join('&family=') + '&display=swap';
      document.head.appendChild(link);
      sel.innerHTML = CERT_FONTS.map((f) =>
        `<option value="${f}" style="font-family:'${f}',serif;font-size:18px">${f}</option>`).join('');
      sel.value = certState.font;
      $('certSize').value = certState.size; $('certColor').value = certState.color;
      $('certBold').checked = certState.bold; $('certSpacing').value = certState.spacing;
      $('certAttMin').value = certState.attMin; $('certTaskMin').value = certState.taskMin;
      sel.onchange = () => { certState.font = sel.value; saveCertState(); applyCertPreview(); };
      $('certSize').oninput = (e) => { certState.size = Number(e.target.value); saveCertState(); applyCertPreview(); };
      $('certColor').oninput = (e) => { certState.color = e.target.value; saveCertState(); applyCertPreview(); };
      $('certBold').onchange = (e) => { certState.bold = e.target.checked; saveCertState(); applyCertPreview(); };
      $('certSpacing').oninput = (e) => { certState.spacing = Number(e.target.value); saveCertState(); applyCertPreview(); };
      $('certAttMin').onchange = (e) => { certState.attMin = Number(e.target.value) || 0; saveCertState(); renderCertDesigner(); };
      $('certTaskMin').onchange = (e) => { certState.taskMin = Number(e.target.value) || 0; saveCertState(); renderCertDesigner(); };
      $('certImgInput').onchange = (e) => {
        const file = e.target.files[0]; if (!file) return;
        const img = new Image();
        img.onload = () => {
          certImage = img;
          $('certImg').src = img.src;
          $('certStage').hidden = false;
          $('certImgInfo').textContent = `الصورة: ${img.naturalWidth}×${img.naturalHeight} بكسل — التصدير بنفس الجودة.`;
          applyCertPreview();
        };
        img.src = URL.createObjectURL(file);
      };
      // السحب بالماوس واللمس مع خطوط إرشادية وتثبيت في النص
      const stage = $('certStage'), nameEl = $('certNamePreview');
      let dragging = false;
      nameEl.addEventListener('pointerdown', (e) => {
        dragging = true; nameEl.setPointerCapture(e.pointerId);
        $('guideV').hidden = false; $('guideH').hidden = false;
        e.preventDefault();
      });
      nameEl.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const r = stage.getBoundingClientRect();
        let x = 100 * (e.clientX - r.left) / r.width;
        let y = 100 * (e.clientY - r.top) / r.height;
        x = Math.min(100, Math.max(0, x)); y = Math.min(100, Math.max(0, y));
        const snapX = Math.abs(x - 50) * r.width / 100 <= 8;
        const snapY = Math.abs(y - 50) * r.height / 100 <= 8;
        if (snapX) x = 50;
        if (snapY) y = 50;
        $('guideV').classList.toggle('snapped', snapX);
        $('guideH').classList.toggle('snapped', snapY);
        certState.x = x; certState.y = y;
        applyCertPreview();
      });
      const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        $('guideV').hidden = true; $('guideH').hidden = true;
        saveCertState();
      };
      nameEl.addEventListener('pointerup', endDrag);
      nameEl.addEventListener('pointercancel', endDrag);
      window.addEventListener('resize', applyCertPreview);
      $('certGenAll').onclick = async () => {
        const list = certEligibleList();
        if (!certImage) { $('certStatus').textContent = '❗ ارفع صورة الشهادة الأول.'; return; }
        if (!list.length) { $('certStatus').textContent = '❗ مفيش مستحقين بالنسب دي.'; return; }
        for (let i = 0; i < list.length; i++) {
          $('certStatus').textContent = `⏳ بنولّد شهادة ${i + 1} من ${list.length}: ${enNameOf(list[i])}…`;
          await downloadCert(list[i]);
          await new Promise((r) => setTimeout(r, 600));
        }
        $('certStatus').textContent = `✅ تم توليد ${list.length} شهادة. لو المتصفح سأل عن تنزيل ملفات متعددة، وافق.`;
      };
    }
    const list = certEligibleList();
    if (list.length && certPreviewName === 'Student Name') certPreviewName = enNameOf(list[0]);
    $('certEligible').innerHTML = list.length ? list.map((x) => `
      <div class="cert-eligible-row">
        <span>${escapeHtml(x.student.name)}<small class="hint"> ${escapeHtml(x.student.code)} · حضور ${x.attPct}% · تاسكات ${x.taskPct}%</small></span>
        <input dir="ltr" data-en-name="${escapeHtml(x.student.code)}" value="${escapeHtml(enNameOf(x))}" aria-label="الاسم بالإنجليزي">
        <button class="btn small" type="button" data-gen-cert="${escapeHtml(x.student.code)}">⬇️ شهادته</button>
      </div>`).join('')
      : '<p class="hint">مفيش متدرب عدّى نسب الحضور والتاسكات دي لسه.</p>';
    $('certEligible').querySelectorAll('[data-en-name]').forEach((input) => {
      input.oninput = () => {
        certEnNames[input.dataset.enName] = input.value;
        localStorage.setItem('eduneers_cert_en_names', JSON.stringify(certEnNames));
        certPreviewName = input.value || 'Student Name';
        applyCertPreview();
      };
      input.onfocus = () => { certPreviewName = input.value || 'Student Name'; applyCertPreview(); };
    });
    $('certEligible').querySelectorAll('[data-gen-cert]').forEach((btn) => {
      btn.onclick = async () => {
        const x = certEligibleList().find((y) => y.student.code === btn.dataset.genCert);
        if (!certImage) { $('certStatus').textContent = '❗ ارفع صورة الشهادة الأول.'; return; }
        if (x) { await downloadCert(x); $('certStatus').textContent = `✅ اتولدت شهادة ${enNameOf(x)}.`; }
      };
    });
    applyCertPreview();
  }
  async function downloadCert(x) {
    const name = enNameOf(x);
    await document.fonts.load(`${certState.bold ? '700' : '400'} 100px '${certState.font}'`, name);
    const canvas = document.createElement('canvas');
    canvas.width = certImage.naturalWidth; canvas.height = certImage.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(certImage, 0, 0);
    const px = canvas.width * certState.size / 1000;
    ctx.font = `${certState.bold ? '700' : '400'} ${px}px '${certState.font}', serif`;
    ctx.fillStyle = certState.color;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    try { ctx.letterSpacing = (canvas.width * certState.spacing / 10000) + 'px'; } catch (e) { /* متصفح قديم */ }
    ctx.fillText(name, canvas.width * certState.x / 100, canvas.height * certState.y / 100);
    const a = document.createElement('a');
    a.download = `certificate-${x.student.code}-${name.replace(/\s+/g, '-')}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  }

  initAuth();
}

/* Bootstrap 5 theme sync */
(function () {
  const sync = () => {
    const dark = document.body.classList.contains('dark') ||
      document.body.classList.contains('dark-mode') ||
      document.documentElement.dataset.theme === 'dark';
    document.documentElement.setAttribute('data-bs-theme', dark ? 'dark' : 'light');
  };
  sync();
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
})();

/* تزامن فوري للدخول والخروج بين المواقع التلاتة */
window.addEventListener('storage', (e) => {
  if (e.key !== 'eduneers_shared_session') return;
  if ((e.oldValue || null) === (e.newValue || null)) return; // مفيش تغيير حقيقي
  if (!e.newValue) {
    // خروج من موقع تاني: امسح الكاش المحلي عشان ما يدخلش ببيانات قديمة
    for (const k of ['eduneers_attendance_cache','eduneers_dashboard_cache','eduneers_grades_cache','eduneers_id_token_fallback','gk-auth'])
      try { localStorage.removeItem(k); } catch (err) {}
  }
  location.reload();
});
/* eduneers_shared_session_sync */
