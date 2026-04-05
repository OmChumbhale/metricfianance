/* ─── METRICFINANCE FINANCE DASHBOARD — app.js ─── */

/* ───────── STATE ───────── */
const State = (() => {
  const STORAGE_KEY = 'metricfinance_txns';
  const defaults = generateDefaultTransactions();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : defaults;
    } catch { return defaults; }
  }

  function save(txns) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(txns)); } catch {}
  }

  let state = {
    transactions: load(),
    role: 'admin',
    filter: { search: '', type: '', category: '' },
    sort: 'date-desc',
    page: 1,
    pageSize: 8,
    timeMonths: 1,
    darkMode: true,
  };

  return {
    get: () => state,
    set: (patch) => { Object.assign(state, patch); },
    saveTxns: () => save(state.transactions),
  };
})();

/* ───────── MOCK DATA GENERATOR ───────── */
function generateDefaultTransactions() {
  const categories = {
    expense: ['Food & Dining','Transport','Entertainment','Shopping','Health','Utilities'],
    income:  ['Salary','Freelance','Investment'],
  };
  const descs = {
    'Food & Dining': ['Swiggy Order','Zomato Delivery','Café Coffee Day','Restaurant Dinner','Grocery Store','BigBasket'],
    'Transport':     ['Uber Ride','Ola Cab','Metro Card Recharge','Petrol Fill','Flight Ticket'],
    'Entertainment': ['Netflix','Amazon Prime','Movie Tickets','Concert Tickets','Spotify'],
    'Shopping':      ['Amazon Purchase','Myntra Order','Flipkart Order','Decathlon','Local Market'],
    'Health':        ['Gym Membership','Pharmacy','Doctor Visit','Health Insurance'],
    'Utilities':     ['Electricity Bill','WiFi Bill','Mobile Recharge','Water Bill'],
    'Salary':        ['Monthly Salary','Performance Bonus'],
    'Freelance':     ['Freelance Project','Design Contract','Consulting Fee'],
    'Investment':    ['Dividend Income','Mutual Fund Return','FD Interest'],
  };

  const txns = [];
  let id = 1;
  const now = new Date();
  for (let m = 11; m >= 0; m--) {
    // 2-3 income per month
    const incomeCats = categories.income;
    const incomeCount = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < incomeCount; i++) {
      const cat = incomeCats[Math.floor(Math.random() * incomeCats.length)];
      const d = new Date(now.getFullYear(), now.getMonth() - m, 1 + Math.floor(Math.random() * 25));
      const descList = descs[cat];
      txns.push({
        id: id++,
        date: d.toISOString().slice(0,10),
        description: descList[Math.floor(Math.random() * descList.length)],
        category: cat,
        type: 'income',
        amount: cat === 'Salary' ? 75000 + Math.floor(Math.random()*15000)
               : cat === 'Freelance' ? 15000 + Math.floor(Math.random()*20000)
               : 2000 + Math.floor(Math.random()*8000),
      });
    }
    // 8-12 expenses per month
    const expCount = 8 + Math.floor(Math.random() * 5);
    for (let i = 0; i < expCount; i++) {
      const cat = categories.expense[Math.floor(Math.random() * categories.expense.length)];
      const d = new Date(now.getFullYear(), now.getMonth() - m, 1 + Math.floor(Math.random() * 27));
      const descList = descs[cat];
      txns.push({
        id: id++,
        date: d.toISOString().slice(0,10),
        description: descList[Math.floor(Math.random() * descList.length)],
        category: cat,
        type: 'expense',
        amount: cat === 'Utilities' ? 800 + Math.floor(Math.random()*2500)
               : cat === 'Health' ? 500 + Math.floor(Math.random()*5000)
               : cat === 'Shopping' ? 1000 + Math.floor(Math.random()*8000)
               : cat === 'Transport' ? 300 + Math.floor(Math.random()*3000)
               : 200 + Math.floor(Math.random()*4000),
      });
    }
  }
  return txns.sort((a,b) => b.date.localeCompare(a.date));
}

