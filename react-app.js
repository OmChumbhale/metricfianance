const { useEffect, useMemo, useRef, useState } = React;

const STORAGE_KEY = 'metricfinance_txns';
const NAV_ITEMS = [
  { id: 'dashboard', label: 'Overview', icon: 'O' },
  { id: 'transactions', label: 'Transactions', icon: 'T' },
  { id: 'insights', label: 'Insights', icon: 'I' },
];
const TIME_FILTERS = [1, 3, 6, 12];
const TXN_CATEGORIES = ['Food & Dining', 'Transport', 'Entertainment', 'Shopping', 'Health', 'Utilities', 'Salary', 'Freelance', 'Investment', 'Other'];
const CATEGORY_COLORS = {
  'Food & Dining': '#f59e0b',
  Transport: '#60a5fa',
  Entertainment: '#a78bfa',
  Shopping: '#f472b6',
  Health: '#34d399',
  Utilities: '#fb923c',
  Salary: '#4ade80',
  Freelance: '#2dd4bf',
  Investment: '#818cf8',
  Other: '#9ca3af',
};

function generateDefaultTransactions() {
  const categories = {
    expense: ['Food & Dining', 'Transport', 'Entertainment', 'Shopping', 'Health', 'Utilities'],
    income: ['Salary', 'Freelance', 'Investment'],
  };
  const descriptions = {
    'Food & Dining': ['Swiggy Order', 'Zomato Delivery', 'Cafe Lunch', 'Restaurant Dinner', 'Grocery Store', 'BigBasket'],
    Transport: ['Uber Ride', 'Ola Cab', 'Metro Card Recharge', 'Petrol Fill', 'Flight Ticket'],
    Entertainment: ['Netflix', 'Amazon Prime', 'Movie Tickets', 'Concert Tickets', 'Spotify'],
    Shopping: ['Amazon Purchase', 'Myntra Order', 'Flipkart Order', 'Decathlon', 'Local Market'],
    Health: ['Gym Membership', 'Pharmacy', 'Doctor Visit', 'Health Insurance'],
    Utilities: ['Electricity Bill', 'WiFi Bill', 'Mobile Recharge', 'Water Bill'],
    Salary: ['Monthly Salary', 'Performance Bonus'],
    Freelance: ['Freelance Project', 'Design Contract', 'Consulting Fee'],
    Investment: ['Dividend Income', 'Mutual Fund Return', 'FD Interest'],
  };

  const items = [];
  let id = 1;
  const now = new Date();

  for (let m = 11; m >= 0; m -= 1) {
    const incomeCount = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < incomeCount; i += 1) {
      const category = categories.income[Math.floor(Math.random() * categories.income.length)];
      const date = new Date(now.getFullYear(), now.getMonth() - m, 1 + Math.floor(Math.random() * 25));
      items.push({
        id: id++,
        date: date.toISOString().slice(0, 10),
        description: descriptions[category][Math.floor(Math.random() * descriptions[category].length)],
        category,
        type: 'income',
        amount: category === 'Salary'
          ? 75000 + Math.floor(Math.random() * 15000)
          : category === 'Freelance'
            ? 15000 + Math.floor(Math.random() * 20000)
            : 2000 + Math.floor(Math.random() * 8000),
      });
    }

    const expenseCount = 8 + Math.floor(Math.random() * 5);
    for (let i = 0; i < expenseCount; i += 1) {
      const category = categories.expense[Math.floor(Math.random() * categories.expense.length)];
      const date = new Date(now.getFullYear(), now.getMonth() - m, 1 + Math.floor(Math.random() * 27));
      items.push({
        id: id++,
        date: date.toISOString().slice(0, 10),
        description: descriptions[category][Math.floor(Math.random() * descriptions[category].length)],
        category,
        type: 'expense',
        amount: category === 'Utilities'
          ? 800 + Math.floor(Math.random() * 2500)
          : category === 'Health'
            ? 500 + Math.floor(Math.random() * 5000)
            : category === 'Shopping'
              ? 1000 + Math.floor(Math.random() * 8000)
              : category === 'Transport'
                ? 300 + Math.floor(Math.random() * 3000)
                : 200 + Math.floor(Math.random() * 4000),
      });
    }
  }

  return items.sort((a, b) => b.date.localeCompare(a.date));
}

function loadTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : generateDefaultTransactions();
  } catch {
    return generateDefaultTransactions();
  }
}

function fmt(value) {
  return `Rs ${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

function fmtShort(value) {
  if (value >= 1e6) return `Rs ${(value / 1e6).toFixed(2)}L`;
  if (value >= 1e3) return `Rs ${(value / 1e3).toFixed(1)}K`;
  return fmt(value);
}

function formatDate(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function getMonthKey(date) {
  return date.slice(0, 7);
}

function monthLabel(key) {
  const [year, month] = key.split('-');
  return `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(month) - 1]} ${year.slice(2)}`;
}

function catColor(category) {
  return CATEGORY_COLORS[category] || '#9ca3af';
}

function getMonthlyData(transactions) {
  const map = {};
  transactions.forEach((txn) => {
    const key = getMonthKey(txn.date);
    if (!map[key]) map[key] = { income: 0, expense: 0 };
    map[key][txn.type] += txn.amount;
  });
  return { keys: Object.keys(map).sort(), map };
}

function getCategoryTotals(transactions) {
  const map = {};
  transactions.filter((txn) => txn.type === 'expense').forEach((txn) => {
    map[txn.category] = (map[txn.category] || 0) + txn.amount;
  });
  return map;
}

function hexToRgba(hex, alpha) {
  const normalized = hex.replace('#', '');
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getChartDefaults() {
  const style = getComputedStyle(document.documentElement);
  return {
    grid: { color: style.getPropertyValue('--border').trim() || 'rgba(255,255,255,0.07)', drawBorder: false },
    ticks: { color: style.getPropertyValue('--text-muted').trim() || '#6b7280' },
  };
}

function ChartCanvas({ className, config }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current || !window.Chart) return undefined;
    if (chartRef.current) chartRef.current.destroy();
    chartRef.current = new window.Chart(canvasRef.current, config);
    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [config]);

  return <canvas ref={canvasRef} className={className} />;
}

function Sparkline({ data, color }) {
  const config = useMemo(() => ({
    type: 'line',
    data: {
      labels: data.map((_, index) => index + 1),
      datasets: [{
        data,
        borderColor: color,
        backgroundColor: hexToRgba(color, 0.12),
        fill: true,
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.4,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 500 },
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: { x: { display: false }, y: { display: false } },
    },
  }), [color, data]);

  return <ChartCanvas config={config} />;
}

function LineTrendChart({ transactions }) {
  const config = useMemo(() => {
    const { keys, map } = getMonthlyData(transactions);
    const labels = keys.map(monthLabel);
    let running = 0;
    const balances = keys.map((key) => {
      running += map[key].income - map[key].expense;
      return running;
    });
    const { grid, ticks } = getChartDefaults();
    return {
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
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 800, easing: 'easeInOutQuart' },
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => `  ${fmt(ctx.parsed.y)}` } } },
        scales: {
          x: { grid, ticks },
          y: { grid, ticks: { ...ticks, callback: (value) => fmtShort(value) }, beginAtZero: false },
        },
      },
    };
  }, [transactions]);

  return <ChartCanvas className="chart-trend" config={config} />;
}

function DonutChart({ transactions, onLegendChange }) {
  const legendItems = useMemo(() => {
    const categories = getCategoryTotals(transactions);
    const sorted = Object.entries(categories).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const total = sorted.reduce((sum, [, value]) => sum + value, 0);
    return sorted.map(([label, value]) => ({ label, value, pct: total ? (value / total) * 100 : 0 }));
  }, [transactions]);

  useEffect(() => {
    onLegendChange(legendItems);
  }, [legendItems, onLegendChange]);

  const config = useMemo(() => ({
    type: 'doughnut',
    data: {
      labels: legendItems.map(({ label }) => label),
      datasets: [{
        data: legendItems.map(({ value }) => value),
        backgroundColor: legendItems.map(({ label }) => catColor(label)),
        borderColor: 'transparent',
        hoverOffset: 6,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '72%',
      animation: { duration: 800, easing: 'easeInOutQuart' },
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${fmt(ctx.parsed)}` } } },
    },
  }), [legendItems]);

  return <ChartCanvas className="chart-donut" config={config} />;
}

