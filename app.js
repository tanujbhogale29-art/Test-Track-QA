/* ===================================================
   TestTrack QA - Application Logic (app.js)
   Author: Tanuj | 2nd Year BCA Student
   Project: Test Case Management System
   Domain: Software Testing
   =================================================== */

// ======================== STATE ========================
let state = {
  testCases: [],
  bugs: [],
  runs: [],
  nextTCId: 1,
  nextBugId: 1,
  nextRunId: 1,
  currentFilter: 'all',
  currentPriorityFilter: 'all',
  searchQuery: '',
  editingTC: null,
  editingBug: null,
};

// ======================== INIT ========================
document.addEventListener('DOMContentLoaded', () => {
  loadFromStorage();
  renderAll();
  showPage('dashboard');
  seedDemoData();
});

function seedDemoData() {
  // Only seed if no data exists
  if (state.testCases.length > 0 || state.bugs.length > 0) return;

  const demoTCs = [
    { title: 'Verify login with valid credentials', module: 'Authentication', priority: 'high', steps: '1. Open browser\n2. Navigate to login page\n3. Enter valid username & password\n4. Click Login', expected: 'User is redirected to dashboard', status: 'passed', tester: 'Tanuj' },
    { title: 'Verify login with invalid password', module: 'Authentication', priority: 'high', steps: '1. Navigate to login page\n2. Enter valid username\n3. Enter wrong password\n4. Click Login', expected: 'Error message "Invalid credentials" is displayed', status: 'passed', tester: 'Tanuj' },
    { title: 'Verify registration form validation', module: 'Registration', priority: 'medium', steps: '1. Open registration form\n2. Leave required fields blank\n3. Click Submit', expected: 'Validation errors are shown for each empty field', status: 'pending', tester: 'Tanuj' },
    { title: 'Verify forgot password email delivery', module: 'Authentication', priority: 'medium', steps: '1. Click Forgot Password\n2. Enter registered email\n3. Click Send', expected: 'Password reset email is received within 2 minutes', status: 'failed', tester: 'Tanuj' },
    { title: 'Verify dashboard loads within 3 seconds', module: 'Performance', priority: 'low', steps: '1. Login with valid credentials\n2. Start timer on redirect', expected: 'Dashboard fully loads within 3 seconds', status: 'passed', tester: 'Tanuj' },
  ];

  const demoBugs = [
    { title: 'Login button not clickable on mobile Safari', module: 'Authentication', severity: 'critical', steps: '1. Open Safari on iPhone\n2. Navigate to login\n3. Tap Login button', expected: 'Expected: Form submits. Actual: Nothing happens.', status: 'open', reporter: 'Tanuj' },
    { title: 'Password field shows text on iOS', module: 'Authentication', severity: 'major', steps: '1. Open app on iPhone\n2. Tap password field\n3. Type password', expected: 'Expected: Password masked. Actual: Text visible.', status: 'in-progress', reporter: 'Tanuj' },
  ];

  demoTCs.forEach(tc => addTestCaseData(tc));
  demoBugs.forEach(bug => addBugData(bug));
  renderAll();
}

// ======================== STORAGE ========================
function saveToStorage() {
  localStorage.setItem('testtrack_state', JSON.stringify(state));
}

function loadFromStorage() {
  const saved = localStorage.getItem('testtrack_state');
  if (saved) {
    state = { ...state, ...JSON.parse(saved) };
  }
}

// ======================== NAVIGATION ========================
function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

  document.getElementById(`page-${page}`).classList.add('active');
  document.getElementById(`nav-${page}`).classList.add('active');

  const headings = {
    dashboard: ['Dashboard', 'Overview → Summary'],
    testcases: ['Test Cases', 'QA → Test Cases'],
    bugs: ['Bug Reports', 'QA → Bugs'],
    runs: ['Test Runs', 'QA → Execution'],
  };

  document.getElementById('page-heading').textContent = headings[page][0];
  document.getElementById('breadcrumb').textContent = headings[page][1];

  const btn = document.getElementById('primary-action-btn');
  const btnLabels = {
    dashboard: ['+ Add Test Case', () => openTCModal()],
    testcases: ['+ Add Test Case', () => openTCModal()],
    bugs: ['🐛 Report Bug', () => openBugModal()],
    runs: ['▶ New Test Run', () => createTestRun()],
  };
  btn.textContent = btnLabels[page][0];
  btn.onclick = btnLabels[page][1];

  if (page === 'testcases') renderTestCasesTable();
  if (page === 'bugs') renderBugsTable();
  if (page === 'runs') renderRuns();
  if (page === 'dashboard') renderDashboard();
}