/* ───────── HELPERS ───────── */
const fmt = (n) => '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
const fmtShort = (n) => {
  if (n >= 1e6) return '₹' + (n/1e6).toFixed(2) + 'L';
  if (n >= 1e3) return '₹' + (n/1e3).toFixed(1) + 'K';
  return fmt(n);
};

function getMonthKey(dateStr) {
  return dateStr.slice(0,7);
}
function monthLabel(key) {
  const [y,m] = key.split('-');
  return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m-1] + ' ' + y.slice(2);
}

function getFilteredTxns() {
  const { transactions, filter, sort } = State.get();
  let list = [...transactions];
  if (filter.search) {
    const q = filter.search.toLowerCase();
    list = list.filter(t => t.description.toLowerCase().includes(q) || t.category.toLowerCase().includes(q));
  }
  if (filter.type) list = list.filter(t => t.type === filter.type);
  if (filter.category) list = list.filter(t => t.category === filter.category);
  list.sort((a,b) => {
    if (sort === 'date-desc') return b.date.localeCompare(a.date);
    if (sort === 'date-asc')  return a.date.localeCompare(b.date);
    if (sort === 'amount-desc') return b.amount - a.amount;
    if (sort === 'amount-asc')  return a.amount - b.amount;
    return 0;
  });
  return list;
}

function getTimeRangeTxns() {
  const { transactions, timeMonths } = State.get();
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - timeMonths);
  return transactions.filter(t => new Date(t.date) >= cutoff);
}

function getMonthlyData(txns) {
  const map = {};
  txns.forEach(t => {
    const key = getMonthKey(t.date);
    if (!map[key]) map[key] = { income: 0, expense: 0 };
    if (t.type === 'income') map[key].income += t.amount;
    else map[key].expense += t.amount;
  });
  const keys = Object.keys(map).sort();
  return { keys, map };
}

function getCategoryTotals(txns) {
  const map = {};
  txns.filter(t => t.type === 'expense').forEach(t => {
    map[t.category] = (map[t.category] || 0) + t.amount;
  });
  return map;
}

const CATEGORY_COLORS = {
  'Food & Dining': '#f59e0b',
  'Transport':     '#60a5fa',
  'Entertainment': '#a78bfa',
  'Shopping':      '#f472b6',
  'Health':        '#34d399',
  'Utilities':     '#fb923c',
  'Salary':        '#4ade80',
  'Freelance':     '#2dd4bf',
  'Investment':    '#818cf8',
  'Other':         '#9ca3af',
};
function catColor(c) { return CATEGORY_COLORS[c] || '#9ca3af'; }

/* ───────── CHART INSTANCES ───────── */
const Charts = {};
function destroyChart(id) {
  if (Charts[id]) { Charts[id].destroy(); delete Charts[id]; }
}

Chart.defaults.color = getComputedStyle(document.documentElement).getPropertyValue('--text-muted').trim() || '#6b7280';
Chart.defaults.font.family = "'DM Mono', monospace";
Chart.defaults.font.size = 11;

function buildChartDefaults() {
  const style = getComputedStyle(document.documentElement);
  const gridColor = style.getPropertyValue('--border').trim() || 'rgba(255,255,255,0.07)';
  return {
    grid: { color: gridColor, drawBorder: false },
    ticks: { color: style.getPropertyValue('--text-muted').trim() || '#6b7280' },
  };
}

