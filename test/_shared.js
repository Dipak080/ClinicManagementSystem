// Shared test runner logic
const STATES = ['untested', 'pass', 'fail', 'skip'];
const STATE_LABELS = { untested: '○', pass: '✓', fail: '✗', skip: '—' };
const STATE_COLORS = { untested: '#6b7280', pass: '#22c55e', fail: '#ef4444', skip: '#f59e0b' };

function getStore(page) {
  try { return JSON.parse(localStorage.getItem('test_' + page) || '{}'); } catch { return {}; }
}
function setStore(page, data) {
  try { localStorage.setItem('test_' + page, JSON.stringify(data)); } catch {}
}

function buildChecklist(containerId, items, page) {
  const store = getStore(page);
  const container = document.getElementById(containerId);
  if (!container) return;

  items.forEach((item, idx) => {
    const id = 'item_' + idx;
    const state = store[id]?.state || 'untested';
    const note = store[id]?.note || '';

    const div = document.createElement('div');
    div.className = 'test-item ' + state;
    div.dataset.id = id;
    div.dataset.page = page;
    div.innerHTML = `
      <div class="item-main" onclick="cycleState(this.closest('.test-item'))">
        <span class="state-badge" title="Click to cycle: untested → pass → fail → skip">${STATE_LABELS[state]}</span>
        <span class="item-num">${String(idx + 1).padStart(2, '0')}</span>
        <span class="item-text">${item}</span>
      </div>
      <div class="item-note-row">
        <input type="text" class="note-input" placeholder="Notes (optional)…" value="${note.replace(/"/g,'&quot;')}"
          oninput="saveNote(this, '${id}', '${page}')" onclick="event.stopPropagation()" />
      </div>`;
    container.appendChild(div);
  });

  updateProgress(page);
}

function cycleState(el) {
  const page = el.dataset.page;
  const id = el.dataset.id;
  const store = getStore(page);
  const cur = store[id]?.state || 'untested';
  const next = STATES[(STATES.indexOf(cur) + 1) % STATES.length];
  store[id] = { ...(store[id] || {}), state: next };
  setStore(page, store);
  el.className = 'test-item ' + next;
  el.querySelector('.state-badge').textContent = STATE_LABELS[next];
  updateProgress(page);
}

function saveNote(input, id, page) {
  const store = getStore(page);
  store[id] = { ...(store[id] || {}), note: input.value };
  setStore(page, store);
}

function updateProgress(page) {
  const store = getStore(page);
  const items = document.querySelectorAll('.test-item');
  let pass = 0, fail = 0, skip = 0, total = items.length;
  items.forEach(el => {
    const s = store[el.dataset.id]?.state || 'untested';
    if (s === 'pass') pass++;
    else if (s === 'fail') fail++;
    else if (s === 'skip') skip++;
  });
  const tested = pass + fail + skip;
  const pct = total ? Math.round(tested / total * 100) : 0;

  const bar = document.getElementById('progress-bar');
  const stats = document.getElementById('progress-stats');
  if (bar) bar.style.width = pct + '%';
  if (stats) stats.innerHTML =
    `<span style="color:#22c55e">✓ ${pass} pass</span> &nbsp;
     <span style="color:#ef4444">✗ ${fail} fail</span> &nbsp;
     <span style="color:#f59e0b">— ${skip} skip</span> &nbsp;
     <span style="color:#94a3b8">○ ${total - tested} untested</span> &nbsp;
     <strong style="color:#e2e8f0">${pct}% done</strong>`;
}

function resetAll(page) {
  if (!confirm('Reset all test results for this page?')) return;
  localStorage.removeItem('test_' + page);
  location.reload();
}

function exportResults(page, title) {
  const store = getStore(page);
  const items = document.querySelectorAll('.test-item');
  let txt = title + ' — Test Results\n' + new Date().toLocaleString() + '\n\n';
  items.forEach((el, idx) => {
    const s = store[el.dataset.id]?.state || 'untested';
    const n = store[el.dataset.id]?.note || '';
    const text = el.querySelector('.item-text').textContent;
    txt += `[${STATE_LABELS[s]}] ${String(idx+1).padStart(2,'0')}. ${text}`;
    if (n) txt += `\n     NOTE: ${n}`;
    txt += '\n';
  });
  const blob = new Blob([txt], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = page + '_results.txt';
  a.click();
}