// ======================== TEST CASES ========================
function openTCModal(editId = null) {
  state.editingTC = editId;
  const form = document.getElementById('tc-form');
  form.reset();

  if (editId !== null) {
    const tc = state.testCases.find(t => t.id === editId);
    if (tc) {
      document.getElementById('tc-title').value = tc.title;
      document.getElementById('tc-module').value = tc.module;
      document.getElementById('tc-priority').value = tc.priority;
      document.getElementById('tc-steps').value = tc.steps;
      document.getElementById('tc-expected').value = tc.expected;
      document.getElementById('tc-status').value = tc.status;
      document.getElementById('tc-tester').value = tc.tester;
      document.getElementById('modal-title').textContent = 'Edit Test Case';
    }
  } else {
    document.getElementById('modal-title').textContent = 'Add Test Case';
  }

  document.getElementById('tc-modal-overlay').classList.add('open');
}

function saveTestCase(e) {
  e.preventDefault();

  const tcData = {
    title: document.getElementById('tc-title').value.trim(),
    module: document.getElementById('tc-module').value.trim() || 'General',
    priority: document.getElementById('tc-priority').value,
    steps: document.getElementById('tc-steps').value.trim(),
    expected: document.getElementById('tc-expected').value.trim(),
    status: document.getElementById('tc-status').value,
    tester: document.getElementById('tc-tester').value.trim() || 'Anonymous',
    timestamp: new Date().toLocaleString(),
  };

  if (state.editingTC !== null) {
    const idx = state.testCases.findIndex(t => t.id === state.editingTC);
    state.testCases[idx] = { ...state.testCases[idx], ...tcData };
    addActivity('edited', `Test Case <strong>${tcData.title}</strong>`, tcData.status);
    showToast('Test case updated!', 'success');
  } else {
    addTestCaseData(tcData);
    showToast('Test case added!', 'success');
  }

  closeModal('tc-modal-overlay');
  saveToStorage();
  renderAll();
}

function addTestCaseData(tcData) {
  state.testCases.push({
    id: state.nextTCId++,
    ...tcData,
    timestamp: tcData.timestamp || new Date().toLocaleString(),
  });
  addActivity('added', `Test Case <strong>${tcData.title}</strong>`, tcData.status);
}

function deleteTestCase(id) {
  if (!confirm('Delete this test case?')) return;
  const tc = state.testCases.find(t => t.id === id);
  state.testCases = state.testCases.filter(t => t.id !== id);
  addActivity('deleted', `Test Case <strong>${tc?.title}</strong>`, 'deleted');
  saveToStorage();
  renderAll();
  showToast('Test case deleted.', 'error');
}

function toggleStatus(id) {
  const tc = state.testCases.find(t => t.id === id);
  if (!tc) return;
  const cycle = { pending: 'passed', passed: 'failed', failed: 'pending' };
  tc.status = cycle[tc.status];
  addActivity('updated', `Status of <strong>${tc.title}</strong> to ${tc.status}`, tc.status);
  saveToStorage();
  renderAll();
  showToast(`Status changed to ${tc.status}!`, 'info');
}

// ======================== BUGS ========================
function openBugModal(editId = null) {
  state.editingBug = editId;
  document.getElementById('bug-form').reset();

  if (editId !== null) {
    const bug = state.bugs.find(b => b.id === editId);
    if (bug) {
      document.getElementById('bug-title').value = bug.title;
      document.getElementById('bug-module').value = bug.module;
      document.getElementById('bug-severity').value = bug.severity;
      document.getElementById('bug-steps').value = bug.steps;
      document.getElementById('bug-expected').value = bug.expected;
      document.getElementById('bug-status').value = bug.status;
      document.getElementById('bug-reporter').value = bug.reporter;
      document.getElementById('bug-modal-title').textContent = 'Edit Bug';
    }
  } else {
    document.getElementById('bug-modal-title').textContent = 'Report a Bug';
  }

  document.getElementById('bug-modal-overlay').classList.add('open');
}