/* ───────── SPARKLINES ───────── */
function renderSparkline(id, data, color) {
  destroyChart(id);
  const canvas = document.getElementById(id);
  if (!canvas) return;
  Charts[id] = new Chart(canvas, {
    type: 'line',
    data: {
      labels: data.map((_,i) => i),
      datasets: [{ data, borderColor: color, borderWidth: 2, pointRadius: 0, fill: true,
        backgroundColor: color.replace('1)', '0.1)').replace('#', 'rgba(').replace(/^rgba\(([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})\(/, (_, r,g,b) => `rgba(${parseInt(r,16)},${parseInt(g,16)},${parseInt(b,16)},`) }]
    },
    options: { responsive: true, maintainAspectRatio: false, animation: { duration: 600 },
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: { x: { display: false }, y: { display: false } } }
  });
}

function hexToRgba(hex, a) {
  const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
  return `rgba(${r},${g},${b},${a})`;
}

/* ───────── RENDER SUMMARY ───────── */
function renderSummary() {
  const txns = getTimeRangeTxns();
  const income = txns.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
  const expense = txns.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);
  const balance = income - expense;
  const savings = income > 0 ? ((income-expense)/income*100).toFixed(1) : '0.0';

  document.getElementById('val-balance').textContent = fmtShort(balance);
  document.getElementById('val-income').textContent  = fmtShort(income);
  document.getElementById('val-expense').textContent = fmtShort(expense);
  document.getElementById('val-savings').textContent = savings + '%';

  // Change badges vs last period
  const { transactions, timeMonths } = State.get();
  const prevCutoff = new Date(); prevCutoff.setMonth(prevCutoff.getMonth() - timeMonths * 2);
  const midCutoff  = new Date(); midCutoff.setMonth(midCutoff.getMonth() - timeMonths);
  const prevTxns = transactions.filter(t => new Date(t.date) >= prevCutoff && new Date(t.date) < midCutoff);
  const prevIncome = prevTxns.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
  const prevExpense = prevTxns.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);
  const prevBalance = prevIncome - prevExpense;

  const setBadge = (id, curr, prev) => {
    const el = document.getElementById(id);
    if (!el || !prev) return;
    const pct = ((curr - prev) / Math.abs(prev) * 100).toFixed(1);
    const up = pct >= 0;
    el.textContent = (up ? '▲ +' : '▼ ') + pct + '% vs prev period';
    el.className = 'card-change ' + (up ? 'up' : 'down');
  };
  setBadge('chg-balance', balance, prevBalance);
  setBadge('chg-income', income, prevIncome);
  setBadge('chg-expense', expense, prevExpense);
  document.getElementById('chg-savings').textContent = `${savings}% of income saved`;

  // Sparklines — monthly breakdown
  const { keys, map } = getMonthlyData(txns);
  const balData = keys.map(k => map[k].income - map[k].expense);
  const incData = keys.map(k => map[k].income);
  const expData = keys.map(k => map[k].expense);
  const svrData = keys.map(k => map[k].income > 0 ? (map[k].income - map[k].expense)/map[k].income*100 : 0);

  renderSparkline('spark-balance', balData, '#c4a05a');
  renderSparkline('spark-income',  incData, '#4ade80');
  renderSparkline('spark-expense', expData, '#f87171');
  renderSparkline('spark-savings', svrData, '#60a5fa');
}

/* ───────── TREND CHART ───────── */
function renderTrendChart() {
  destroyChart('trend');
  const txns = State.get().transactions;
  const { keys, map } = getMonthlyData(txns);
  const labels = keys.map(monthLabel);
  let running = 0;
  const balances = keys.map(k => { running += map[k].income - map[k].expense; return running; });
  const { grid, ticks } = buildChartDefaults();
  const ctx = document.getElementById('chart-trend');
  if (!ctx) return;
  Charts['trend'] = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Net Balance',
        data: balances,
        borderColor: '#c4a05a',
        backgroundColor: 'rgba(196,160,90,0.08)',
        borderWidth: 2,
        pointRadius: 3,
        pointBackgroundColor: '#c4a05a',
        fill: true,
        tension: 0.4,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      animation: { duration: 800, easing: 'easeInOutQuart' },
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => '  ' + fmt(c.parsed.y) } } },
      scales: {
        x: { grid, ticks },
        y: { grid, ticks, beginAtZero: false, callbacks: { label: v => fmtShort(v) } }
      }
    }
  });
}