function GroupedBarChart({ transactions }) {
  const config = useMemo(() => {
    const { keys, map } = getMonthlyData(transactions);
    const lastSix = keys.slice(-6);
    const { grid, ticks } = getChartDefaults();
    return {
      type: 'bar',
      data: {
        labels: lastSix.map(monthLabel),
        datasets: [
          { label: 'Income', data: lastSix.map((key) => map[key]?.income || 0), backgroundColor: 'rgba(74,222,128,0.7)', borderRadius: 4, borderSkipped: false },
          { label: 'Expenses', data: lastSix.map((key) => map[key]?.expense || 0), backgroundColor: 'rgba(248,113,113,0.7)', borderRadius: 4, borderSkipped: false },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 800, easing: 'easeInOutQuart' },
        plugins: {
          legend: { position: 'top', labels: { boxWidth: 12, padding: 16, usePointStyle: true, pointStyle: 'circle' } },
          tooltip: { callbacks: { label: (ctx) => `  ${ctx.dataset.label}: ${fmt(ctx.parsed.y)}` } },
        },
        scales: {
          x: { grid: { ...grid, display: false }, ticks },
          y: { grid, ticks: { ...ticks, callback: (value) => fmtShort(value) }, beginAtZero: true },
        },
      },
    };
  }, [transactions]);

  return <ChartCanvas className="chart-bars" config={config} />;
}

function StackedBarChart({ transactions }) {
  const config = useMemo(() => {
    const { keys } = getMonthlyData(transactions);
    const lastSix = keys.slice(-6);
    const categoryMap = {};

    transactions.filter((txn) => txn.type === 'expense' && lastSix.includes(getMonthKey(txn.date))).forEach((txn) => {
      if (!categoryMap[txn.category]) categoryMap[txn.category] = {};
      const key = getMonthKey(txn.date);
      categoryMap[txn.category][key] = (categoryMap[txn.category][key] || 0) + txn.amount;
    });

    const { grid, ticks } = getChartDefaults();
    return {
      type: 'bar',
      data: {
        labels: lastSix.map(monthLabel),
        datasets: Object.entries(categoryMap).map(([category, values]) => ({
          label: category,
          data: lastSix.map((key) => values[key] || 0),
          backgroundColor: `${catColor(category)}cc`,
          borderRadius: 3,
          borderSkipped: false,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 800, easing: 'easeInOutQuart' },
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 10, padding: 12, usePointStyle: true, pointStyle: 'circle' } },
          tooltip: { mode: 'index', callbacks: { label: (ctx) => `  ${ctx.dataset.label}: ${fmt(ctx.parsed.y)}` } },
        },
        scales: {
          x: { stacked: true, grid: { ...grid, display: false }, ticks },
          y: { stacked: true, grid, ticks: { ...ticks, callback: (value) => fmtShort(value) }, beginAtZero: true },
        },
      },
    };
  }, [transactions]);

  return <ChartCanvas className="chart-stacked" config={config} />;
}

