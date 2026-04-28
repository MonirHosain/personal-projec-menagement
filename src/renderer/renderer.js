const state = {
  view: 'dashboard',
  projects: [],
  finance: [],
  cattle: [],
  fish: [],
  construction: [],
  products: [],
  sales: [],
  dashboard: null
};

const main = document.getElementById('mainContent');
const insights = document.getElementById('insights');

async function refreshAll() {
  const [projects, finance, cattle, fish, construction, products, sales, dashboard] = await Promise.all([
    window.api.projects.list(),
    window.api.finance.list(),
    window.api.farm.cattle.list(),
    window.api.farm.fish.list(),
    window.api.construction.list(),
    window.api.shop.products.list(),
    window.api.shop.sales.list(),
    window.api.dashboard.get()
  ]);

  Object.assign(state, { projects, finance, cattle, fish, construction, products, sales, dashboard });
}

function currency(n = 0) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(n || 0));
}

function projectOptions() {
  return state.projects.map((p) => `<option value="${p.id}">${p.name}</option>`).join('');
}

function renderInsights() {
  const totals = state.dashboard?.totals || { income: 0, expense: 0, balance: 0 };
  insights.innerHTML = `
    <div class="card"><strong>Total Income:</strong> ${currency(totals.income)}</div>
    <div class="card"><strong>Total Expense:</strong> ${currency(totals.expense)}</div>
    <div class="card"><strong>Net Balance:</strong> ${currency(totals.balance)}</div>
    <div class="card"><strong>Projects:</strong> ${state.projects.length}</div>
  `;
}

function renderDashboard() {
  const d = state.dashboard;
  main.innerHTML = `
    <div class="card grid-3">
      <div><h3>${currency(d.totals.income)}</h3><p>Total Income</p></div>
      <div><h3>${currency(d.totals.expense)}</h3><p>Total Expense</p></div>
      <div><h3>${currency(d.totals.balance)}</h3><p>Net Balance</p></div>
    </div>
    <div class="card">
      <h3>Profit / Loss by Project</h3>
      <canvas id="plChart" height="110"></canvas>
    </div>
    <div class="card">
      <h3>Recent Transactions</h3>
      ${financeTable(d.recentFinance)}
    </div>
  `;

  const ctx = document.getElementById('plChart');
  const labels = d.projectSummary.map((x) => x.name);
  const profits = d.projectSummary.map((x) => x.income - x.expense);
  new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{ label: 'Profit/Loss', data: profits, backgroundColor: '#2f6feb' }]
    },
    options: { responsive: true, plugins: { legend: { display: false } } }
  });
}

function financeTable(rows) {
  return `
    <table>
      <thead><tr><th>Date</th><th>Project</th><th>Type</th><th>Amount</th><th>Source/Note</th></tr></thead>
      <tbody>
      ${rows.map((r) => `<tr><td>${r.date}</td><td>${r.projectName || '-'}</td><td><span class="badge">${r.type}</span></td><td>${currency(r.amount)}</td><td>${r.source || ''} ${r.note || ''}</td></tr>`).join('')}
      </tbody>
    </table>
  `;
}

function renderProjects() {
  main.innerHTML = `
    <div class="card">
      <h3>Create / Update Project</h3>
      <form id="projectForm">
        <input name="id" type="hidden" />
        <label>Name<input name="name" required /></label>
        <label>Category
          <select name="category">
            <option>Farm - Cattle</option>
            <option>Farm - Fish</option>
            <option>Construction</option>
            <option>Shop</option>
            <option>Custom</option>
          </select>
        </label>
        <label>Description<textarea name="description"></textarea></label>
        <label>Start Date<input name="startDate" type="date" /></label>
        <label>Status
          <select name="status"><option>Active</option><option>Completed</option><option>Paused</option></select>
        </label>
        <label>Notes<textarea name="notes"></textarea></label>
        <button class="primary-btn">Save Project</button>
      </form>
    </div>
    <div class="card">
      <h3>Project List</h3>
      <table>
        <thead><tr><th>Name</th><th>Category</th><th>Status</th><th>Start</th><th>Actions</th></tr></thead>
        <tbody>
          ${state.projects.map((p) => `<tr><td>${p.name}</td><td>${p.category}</td><td>${p.status}</td><td>${p.startDate || '-'}</td><td><button class="secondary-btn edit-project" data-id="${p.id}">Edit</button></td></tr>`).join('')}
        </tbody>
      </table>
    </div>
  `;

  document.getElementById('projectForm').onsubmit = async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const payload = Object.fromEntries(form.entries());
    if (payload.id) {
      payload.id = Number(payload.id);
      await window.api.projects.update(payload);
    } else {
      await window.api.projects.add(payload);
    }
    await rerender();
  };

  document.querySelectorAll('.edit-project').forEach((btn) => {
    btn.onclick = () => {
      const p = state.projects.find((x) => x.id === Number(btn.dataset.id));
      const f = document.getElementById('projectForm');
      Object.keys(p).forEach((k) => f.elements[k] && (f.elements[k].value = p[k] || ''));
    };
  });
}