/* ───────── DONUT CHART ───────── */
function renderDonutChart() {
  destroyChart('donut');
  const txns = getTimeRangeTxns();
  const cats = getCategoryTotals(txns);
  const sorted = Object.entries(cats).sort((a,b)=>b[1]-a[1]).slice(0,6);
  const total = sorted.reduce((s,[,v])=>s+v,0);
  const ctx = document.getElementById('chart-donut');
  if (!ctx) return;
  Charts['donut'] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: sorted.map(([k])=>k),
      datasets: [{ data: sorted.map(([,v])=>v), backgroundColor: sorted.map(([k])=>catColor(k)),
        borderColor: 'transparent', hoverOffset: 6 }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '72%',
      animation: { duration: 800, easing: 'easeInOutQuart' },
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => c.label + ': ' + fmt(c.parsed) } } }
    }
  });
  // Custom legend
  const leg = document.getElementById('donut-legend');
  if (leg) {
    leg.innerHTML = sorted.map(([k,v]) => `
      <div class="legend-item">
        <span class="legend-dot" style="background:${catColor(k)}"></span>
        <span class="legend-label">${k}</span>
        <span class="legend-pct">${(v/total*100).toFixed(0)}%</span>
      </div>`).join('');
  }
}

/* ───────── BAR CHART ───────── */
function renderBarChart() {
  destroyChart('bars');
  const txns = State.get().transactions;
  const { keys, map } = getMonthlyData(txns);
  const last6 = keys.slice(-6);
  const { grid, ticks } = buildChartDefaults();
  const ctx = document.getElementById('chart-bars');
  if (!ctx) return;
  Charts['bars'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: last6.map(monthLabel),
      datasets: [
        { label: 'Income', data: last6.map(k=>map[k]?.income||0), backgroundColor: 'rgba(74,222,128,0.7)', borderRadius: 4, borderSkipped: false },
        { label: 'Expenses', data: last6.map(k=>map[k]?.expense||0), backgroundColor: 'rgba(248,113,113,0.7)', borderRadius: 4, borderSkipped: false },
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      animation: { duration: 800, easing: 'easeInOutQuart' },
      plugins: { legend: { position: 'top', labels: { boxWidth: 12, padding: 16, usePointStyle: true, pointStyle: 'circle' } },
        tooltip: { callbacks: { label: c => '  ' + c.dataset.label + ': ' + fmt(c.parsed.y) } }
      },
      scales: {
        x: { grid: { ...grid, display: false }, ticks },
        y: { grid, ticks: { ...ticks, callback: v => fmtShort(v) }, beginAtZero: true }
      }
    }
  });
}

/* ───────── STACKED CHART ───────── */
function renderStackedChart() {
  destroyChart('stacked');
  const txns = State.get().transactions;
  const { keys, map: mmap } = getMonthlyData(txns);
  const last6 = keys.slice(-6);
  const catMap = {};
  txns.filter(t => last6.includes(getMonthKey(t.date)) && t.type === 'expense').forEach(t => {
    if (!catMap[t.category]) catMap[t.category] = {};
    const k = getMonthKey(t.date);
    catMap[t.category][k] = (catMap[t.category][k] || 0) + t.amount;
  });
  const { grid, ticks } = buildChartDefaults();
  const ctx = document.getElementById('chart-stacked');
  if (!ctx) return;
  Charts['stacked'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: last6.map(monthLabel),
      datasets: Object.entries(catMap).map(([cat, vals]) => ({
        label: cat, data: last6.map(k => vals[k] || 0),
        backgroundColor: catColor(cat) + 'cc', borderRadius: 3, borderSkipped: false,
      }))
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      animation: { duration: 800, easing: 'easeInOutQuart' },
      plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, padding: 12, usePointStyle: true, pointStyle: 'circle' } },
        tooltip: { mode: 'index', callbacks: { label: c => '  ' + c.dataset.label + ': ' + fmt(c.parsed.y) } }
      },
      scales: {
        x: { stacked: true, grid: { ...grid, display: false }, ticks },
        y: { stacked: true, grid, ticks: { ...ticks, callback: v => fmtShort(v) }, beginAtZero: true }
      }
    }
  });
}