function saveBug(e) {
  e.preventDefault();

  const bugData = {
    title: document.getElementById('bug-title').value.trim(),
    module: document.getElementById('bug-module').value.trim() || 'General',
    severity: document.getElementById('bug-severity').value,
    steps: document.getElementById('bug-steps').value.trim(),
    expected: document.getElementById('bug-expected').value.trim(),
    status: document.getElementById('bug-status').value,
    reporter: document.getElementById('bug-reporter').value.trim() || 'Anonymous',
    timestamp: new Date().toLocaleString(),
  };

  if (state.editingBug !== null) {
    const idx = state.bugs.findIndex(b => b.id === state.editingBug);
    state.bugs[idx] = { ...state.bugs[idx], ...bugData };
    showToast('Bug updated!', 'success');
  } else {
    addBugData(bugData);
    showToast('Bug reported!', 'success');
  }

  closeModal('bug-modal-overlay');
  saveToStorage();
  renderAll();
}

function addBugData(bugData) {
  state.bugs.push({
    id: state.nextBugId++,
    ...bugData,
    timestamp: bugData.timestamp || new Date().toLocaleString(),
  });
  addActivity('reported', `Bug: <strong>${bugData.title}</strong>`, 'bug');
}

function deleteBug(id) {
  if (!confirm('Delete this bug report?')) return;
  state.bugs = state.bugs.filter(b => b.id !== id);
  saveToStorage();
  renderAll();
  showToast('Bug deleted.', 'error');
}

// ======================== TEST RUNS ========================
function createTestRun() {
  if (state.testCases.length === 0) {
    showToast('Add test cases first!', 'error');
    return;
  }

  const runName = prompt('Enter Test Run Name:', `Run #${state.nextRunId} - ${new Date().toLocaleDateString()}`);
  if (!runName) return;

  const passed = state.testCases.filter(t => t.status === 'passed').length;
  const failed = state.testCases.filter(t => t.status === 'failed').length;
  const pending = state.testCases.filter(t => t.status === 'pending').length;

  state.runs.push({
    id: state.nextRunId++,
    name: runName,
    date: new Date().toLocaleString(),
    total: state.testCases.length,
    passed, failed, pending,
  });

  saveToStorage();
  renderRuns();
  showToast(`Test Run "${runName}" created!`, 'success');
}

// ======================== RENDER FUNCTIONS ========================
function renderAll() {
  renderDashboard();
  renderTestCasesTable();
  renderBugsTable();
}

function renderDashboard() {
  const passed = state.testCases.filter(t => t.status === 'passed').length;
  const failed = state.testCases.filter(t => t.status === 'failed').length;
  const pending = state.testCases.filter(t => t.status === 'pending').length;
  const total = state.testCases.length;
  const openBugs = state.bugs.filter(b => b.status === 'open').length;

  // Stats
  animateNumber('stat-passed', passed);
  animateNumber('stat-failed', failed);
  animateNumber('stat-pending', pending);
  animateNumber('stat-bugs', openBugs);

  // Badges
  document.getElementById('total-badge').textContent = `${total} Total`;

  // Progress Bars
  const pctP = total ? Math.round((passed / total) * 100) : 0;
  const pctF = total ? Math.round((failed / total) * 100) : 0;
  const pctN = total ? Math.round((pending / total) * 100) : 0;

  setBar('bar-passed', 'pct-passed', pctP);
  setBar('bar-failed', 'pct-failed', pctF);
  setBar('bar-pending', 'pct-pending', pctN);

  // Donut
  drawDonut(passed, failed, pending);
  document.getElementById('donut-center-text').innerHTML = `${pctP}%<br><small>pass rate</small>`;

  // Recent test cases
  const wrap = document.getElementById('recent-table-wrap');
  const recent = [...state.testCases].reverse().slice(0, 5);
  if (recent.length === 0) {
    wrap.innerHTML = '<div class="empty-state">No test cases yet.</div>';
  } else {
    wrap.innerHTML = buildTCTable(recent, true);
  }
}

function setBar(barId, pctId, pct) {
  setTimeout(() => {
    document.getElementById(barId).style.width = pct + '%';
    document.getElementById(pctId).textContent = pct + '%';
  }, 100);
}