function renderFinance() {
  main.innerHTML = `
    <div class="card">
      <h3>Add Income/Expense</h3>
      <form id="financeForm" class="grid-3">
        <label>Project<select name="projectId">${projectOptions()}</select></label>
        <label>Type<select name="type"><option value="income">Income</option><option value="expense">Expense</option></select></label>
        <label>Amount<input name="amount" type="number" step="0.01" required /></label>
        <label>Date<input name="date" type="date" required /></label>
        <label>Source<input name="source" /></label>
        <label>Note<input name="note" /></label>
        <button class="primary-btn">Add Entry</button>
      </form>
    </div>
    <div class="card">${financeTable(state.finance)}</div>
  `;

  document.getElementById('financeForm').onsubmit = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    payload.projectId = Number(payload.projectId);
    payload.amount = Number(payload.amount);
    await window.api.finance.add(payload);
    await rerender();
  };
}

function renderFarm() {
  main.innerHTML = `
    <div class="card">
      <h3>Cattle Records</h3>
      <form id="cattleForm" class="grid-3">
        <label>Project<select name="projectId">${projectOptions()}</select></label>
        <label>Cattle Count<input type="number" name="cattleCount" /></label>
        <label>Feed Cost<input type="number" step="0.01" name="feedCost" /></label>
        <label>Medicine Cost<input type="number" step="0.01" name="medicineCost" /></label>
        <label>Sell Amount<input type="number" step="0.01" name="saleAmount" /></label>
        <label>Date<input type="date" name="date" required /></label>
        <label>Growth Note<input name="growthNote" /></label>
        <button class="primary-btn">Save Cattle</button>
      </form>
      <div class="mini-list">${state.cattle.map((c) => `<div class="list-item">${c.date} • Cattle: ${c.cattleCount} • Feed: ${currency(c.feedCost)} • Medicine: ${currency(c.medicineCost)} • Sale: ${currency(c.saleAmount)}</div>`).join('')}</div>
    </div>

    <div class="card">
      <h3>Fish Farming Records</h3>
      <form id="fishForm" class="grid-3">
        <label>Project<select name="projectId">${projectOptions()}</select></label>
        <label>Pond Info<input name="pondInfo" /></label>
        <label>Fish Type<input name="fishType" /></label>
        <label>Feed Cost<input type="number" step="0.01" name="feedCost" /></label>
        <label>Harvest Amount<input type="number" step="0.01" name="harvestAmount" /></label>
        <label>Estimated Profit<input type="number" step="0.01" name="estimatedProfit" /></label>
        <label>Date<input type="date" name="date" required /></label>
        <button class="primary-btn">Save Fish</button>
      </form>
      <div class="mini-list">${state.fish.map((f) => `<div class="list-item">${f.date} • ${f.fishType} • Pond: ${f.pondInfo} • Feed: ${currency(f.feedCost)} • Harvest: ${currency(f.harvestAmount)} • Estimated: ${currency(f.estimatedProfit)}</div>`).join('')}</div>
    </div>
  `;

  document.getElementById('cattleForm').onsubmit = async (e) => {
    e.preventDefault();
    const p = Object.fromEntries(new FormData(e.target).entries());
    ['projectId', 'cattleCount'].forEach((k) => p[k] = Number(p[k] || 0));
    ['feedCost', 'medicineCost', 'saleAmount'].forEach((k) => p[k] = Number(p[k] || 0));
    await window.api.farm.cattle.add(p);
    await rerender();
  };

  document.getElementById('fishForm').onsubmit = async (e) => {
    e.preventDefault();
    const p = Object.fromEntries(new FormData(e.target).entries());
    p.projectId = Number(p.projectId || 0);
    ['feedCost', 'harvestAmount', 'estimatedProfit'].forEach((k) => p[k] = Number(p[k] || 0));
    await window.api.farm.fish.add(p);
    await rerender();
  };
}

function renderConstruction() {
  main.innerHTML = `
    <div class="card">
      <h3>Construction Tracking</h3>
      <form id="constructionForm" class="grid-3">
        <label>Project<select name="projectId">${projectOptions()}</select></label>
        <label>Budget<input name="budget" type="number" step="0.01" /></label>
        <label>Material Cost<input name="materialCost" type="number" step="0.01" /></label>
        <label>Labor Cost<input name="laborCost" type="number" step="0.01" /></label>
        <label>Timeline<input name="timeline" placeholder="e.g. Week 2 / 40%" /></label>
        <label>Contractor<input name="contractor" /></label>
        <label>Date<input name="date" type="date" required /></label>
        <button class="primary-btn">Save Record</button>
      </form>
      <div class="mini-list">${state.construction.map((r) => `<div class="list-item">${r.date} • Budget: ${currency(r.budget)} • Material: ${currency(r.materialCost)} • Labor: ${currency(r.laborCost)} • Contractor: ${r.contractor || '-'}</div>`).join('')}</div>
    </div>
  `;

  document.getElementById('constructionForm').onsubmit = async (e) => {
    e.preventDefault();
    const p = Object.fromEntries(new FormData(e.target).entries());
    p.projectId = Number(p.projectId || 0);
    ['budget', 'materialCost', 'laborCost'].forEach((k) => p[k] = Number(p[k] || 0));
    await window.api.construction.add(p);
    await rerender();
  };
}