function SummaryCards({ summary, monthlyMap }) {
  const cards = [
    { id: 'balance', label: 'Total Balance', value: fmtShort(summary.balance), change: summary.balanceChange, color: '#c4a05a', className: 'card-balance', icon: 'MF', data: monthlyMap.keys.map((key) => monthlyMap.map[key].income - monthlyMap.map[key].expense) },
    { id: 'income', label: 'Total Income', value: fmtShort(summary.income), change: summary.incomeChange, color: '#4ade80', className: 'card-income', icon: '+', data: monthlyMap.keys.map((key) => monthlyMap.map[key].income) },
    { id: 'expense', label: 'Total Expenses', value: fmtShort(summary.expense), change: summary.expenseChange, color: '#f87171', className: 'card-expense', icon: '-', data: monthlyMap.keys.map((key) => monthlyMap.map[key].expense) },
    { id: 'savings', label: 'Savings Rate', value: `${summary.savings}%`, change: { text: `${summary.savings}% of income saved`, trend: 'neutral' }, color: '#60a5fa', className: 'card-savings', icon: '%', data: monthlyMap.keys.map((key) => (monthlyMap.map[key].income > 0 ? ((monthlyMap.map[key].income - monthlyMap.map[key].expense) / monthlyMap.map[key].income) * 100 : 0)) },
  ];

  return (
    <div id="summary-cards">
      {cards.map((card) => (
        <div key={card.id} className={`card ${card.className}`}>
          <div className="card-label">{card.label}</div>
          <div className="card-value">{card.value}</div>
          <div className={`card-change ${card.change.trend === 'up' ? 'up' : card.change.trend === 'down' ? 'down' : ''}`}>{card.change.text}</div>
          <div className="card-sparkline"><Sparkline data={card.data} color={card.color} /></div>
          <div className="card-bg-decor">{card.icon}</div>
        </div>
      ))}
    </div>
  );
}