/* ───────── INSIGHTS ───────── */
function renderInsights() {
  const { transactions } = State.get();
  // Top spending category
  const cats = getCategoryTotals(transactions);
  const topCat = Object.entries(cats).sort((a,b)=>b[1]-a[1])[0];
  document.getElementById('ins-top-cat-val').textContent = topCat ? topCat[0] : '—';
  document.getElementById('ins-top-cat-sub').textContent = topCat ? fmt(topCat[1]) + ' total spent' : '';

  // Best savings month
  const { keys, map } = getMonthlyData(transactions);
  const savings = keys.map(k => ({ k, s: map[k].income - map[k].expense })).sort((a,b)=>b.s-a.s);
  const best = savings[0];
  document.getElementById('ins-savings-val').textContent = best ? monthLabel(best.k) : '—';
  document.getElementById('ins-savings-sub').textContent = best ? 'Saved ' + fmt(best.s) : '';

  // Income vs last month
  const sorted = keys.slice().sort();
  if (sorted.length >= 2) {
    const cur = map[sorted[sorted.length-1]].income;
    const prev = map[sorted[sorted.length-2]].income;
    const diff = ((cur - prev) / Math.max(prev,1) * 100).toFixed(1);
    const up = diff >= 0;
    const el = document.getElementById('ins-streak-val');
    el.textContent = (up ? '+' : '') + diff + '%';
    el.style.color = up ? 'var(--green)' : 'var(--red)';
    document.getElementById('ins-streak-sub').textContent = `${monthLabel(sorted[sorted.length-1])} vs ${monthLabel(sorted[sorted.length-2])}`;
  }

  // Avg monthly spend
  const totals = keys.map(k => map[k].expense);
  const avg = totals.length ? totals.reduce((s,v)=>s+v,0)/totals.length : 0;
  document.getElementById('ins-avg-val').textContent = fmtShort(avg);
  document.getElementById('ins-avg-sub').textContent = 'Over ' + keys.length + ' months';
}

/* ───────── TRANSACTIONS TABLE ───────── */
function populateCategoryFilter() {
  const sel = document.getElementById('filter-category');
  const cats = [...new Set(State.get().transactions.map(t=>t.category))].sort();
  sel.innerHTML = '<option value="">All Categories</option>' + cats.map(c => `<option value="${c}">${c}</option>`).join('');
}

function renderTransactions() {
  const state = State.get();
  const list = getFilteredTxns();
  const total = list.length;
  const pages = Math.max(1, Math.ceil(total / state.pageSize));
  const page = Math.min(state.page, pages);
  State.set({ page });
  const slice = list.slice((page-1)*state.pageSize, page*state.pageSize);

  const tbody = document.getElementById('txn-tbody');
  const empty = document.getElementById('txn-empty');
  const isAdmin = state.role === 'admin';

  if (!slice.length) {
    tbody.innerHTML = '';
    empty.classList.remove('hidden');
  } else {
    empty.classList.add('hidden');
    tbody.innerHTML = slice.map(t => `
      <tr data-id="${t.id}">
        <td class="txn-date" data-label="Date">${formatDate(t.date)}</td>
        <td class="txn-desc" data-label="Description">${t.description}</td>
        <td data-label="Category"><span class="cat-badge" style="border-left:2px solid ${catColor(t.category)}">${t.category}</span></td>
        <td data-label="Type"><span class="badge badge-${t.type}">${t.type}</span></td>
        <td class="txn-amount ${t.type}" data-label="Amount">${t.type==='income' ? '+' : '-'}${fmt(t.amount)}</td>
        <td class="admin-only" data-label="Actions">
          <div class="action-btns">
            <button class="btn-edit" onclick="openEditModal(${t.id})">Edit</button>
            <button class="btn-delete" onclick="deleteTransaction(${t.id})">Delete</button>
          </div>
        </td>
      </tr>`).join('');
  }

  // Pagination
  const pag = document.getElementById('txn-pagination');
  if (pages <= 1) { pag.innerHTML = `<span>${total} transaction${total!==1?'s':''}</span>`; return; }
  let html = `<span>${total} transactions</span><span style="flex:1"></span>`;
  if (page > 1) html += `<button class="page-btn" onclick="goPage(${page-1})">‹</button>`;
  for (let i = Math.max(1, page-2); i <= Math.min(pages, page+2); i++) {
    html += `<button class="page-btn ${i===page?'active':''}" onclick="goPage(${i})">${i}</button>`;
  }
  if (page < pages) html += `<button class="page-btn" onclick="goPage(${page+1})">›</button>`;
  pag.innerHTML = html;
}