function renderTestCasesTable() {
  let filtered = [...state.testCases];

  if (state.currentFilter !== 'all') {
    filtered = filtered.filter(t => t.status === state.currentFilter);
  }
  if (state.currentPriorityFilter !== 'all') {
    filtered = filtered.filter(t => t.priority === state.currentPriorityFilter);
  }
  if (state.searchQuery) {
    const q = state.searchQuery.toLowerCase();
    filtered = filtered.filter(t =>
      t.title.toLowerCase().includes(q) || t.module.toLowerCase().includes(q)
    );
  }

  filtered = filtered.reverse();

  const tbody = document.getElementById('tc-tbody');
  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state">No test cases match the current filter.</div></td></tr>';
    return;
  }
  tbody.innerHTML = filtered.map(tc => `
    <tr>
      <td class="tc-id">TC-${String(tc.id).padStart(3, '0')}</td>
      <td class="tc-title">${escHtml(tc.title)}</td>
      <td>${escHtml(tc.module)}</td>
      <td><span class="priority-${tc.priority}">${priorityLabel(tc.priority)}</span></td>
      <td><span class="status-badge status-${tc.status}">${statusLabel(tc.status)}</span></td>
      <td>
        <div class="action-btns">
          <button class="action-btn" onclick="toggleStatus(${tc.id})" title="Cycle Status">🔄</button>
          <button class="action-btn" onclick="openTCModal(${tc.id})" title="Edit">✏️</button>
          <button class="action-btn danger" onclick="deleteTestCase(${tc.id})" title="Delete">🗑️</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function buildTCTable(tcs, mini = false) {
  return `<table class="tc-table">
    <thead><tr>
      <th>ID</th><th>Title</th><th>Module</th><th>Priority</th><th>Status</th>
      ${!mini ? '<th>Actions</th>' : ''}
    </tr></thead>
    <tbody>
      ${tcs.map(tc => `<tr>
        <td class="tc-id">TC-${String(tc.id).padStart(3, '0')}</td>
        <td class="tc-title">${escHtml(tc.title)}</td>
        <td>${escHtml(tc.module)}</td>
        <td><span class="priority-${tc.priority}">${priorityLabel(tc.priority)}</span></td>
        <td><span class="status-badge status-${tc.status}">${statusLabel(tc.status)}</span></td>
        ${!mini ? `<td><div class="action-btns">
          <button class="action-btn" onclick="toggleStatus(${tc.id})">🔄</button>
          <button class="action-btn" onclick="openTCModal(${tc.id})">✏️</button>
          <button class="action-btn danger" onclick="deleteTestCase(${tc.id})">🗑️</button>
        </div></td>` : ''}
      </tr>`).join('')}
    </tbody>
  </table>`;
}

function renderBugsTable() {
  const tbody = document.getElementById('bug-tbody');
  const bugs = [...state.bugs].reverse();
  if (bugs.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state">No bugs reported. Great quality!</div></td></tr>';
    return;
  }
  tbody.innerHTML = bugs.map(bug => `
    <tr>
      <td class="tc-id">BUG-${String(bug.id).padStart(3, '0')}</td>
      <td class="tc-title">${escHtml(bug.title)}</td>
      <td><span class="status-badge" style="${severityStyle(bug.severity)}">${severityLabel(bug.severity)}</span></td>
      <td>${escHtml(bug.module)}</td>
      <td><span class="status-badge status-${bug.status}">${bugStatusLabel(bug.status)}</span></td>
      <td>
        <div class="action-btns">
          <button class="action-btn" onclick="openBugModal(${bug.id})" title="Edit">✏️</button>
          <button class="action-btn danger" onclick="deleteBug(${bug.id})" title="Delete">🗑️</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function renderRuns() {
  const container = document.getElementById('runs-container');
  if (state.runs.length === 0) {
    container.innerHTML = '<div class="empty-state">No test runs yet. Create one to begin execution!</div>';
    return;
  }
  container.innerHTML = [...state.runs].reverse().map(run => {
    const passRate = run.total ? Math.round((run.passed / run.total) * 100) : 0;
    return `
    <div class="run-card">
      <div class="run-header">
        <div class="run-title">▶ ${escHtml(run.name)}</div>
        <div class="run-meta">🕐 ${run.date}</div>
      </div>
      <div style="margin-bottom:10px;">
        <div class="progress-track" style="height:6px;"><div class="progress-fill green" style="width:${passRate}%"></div></div>
      </div>
      <div class="run-progress">
        <div class="run-stat"><span style="color:var(--accent-green)">✅</span> ${run.passed} Passed</div>
        <div class="run-stat"><span style="color:var(--accent-red)">❌</span> ${run.failed} Failed</div>
        <div class="run-stat"><span style="color:var(--accent-yellow)">⏳</span> ${run.pending} Pending</div>
        <div class="run-stat" style="margin-left:auto;"><strong style="color:var(--accent-blue)">${passRate}% Pass Rate</strong></div>
      </div>
    </div>`;
  }).join('');
}

// ======================== FILTERS & SEARCH ========================
function filterTestCases(filter, btn) {
  state.currentFilter = filter;
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  renderTestCasesTable();
}

function applyFilters() {
  state.currentPriorityFilter = document.getElementById('priority-filter').value;
  renderTestCasesTable();
}

function handleSearch(query) {
  state.searchQuery = query;
  renderTestCasesTable();
}

function handlePrimaryAction() {
  openTCModal();
}

// ======================== ACTIVITY ========================
let activities = [];

function addActivity(action, text, statusType) {
  const colorMap = { passed: 'green', failed: 'red', pending: 'yellow', bug: 'red', deleted: 'red', added: 'blue', edited: 'blue', updated: 'green', reported: 'red' };
  const dot = colorMap[statusType] || colorMap[action] || 'blue';

  activities.unshift({ action, text, dot, time: new Date().toLocaleTimeString() });
  if (activities.length > 20) activities.pop();

  const list = document.getElementById('activity-list');
  if (!list) return;
  list.innerHTML = activities.slice(0, 8).map(a => `
    <div class="activity-item">
      <div class="activity-dot ${a.dot}"></div>
      <div>
        <div class="activity-text">You ${a.action} ${a.text}</div>
        <div class="activity-time">${a.time}</div>
      </div>
    </div>
  `).join('') || '<div class="empty-state">No activity yet.</div>';
}

// ======================== DONUT CHART ========================
function drawDonut(passed, failed, pending) {
  const canvas = document.getElementById('donut-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const cx = 80, cy = 80, r = 60, lineW = 14;
  const total = passed + failed + pending;
  ctx.clearRect(0, 0, 160, 160);

  if (total === 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#2a2d4a';
    ctx.lineWidth = lineW;
    ctx.stroke();
    return;
  }

  const segments = [
    { value: passed, color: '#22c55e' },
    { value: failed, color: '#ef4444' },
    { value: pending, color: '#f59e0b' },
  ];

  let startAngle = -Math.PI / 2;
  segments.forEach(seg => {
    if (seg.value === 0) return;
    const angle = (seg.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAngle, startAngle + angle);
    ctx.strokeStyle = seg.color;
    ctx.lineWidth = lineW;
    ctx.lineCap = 'round';
    ctx.stroke();
    startAngle += angle + 0.04;
  });
}

// ======================== MODAL UTILS ========================
function closeModal(overlayId) {
  document.getElementById(overlayId).classList.remove('open');
}

function closeModalOnOverlay(event, overlayId) {
  if (event.target === event.currentTarget) closeModal(overlayId);
}

// ======================== TOAST ========================
function showToast(msg, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  setTimeout(() => { toast.className = 'toast'; }, 3000);
}

// ======================== NUMBER ANIMATION ========================
function animateNumber(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  const current = parseInt(el.textContent) || 0;
  const diff = target - current;
  if (diff === 0) return;
  const steps = 20;
  let step = 0;
  const interval = setInterval(() => {
    step++;
    el.textContent = Math.round(current + (diff * step / steps));
    if (step >= steps) clearInterval(interval);
  }, 20);
}

// ======================== LABEL HELPERS ========================
function statusLabel(s) {
  return { passed: '✅ Passed', failed: '❌ Failed', pending: '⏳ Pending' }[s] || s;
}

function bugStatusLabel(s) {
  return { open: '🔓 Open', 'in-progress': '🔄 In Progress', resolved: '✅ Resolved' }[s] || s;
}

function priorityLabel(p) {
  return { high: '🔴 High', medium: '🟡 Medium', low: '🟢 Low' }[p] || p;
}

function severityLabel(s) {
  return { critical: '🔴 Critical', major: '🟠 Major', minor: '🟡 Minor', trivial: '🟢 Trivial' }[s] || s;
}

function severityStyle(s) {
  const styles = {
    critical: 'background:rgba(239,68,68,0.15);color:#ef4444;border:1px solid rgba(239,68,68,0.3)',
    major: 'background:rgba(249,115,22,0.15);color:#f97316;border:1px solid rgba(249,115,22,0.3)',
    minor: 'background:rgba(245,158,11,0.15);color:#f59e0b;border:1px solid rgba(245,158,11,0.3)',
    trivial: 'background:rgba(34,197,94,0.15);color:#22c55e;border:1px solid rgba(34,197,94,0.3)',
  };
  return styles[s] || '';
}

function escHtml(str) {
  return (str || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}