function TransactionModal({ draft, editingId, onChange, onClose, onSave }) {
  return (
    <div id="modal-overlay" onClick={(event) => { if (event.target.id === 'modal-overlay') onClose(); }}>
      <div id="modal">
        <div id="modal-header">
          <span id="modal-title">{editingId ? 'Edit Transaction' : 'Add Transaction'}</span>
          <button id="modal-close" onClick={onClose}>X</button>
        </div>
        <div id="modal-body">
          <div className="form-row">
            <label>Description</label>
            <input type="text" value={draft.description} placeholder="e.g. Netflix subscription" onChange={(event) => onChange('description', event.target.value)} />
          </div>
          <div className="form-row two-col">
            <div>
              <label>Amount (Rs)</label>
              <input type="number" value={draft.amount} placeholder="0.00" min="0" step="0.01" onChange={(event) => onChange('amount', event.target.value)} />
            </div>
            <div>
              <label>Type</label>
              <select value={draft.type} onChange={(event) => onChange('type', event.target.value)}>
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
          </div>
          <div className="form-row two-col">
            <div>
              <label>Category</label>
              <select value={draft.category} onChange={(event) => onChange('category', event.target.value)}>
                {TXN_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
              </select>
            </div>
            <div>
              <label>Date</label>
              <input type="date" value={draft.date} onChange={(event) => onChange('date', event.target.value)} />
            </div>
          </div>
          <div className="form-actions">
            <button className="btn-ghost" onClick={onClose}>Cancel</button>
            <button className="btn-gold" onClick={onSave}>Save Transaction</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [transactions, setTransactions] = useState(() => loadTransactions());
  const [role, setRole] = useState('admin');
  const [activeSection, setActiveSection] = useState('dashboard');
  const [filters, setFilters] = useState({ search: '', type: '', category: '' });
  const [sort, setSort] = useState('date-desc');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(8);
  const [timeMonths, setTimeMonths] = useState(1);
  const [lightMode, setLightMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [donutLegend, setDonutLegend] = useState([]);
  const [toast, setToast] = useState('');
  const [modalState, setModalState] = useState({
    open: false,
    editingId: null,
    draft: { description: '', amount: '', type: 'expense', category: 'Food & Dining', date: new Date().toISOString().slice(0, 10) },
  });
  const topbarRef = useRef(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    document.body.classList.toggle('light-mode', lightMode);
    document.body.classList.toggle('role-viewer', role === 'viewer');
    document.body.classList.toggle('sidebar-open', sidebarOpen);
    return () => {
      document.body.classList.remove('light-mode', 'role-viewer', 'sidebar-open');
    };
  }, [lightMode, role, sidebarOpen]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const syncTopbarOffset = () => {
      if (topbarRef.current) {
        document.documentElement.style.setProperty('--topbar-offset', `${topbarRef.current.offsetHeight}px`);
      }
      if (window.innerWidth > 900) setSidebarOpen(false);
    };
    syncTopbarOffset();
    window.addEventListener('resize', syncTopbarOffset);
    return () => window.removeEventListener('resize', syncTopbarOffset);
  }, []);

  const filteredTransactions = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    const list = [...transactions].filter((txn) => {
      const matchesSearch = !query || txn.description.toLowerCase().includes(query) || txn.category.toLowerCase().includes(query);
      const matchesType = !filters.type || txn.type === filters.type;
      const matchesCategory = !filters.category || txn.category === filters.category;
      return matchesSearch && matchesType && matchesCategory;
    });

    list.sort((a, b) => {
      if (sort === 'date-desc') return b.date.localeCompare(a.date);
      if (sort === 'date-asc') return a.date.localeCompare(b.date);
      if (sort === 'amount-desc') return b.amount - a.amount;
      return a.amount - b.amount;
    });

    return list;
  }, [filters, sort, transactions]);

  const timeRangeTransactions = useMemo(() => {
    const cutoff = new Date();
    cutoff.setMonth(cutoff.getMonth() - timeMonths);
    return transactions.filter((txn) => new Date(txn.date) >= cutoff);
  }, [timeMonths, transactions]);

  const summary = useMemo(() => {
    const income = timeRangeTransactions.filter((txn) => txn.type === 'income').reduce((sum, txn) => sum + txn.amount, 0);
    const expense = timeRangeTransactions.filter((txn) => txn.type === 'expense').reduce((sum, txn) => sum + txn.amount, 0);
    const balance = income - expense;
    const savings = income > 0 ? ((balance / income) * 100).toFixed(1) : '0.0';

    const prevCutoff = new Date();
    prevCutoff.setMonth(prevCutoff.getMonth() - timeMonths * 2);
    const midCutoff = new Date();
    midCutoff.setMonth(midCutoff.getMonth() - timeMonths);
    const prevTransactions = transactions.filter((txn) => new Date(txn.date) >= prevCutoff && new Date(txn.date) < midCutoff);
    const prevIncome = prevTransactions.filter((txn) => txn.type === 'income').reduce((sum, txn) => sum + txn.amount, 0);
    const prevExpense = prevTransactions.filter((txn) => txn.type === 'expense').reduce((sum, txn) => sum + txn.amount, 0);
    const prevBalance = prevIncome - prevExpense;

    const buildChange = (current, previous) => {
      if (!previous) return { text: 'No previous period data', trend: 'neutral' };
      const pct = ((current - previous) / Math.abs(previous) * 100).toFixed(1);
      const isUp = Number(pct) >= 0;
      return { text: `${isUp ? '+ ' : '- '}${pct}% vs prev period`, trend: isUp ? 'up' : 'down' };
    };

    return {
      income,
      expense,
      balance,
      savings,
      incomeChange: buildChange(income, prevIncome),
      expenseChange: buildChange(expense, prevExpense),
      balanceChange: buildChange(balance, prevBalance),
    };
  }, [timeMonths, timeRangeTransactions, transactions]);

  const monthlySummary = useMemo(() => getMonthlyData(timeRangeTransactions), [timeRangeTransactions]);
  const overallMonthly = useMemo(() => getMonthlyData(transactions), [transactions]);

  const insights = useMemo(() => {
    const categoryTotals = getCategoryTotals(transactions);
    const topCategory = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0];
    const savingsMonths = overallMonthly.keys.map((key) => ({ key, amount: overallMonthly.map[key].income - overallMonthly.map[key].expense })).sort((a, b) => b.amount - a.amount);
    const bestSavings = savingsMonths[0];
    const sortedKeys = overallMonthly.keys.slice().sort();

    let incomeDelta = '--';
    let incomeDeltaSub = '';
    let incomeDeltaColor = 'var(--text)';
    if (sortedKeys.length >= 2) {
      const currentIncome = overallMonthly.map[sortedKeys[sortedKeys.length - 1]].income;
      const previousIncome = overallMonthly.map[sortedKeys[sortedKeys.length - 2]].income;
      const delta = ((currentIncome - previousIncome) / Math.max(previousIncome, 1) * 100).toFixed(1);
      incomeDelta = `${Number(delta) >= 0 ? '+' : ''}${delta}%`;
      incomeDeltaSub = `${monthLabel(sortedKeys[sortedKeys.length - 1])} vs ${monthLabel(sortedKeys[sortedKeys.length - 2])}`;
      incomeDeltaColor = Number(delta) >= 0 ? 'var(--green)' : 'var(--red)';
    }

    const avgSpend = overallMonthly.keys.length ? overallMonthly.keys.reduce((sum, key) => sum + overallMonthly.map[key].expense, 0) / overallMonthly.keys.length : 0;

    return { topCategory, bestSavings, incomeDelta, incomeDeltaSub, incomeDeltaColor, avgSpend };
  }, [overallMonthly, transactions]);

  const categories = useMemo(() => [...new Set(transactions.map((txn) => txn.category))].sort(), [transactions]);
  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const currentPageTransactions = filteredTransactions.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    if (page !== safePage) setPage(safePage);
  }, [page, safePage]);

  function showToast(message) {
    setToast(message);
  }

  function openAddModal() {
    setModalState({
      open: true,
      editingId: null,
      draft: { description: '', amount: '', type: 'expense', category: 'Food & Dining', date: new Date().toISOString().slice(0, 10) },
    });
  }

  function openEditModal(id) {
    const transaction = transactions.find((item) => item.id === id);
    if (!transaction) return;
    setModalState({ open: true, editingId: id, draft: { ...transaction, amount: String(transaction.amount) } });
  }

  function closeModal() {
    setModalState((current) => ({ ...current, open: false }));
  }

  function saveTransaction() {
    const { editingId, draft } = modalState;
    if (!draft.description.trim() || !draft.amount || !draft.date) {
      showToast('Please fill all fields.');
      return;
    }

    const nextTransaction = { ...draft, amount: Number(draft.amount), description: draft.description.trim() };

    if (editingId) {
      setTransactions((current) => current.map((txn) => (txn.id === editingId ? { ...txn, ...nextTransaction } : txn)).sort((a, b) => b.date.localeCompare(a.date)));
      showToast('Transaction updated.');
    } else {
      const newId = Math.max(0, ...transactions.map((txn) => txn.id)) + 1;
      setTransactions((current) => [{ id: newId, ...nextTransaction }, ...current].sort((a, b) => b.date.localeCompare(a.date)));
      showToast('Transaction added.');
    }

    closeModal();
  }

  function deleteTransaction(id) {
    if (role !== 'admin') return;
    setTransactions((current) => current.filter((txn) => txn.id !== id));
    showToast('Transaction deleted.');
  }

  function exportCsv() {
    const csv = ['Date,Description,Category,Type,Amount', ...transactions.map((txn) => `${txn.date},"${txn.description}",${txn.category},${txn.type},${txn.amount}`)].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'metricfinance_transactions.csv';
    link.click();
    URL.revokeObjectURL(link.href);
    showToast('Exported metricfinance_transactions.csv');
  }

  return (
    <>
      <div id="topbar" ref={topbarRef}>
        <button id="mobile-menu-btn" aria-label="Open navigation" aria-expanded={sidebarOpen} aria-controls="sidebar" onClick={() => setSidebarOpen((current) => !current)}>Menu</button>
        <div id="brand">
          <span className="brand-icon">M</span>
          <span className="brand-name">METRICFINANCE</span>
        </div>
        <div id="role-switcher">
          <span className="role-label">Role:</span>
          <div className="role-toggle">
            {['admin', 'viewer'].map((item) => (
              <button key={item} className={`role-btn ${role === item ? 'active' : ''}`} onClick={() => { setRole(item); showToast(`Switched to ${item} mode`); }}>
                {item === 'admin' ? 'Admin' : 'Viewer'}
              </button>
            ))}
          </div>
          <div id="user-badge">
            <span id="user-avatar">{role === 'admin' ? 'A' : 'G'}</span>
            <span id="user-name">{role === 'admin' ? 'Alex Morgan' : 'Guest Viewer'}</span>
          </div>
        </div>
      </div>

      <div id="mobile-sidebar-overlay" className={sidebarOpen ? '' : 'hidden'} onClick={() => setSidebarOpen(false)}></div>

      <div id="sidebar">
        <nav id="nav-links">
          {NAV_ITEMS.map((item) => (
            <a key={item.id} className={`nav-item ${activeSection === item.id ? 'active' : ''}`} href="#" onClick={(event) => { event.preventDefault(); setActiveSection(item.id); setSidebarOpen(false); }}>
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-text">{item.label}</span>
            </a>
          ))}
        </nav>
        <div id="sidebar-footer">
          <button id="dark-toggle" title="Toggle theme" onClick={() => { setLightMode((current) => !current); showToast(!lightMode ? 'Light mode on' : 'Dark mode on'); }}>Theme</button>
          <button id="export-btn" title="Export data" onClick={exportCsv}>Export</button>
        </div>
      </div>

      <main id="main">
        <section id="section-dashboard" className={`section ${activeSection === 'dashboard' ? 'active' : ''}`}>
          <div className="section-header">
            <h1 className="section-title">Financial Overview</h1>
            <div className="time-filter">
              {TIME_FILTERS.map((months) => (
                <button key={months} className={`tf-btn ${timeMonths === months ? 'active' : ''}`} onClick={() => setTimeMonths(months)}>{months === 12 ? '1Y' : `${months}M`}</button>
              ))}
            </div>
          </div>

          <SummaryCards summary={summary} monthlyMap={monthlySummary} />

          <div className="charts-row">
            <div className="chart-card chart-lg">
              <div className="chart-header">
                <span className="chart-title">Balance Trend</span>
                <span className="chart-subtitle">Net worth over time</span>
              </div>
              <LineTrendChart transactions={transactions} />
            </div>
            <div className="chart-card chart-sm">
              <div className="chart-header">
                <span className="chart-title">Spending Breakdown</span>
                <span className="chart-subtitle">By category</span>
              </div>
              <DonutChart transactions={timeRangeTransactions} onLegendChange={setDonutLegend} />
              <div id="donut-legend">
                {donutLegend.map((item) => (
                  <div key={item.label} className="legend-item">
                    <span className="legend-dot" style={{ background: catColor(item.label) }}></span>
                    <span className="legend-label">{item.label}</span>
                    <span className="legend-pct">{item.pct.toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="chart-card chart-full">
            <div className="chart-header">
              <span className="chart-title">Income vs Expenses</span>
              <span className="chart-subtitle">Monthly comparison</span>
            </div>
            <GroupedBarChart transactions={transactions} />
          </div>
        </section>

        <section id="section-transactions" className={`section ${activeSection === 'transactions' ? 'active' : ''}`}>
          <div className="section-header">
            <h1 className="section-title">Transactions</h1>
            {role === 'admin' && <button id="add-txn-btn" className="btn-gold admin-only" onClick={openAddModal}>+ Add Transaction</button>}
          </div>

          <div id="filters-bar">
            <div className="search-wrap">
              <span className="search-icon">S</span>
              <input id="search-input" type="text" placeholder="Search transactions..." value={filters.search} onChange={(event) => { setFilters((current) => ({ ...current, search: event.target.value })); setPage(1); }} />
            </div>
            <select id="filter-type" value={filters.type} onChange={(event) => { setFilters((current) => ({ ...current, type: event.target.value })); setPage(1); }}>
              <option value="">All Types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
            <select id="filter-category" value={filters.category} onChange={(event) => { setFilters((current) => ({ ...current, category: event.target.value })); setPage(1); }}>
              <option value="">All Categories</option>
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
            <select id="sort-select" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}>
              <option value="date-desc">Newest First</option>
              <option value="date-asc">Oldest First</option>
              <option value="amount-desc">Amount High</option>
              <option value="amount-asc">Amount Low</option>
            </select>
          </div>

          <div id="txn-table-wrap">
            <table id="txn-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th>Amount</th>
                  {role === 'admin' && <th className="admin-only">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {currentPageTransactions.map((txn) => (
                  <tr key={txn.id}>
                    <td className="txn-date" data-label="Date">{formatDate(txn.date)}</td>
                    <td className="txn-desc" data-label="Description">{txn.description}</td>
                    <td data-label="Category"><span className="cat-badge" style={{ borderLeft: `2px solid ${catColor(txn.category)}` }}>{txn.category}</span></td>
                    <td data-label="Type"><span className={`badge badge-${txn.type}`}>{txn.type}</span></td>
                    <td className={`txn-amount ${txn.type}`} data-label="Amount">{txn.type === 'income' ? '+' : '-'}{fmt(txn.amount)}</td>
                    {role === 'admin' && (
                      <td className="admin-only" data-label="Actions">
                        <div className="action-btns">
                          <button className="btn-edit" onClick={() => openEditModal(txn.id)}>Edit</button>
                          <button className="btn-delete" onClick={() => deleteTransaction(txn.id)}>Delete</button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>

            {!currentPageTransactions.length && (
              <div id="txn-empty" className="empty-state">
                <span className="empty-icon">MF</span>
                <p>No transactions match your filters.</p>
              </div>
            )}

            <div id="txn-pagination">
              {totalPages <= 1 ? (
                <span>{filteredTransactions.length} transaction{filteredTransactions.length !== 1 ? 's' : ''}</span>
              ) : (
                <>
                  <span>{filteredTransactions.length} transactions</span>
                  <span style={{ flex: 1 }}></span>
                  {safePage > 1 && <button className="page-btn" onClick={() => setPage(safePage - 1)}>{"<"}</button>}
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, index) => {
                    const start = Math.max(1, Math.min(safePage - 2, totalPages - 4));
                    const value = start + index;
                    if (value > totalPages) return null;
                    return <button key={value} className={`page-btn ${value === safePage ? 'active' : ''}`} onClick={() => setPage(value)}>{value}</button>;
                  })}
                  {safePage < totalPages && <button className="page-btn" onClick={() => setPage(safePage + 1)}>{">"}</button>}
                </>
              )}
            </div>
          </div>
        </section>

        <section id="section-insights" className={`section ${activeSection === 'insights' ? 'active' : ''}`}>
          <div className="section-header">
            <h1 className="section-title">Insights</h1>
          </div>
          <div id="insights-grid">
            <div className="insight-card">
              <div className="ins-icon">C</div>
              <div className="ins-label">Top Spending Category</div>
              <div className="ins-value">{insights.topCategory ? insights.topCategory[0] : '--'}</div>
              <div className="ins-sub">{insights.topCategory ? `${fmt(insights.topCategory[1])} total spent` : ''}</div>
            </div>
            <div className="insight-card">
              <div className="ins-icon">S</div>
              <div className="ins-label">Best Savings Month</div>
              <div className="ins-value">{insights.bestSavings ? monthLabel(insights.bestSavings.key) : '--'}</div>
              <div className="ins-sub">{insights.bestSavings ? `Saved ${fmt(insights.bestSavings.amount)}` : ''}</div>
            </div>
            <div className="insight-card">
              <div className="ins-icon">I</div>
              <div className="ins-label">Income vs Last Month</div>
              <div className="ins-value" style={{ color: insights.incomeDeltaColor }}>{insights.incomeDelta}</div>
              <div className="ins-sub">{insights.incomeDeltaSub}</div>
            </div>
            <div className="insight-card">
              <div className="ins-icon">A</div>
              <div className="ins-label">Avg Monthly Spend</div>
              <div className="ins-value">{fmtShort(insights.avgSpend)}</div>
              <div className="ins-sub">Over {overallMonthly.keys.length} months</div>
            </div>
          </div>

          <div className="chart-card chart-full" style={{ marginTop: '2rem' }}>
            <div className="chart-header">
              <span className="chart-title">Monthly Spending by Category</span>
              <span className="chart-subtitle">Last 6 months stacked</span>
            </div>
            <StackedBarChart transactions={transactions} />
          </div>
        </section>
      </main>

      {modalState.open && (
        <TransactionModal
          draft={modalState.draft}
          editingId={modalState.editingId}
          onClose={closeModal}
          onSave={saveTransaction}
          onChange={(field, value) => setModalState((current) => ({ ...current, draft: { ...current.draft, [field]: value } }))}
        />
      )}

      <div id="toast" className={toast ? 'show' : ''}>{toast}</div>
    </>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