function formatDate(str) {
  const d = new Date(str + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });
}

window.goPage = (p) => { State.set({ page: p }); renderTransactions(); };

window.deleteTransaction = (id) => {
  if (State.get().role !== 'admin') return;
  State.get().transactions.splice(State.get().transactions.findIndex(t=>t.id===id), 1);
  State.saveTxns();
  renderAll();
  showToast('Transaction deleted.');
};

/* ───────── MODAL ───────── */
function openAddModal() {
  document.getElementById('modal-title').textContent = 'Add Transaction';
  document.getElementById('txn-edit-id').value = '';
  document.getElementById('txn-desc').value = '';
  document.getElementById('txn-amount').value = '';
  document.getElementById('txn-type').value = 'expense';
  document.getElementById('txn-category').value = 'Food & Dining';
  document.getElementById('txn-date').value = new Date().toISOString().slice(0,10);
  document.getElementById('modal-overlay').classList.remove('hidden');
}

window.openEditModal = (id) => {
  const t = State.get().transactions.find(x=>x.id===id);
  if (!t) return;
  document.getElementById('modal-title').textContent = 'Edit Transaction';
  document.getElementById('txn-edit-id').value = id;
  document.getElementById('txn-desc').value = t.description;
  document.getElementById('txn-amount').value = t.amount;
  document.getElementById('txn-type').value = t.type;
  document.getElementById('txn-category').value = t.category;
  document.getElementById('txn-date').value = t.date;
  document.getElementById('modal-overlay').classList.remove('hidden');
};

function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
}

function saveTransaction() {
  const id = document.getElementById('txn-edit-id').value;
  const desc = document.getElementById('txn-desc').value.trim();
  const amount = parseFloat(document.getElementById('txn-amount').value);
  const type = document.getElementById('txn-type').value;
  const cat = document.getElementById('txn-category').value;
  const date = document.getElementById('txn-date').value;
  if (!desc || !amount || !date) { showToast('Please fill all fields.'); return; }

  const txns = State.get().transactions;
  if (id) {
    const idx = txns.findIndex(t=>t.id===+id);
    if (idx>=0) Object.assign(txns[idx], { description: desc, amount, type, category: cat, date });
    showToast('Transaction updated.');
  } else {
    const newId = Math.max(0, ...txns.map(t=>t.id)) + 1;
    txns.unshift({ id: newId, description: desc, amount, type, category: cat, date });
    showToast('Transaction added.');
  }
  txns.sort((a,b)=>b.date.localeCompare(a.date));
  State.saveTxns();
  closeModal();
  populateCategoryFilter();
  renderAll();
}

/* ───────── TOAST ───────── */
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

/* ───────── NAVIGATION ───────── */
function showSection(id) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.getElementById('section-' + id).classList.add('active');
  document.querySelectorAll('.nav-item').forEach(n => {
    n.classList.toggle('active', n.dataset.section === id);
  });
  document.body.classList.remove('sidebar-open');
  const menuBtn = document.getElementById('mobile-menu-btn');
  if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
}