function renderShop() {
  main.innerHTML = `
    <div class="card">
      <h3>Shop Products</h3>
      <form id="productForm" class="grid-3">
        <label>Project<select name="projectId">${projectOptions()}</select></label>
        <label>Product Name<input name="name" required /></label>
        <label>Stock Qty<input name="stockQty" type="number" /></label>
        <label>Buy Price<input name="buyPrice" type="number" step="0.01" /></label>
        <label>Sell Price<input name="sellPrice" type="number" step="0.01" /></label>
        <button class="primary-btn">Add Product</button>
      </form>
      <div class="mini-list">${state.products.map((p) => `<div class="list-item">${p.name} • Stock: ${p.stockQty} • Buy: ${currency(p.buyPrice)} • Sell: ${currency(p.sellPrice)}</div>`).join('')}</div>
    </div>

    <div class="card">
      <h3>Daily Sales</h3>
      <form id="saleForm" class="grid-3">
        <label>Project<select name="projectId">${projectOptions()}</select></label>
        <label>Product<select name="productId">${state.products.map((p) => `<option value="${p.id}">${p.name}</option>`).join('')}</select></label>
        <label>Qty<input name="qty" type="number" required /></label>
        <label>Total Amount<input name="totalAmount" type="number" step="0.01" required /></label>
        <label>Date<input name="date" type="date" required /></label>
        <button class="primary-btn">Save Sale</button>
      </form>
      <div class="mini-list">${state.sales.map((s) => `<div class="list-item">${s.date} • ${s.productName || 'Unknown'} • Qty: ${s.qty} • Total: ${currency(s.totalAmount)}</div>`).join('')}</div>
    </div>
  `;

  document.getElementById('productForm').onsubmit = async (e) => {
    e.preventDefault();
    const p = Object.fromEntries(new FormData(e.target).entries());
    p.projectId = Number(p.projectId || 0);
    ['stockQty', 'buyPrice', 'sellPrice'].forEach((k) => p[k] = Number(p[k] || 0));
    await window.api.shop.products.add(p);
    await rerender();
  };

  document.getElementById('saleForm').onsubmit = async (e) => {
    e.preventDefault();
    const p = Object.fromEntries(new FormData(e.target).entries());
    ['projectId', 'productId', 'qty'].forEach((k) => p[k] = Number(p[k] || 0));
    p.totalAmount = Number(p.totalAmount || 0);
    await window.api.shop.sales.add(p);
    await rerender();
  };
}

function renderBackup() {
  main.innerHTML = `
    <div class="card">
      <h3>Backup & Restore</h3>
      <p>Export all projects, finances, farm, construction, and shop data into one JSON backup file.</p>
      <button id="exportBtn" class="primary-btn">Export Backup</button>
      <button id="importBtn" class="secondary-btn">Import Backup</button>
      <p id="backupStatus"></p>
    </div>
  `;

  document.getElementById('exportBtn').onclick = async () => {
    const r = await window.api.backup.exportAll();
    document.getElementById('backupStatus').textContent = r.ok ? `Exported: ${r.filePath}` : 'Export cancelled.';
  };

  document.getElementById('importBtn').onclick = async () => {
    const r = await window.api.backup.importAll();
    document.getElementById('backupStatus').textContent = r.ok ? `Imported: ${r.filePath}` : 'Import cancelled.';
    if (r.ok) await rerender();
  };
}

function renderSearchIndex() {
  const query = document.getElementById('globalSearch').value.toLowerCase().trim();
  if (!query) {
    document.getElementById('searchResults').innerHTML = '';
    return;
  }

  const rows = [
    ...state.projects.map((p) => ({ title: p.name, detail: `Project • ${p.category}` })),
    ...state.finance.map((f) => ({ title: `${f.type} ${currency(f.amount)}`, detail: `${f.date} • ${f.note || f.source || 'Finance entry'}` }))
  ].filter((x) => `${x.title} ${x.detail}`.toLowerCase().includes(query)).slice(0, 20);

  document.getElementById('searchResults').innerHTML = rows.map((r) => `<div class="list-item"><strong>${r.title}</strong><div>${r.detail}</div></div>`).join('');
}

function renderCurrentView() {
  renderInsights();
  switch (state.view) {
    case 'projects': return renderProjects();
    case 'finance': return renderFinance();
    case 'farm': return renderFarm();
    case 'construction': return renderConstruction();
    case 'shop': return renderShop();
    case 'backup': return renderBackup();
    default: return renderDashboard();
  }
}

async function rerender() {
  await refreshAll();
  renderCurrentView();
  renderSearchIndex();
}

document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.onclick = async () => {
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.view = btn.dataset.view;
    renderCurrentView();
  };
});

document.getElementById('themeToggle').onclick = () => {
  document.body.classList.toggle('dark');
};

document.getElementById('globalSearch').addEventListener('input', renderSearchIndex);

rerender();