/* ───────── RENDER ALL ───────── */
function renderAll() {
  renderSummary();
  renderTrendChart();
  renderDonutChart();
  renderBarChart();
  renderInsights();
  renderStackedChart();
  renderTransactions();
}

/* ───────── INIT ───────── */
document.addEventListener('DOMContentLoaded', () => {
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileOverlay = document.getElementById('mobile-sidebar-overlay');
  const topbar = document.getElementById('topbar');

  const syncTopbarOffset = () => {
    if (!topbar) return;
    document.documentElement.style.setProperty('--topbar-offset', `${topbar.offsetHeight}px`);
  };

  const closeSidebar = () => {
    document.body.classList.remove('sidebar-open');
    mobileMenuBtn?.setAttribute('aria-expanded', 'false');
  };

  const toggleSidebar = () => {
    const isOpen = document.body.classList.toggle('sidebar-open');
    mobileMenuBtn?.setAttribute('aria-expanded', String(isOpen));
  };

  // Section nav
  document.querySelectorAll('.nav-item').forEach(a => {
    a.addEventListener('click', e => {
      e.preventDefault();
      showSection(a.dataset.section);
    });
  });

  // Role toggle
  document.querySelectorAll('.role-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.role-btn').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      State.set({ role: btn.dataset.role });
      document.getElementById('user-name').textContent = btn.dataset.role === 'admin' ? 'Alex Morgan' : 'Guest Viewer';
      document.getElementById('user-avatar').textContent = btn.dataset.role === 'admin' ? 'A' : 'G';
      document.body.classList.toggle('role-viewer', btn.dataset.role === 'viewer');
      showToast('Switched to ' + btn.dataset.role + ' mode');
    });
  });

  // Time filter
  document.querySelectorAll('.tf-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tf-btn').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      State.set({ timeMonths: +btn.dataset.months });
      renderSummary();
      renderDonutChart();
    });
  });

  // Search / filter / sort
  document.getElementById('search-input').addEventListener('input', e => {
    State.set({ filter: { ...State.get().filter, search: e.target.value }, page: 1 });
    renderTransactions();
  });
  document.getElementById('filter-type').addEventListener('change', e => {
    State.set({ filter: { ...State.get().filter, type: e.target.value }, page: 1 });
    renderTransactions();
  });
  document.getElementById('filter-category').addEventListener('change', e => {
    State.set({ filter: { ...State.get().filter, category: e.target.value }, page: 1 });
    renderTransactions();
  });
  document.getElementById('sort-select').addEventListener('change', e => {
    State.set({ sort: e.target.value, page: 1 });
    renderTransactions();
  });

  // Add transaction
  document.getElementById('add-txn-btn').addEventListener('click', openAddModal);
  document.getElementById('modal-save').addEventListener('click', saveTransaction);
  document.getElementById('modal-cancel').addEventListener('click', closeModal);
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-overlay').addEventListener('click', e => {
    if (e.target === document.getElementById('modal-overlay')) closeModal();
  });

  // Dark mode toggle
  document.getElementById('dark-toggle').addEventListener('click', () => {
    document.body.classList.toggle('light-mode');
    showToast(document.body.classList.contains('light-mode') ? 'Light mode on' : 'Dark mode on');
    // Rebuild charts for new theme
    setTimeout(renderAll, 100);
  });

  // Export
  document.getElementById('export-btn').addEventListener('click', () => {
    const txns = State.get().transactions;
    const csv = ['Date,Description,Category,Type,Amount',
      ...txns.map(t => `${t.date},"${t.description}",${t.category},${t.type},${t.amount}`)
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'metricfinance_transactions.csv';
    a.click();
    showToast('Exported transactions.csv');
  });

  mobileMenuBtn?.addEventListener('click', toggleSidebar);
  mobileOverlay?.addEventListener('click', closeSidebar);
  window.addEventListener('resize', () => {
    syncTopbarOffset();
    if (window.innerWidth > 900) closeSidebar();
  });

  // Initial render
  syncTopbarOffset();
  populateCategoryFilter();
  renderAll();
});
