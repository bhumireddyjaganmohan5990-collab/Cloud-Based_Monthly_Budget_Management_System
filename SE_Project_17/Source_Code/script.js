const $ = (id) => document.getElementById(id);
const today = new Date();
const monthKey = (date = today) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;
const dateKey = (date = today) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
const money = (value) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value) || 0);
const defaultCategories = ["Rent", "Food", "Transport", "Bills", "Health", "Entertainment", "Savings", "Other"];
const STORAGE_KEY = "monthlyBudgetPlanner_v1";
let state = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") || {
  incomes: [], expenses: [], goals: [], categories: defaultCategories,
  budgets: {}, overallLimits: {}, thresholds: {}
};
let chart;

function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function selectedMonth() { return $("monthPicker").value || monthKey(); }
function inMonth(item, month) { return (item.date || "").startsWith(month); }
function monthItems(items) { return items.filter(item => inMonth(item, selectedMonth())); }
function budgetFor(category) {
  const key = `${selectedMonth()}|${category}`;
  return Number(state.budgets[key] || 0);
}
function actualFor(category) {
  return monthItems(state.expenses).filter(x => x.category === category).reduce((sum, x) => sum + Number(x.amount), 0);
}
function safeText(value) {
  return String(value).replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch]));
}
function render() {
  const month = selectedMonth();
  const incomes = monthItems(state.incomes);
  const expenses = monthItems(state.expenses);
  const incomeTotal = incomes.reduce((s,x) => s + Number(x.amount), 0);
  const expenseTotal = expenses.reduce((s,x) => s + Number(x.amount), 0);
  const planned = state.categories.reduce((s,c) => s + budgetFor(c), 0);
  $("totalIncome").textContent = money(incomeTotal);
  $("totalExpense").textContent = money(expenseTotal);
  $("netSavings").textContent = money(incomeTotal - expenseTotal);
  $("plannedBudget").textContent = money(planned);
  $("overallLimit").value = state.overallLimits[month] ?? 16000;
  $("alertThreshold").value = state.thresholds[month] ?? 80;
  renderTransactions("incomeList", incomes, "income");
  renderTransactions("expenseList", expenses.filter(x => {
    const term = $("searchTransactions").value.trim().toLowerCase();
    return !term || `${x.description} ${x.category} ${x.payment}`.toLowerCase().includes(term);
  }), "expense");
  renderBudgets();
  renderAlerts(expenseTotal);
  renderGoals();
  renderChart();
}
function renderTransactions(target, items, type) {
  const node = $(target);
  if (!items.length) { node.innerHTML = '<p class="empty">No records for this month.</p>'; return; }
  node.innerHTML = items.slice().sort((a,b) => b.date.localeCompare(a.date)).map(item => `
    <div class="transaction">
      <div><strong>${safeText(type === "income" ? item.source : item.description)}</strong>
        <small>${safeText(item.date)}${type === "expense" ? " · " + safeText(item.category) + " · " + safeText(item.payment) : ""}</small></div>
      <strong>${money(item.amount)}</strong>
      <button class="delete-btn" data-delete-type="${type}" data-id="${item.id}" aria-label="Delete record">×</button>
    </div>`).join("");
}
function renderAlerts(expenseTotal) {
  const threshold = Number(state.thresholds[selectedMonth()] ?? 80);
  const overall = Number(state.overallLimits[selectedMonth()] ?? 16000);
  const alerts = [];
  if (overall > 0 && expenseTotal >= overall) alerts.push({text:`Overall budget exceeded: ${money(expenseTotal)} spent against ${money(overall)}.`, danger:true});
  else if (overall > 0 && expenseTotal >= overall * threshold / 100) alerts.push({text:`Overall budget is ${Math.round(expenseTotal / overall * 100)}% used.`, danger:false});
  state.categories.forEach(category => {
    const planned = budgetFor(category), actual = actualFor(category);
    if (planned > 0 && actual >= planned) alerts.push({text:`${category}: budget exceeded (${money(actual)} of ${money(planned)}).`, danger:true});
    else if (planned > 0 && actual >= planned * threshold / 100) alerts.push({text:`${category}: ${Math.round(actual / planned * 100)}% of budget used.`, danger:false});
  });
  $("alerts").innerHTML = alerts.length ? alerts.map(a => `<div class="alert ${a.danger ? "danger" : ""}">${safeText(a.text)}</div>`).join("") : '<p class="empty">No alerts for this month.</p>';
}
function renderBudgets() {
  $("budgetTable").innerHTML = state.categories.map(category => {
    const planned = budgetFor(category), actual = actualFor(category);
    const left = planned - actual, percent = planned > 0 ? Math.min(100, actual / planned * 100) : 0;
    return `<div class="budget-row">
      <strong>${safeText(category)}</strong>
      <input type="number" min="0" step="1" value="${planned}" data-budget="${safeText(category)}" aria-label="${safeText(category)} planned budget">
      <span>${money(actual)}</span><span>${money(left)}</span>
      <div class="progress-track"><div class="progress-fill ${percent >= Number($("alertThreshold").value) ? "warning" : ""}" style="width:${percent}%"></div></div>
      <button class="delete-btn" data-remove-category="${safeText(category)}" title="Remove category">×</button>
    </div>`;
  }).join("");
}
function renderGoals() {
  const goals = state.goals;
  if (!goals.length) { $("goalList").innerHTML = '<p class="empty">No savings goals yet.</p>'; return; }
  $("goalList").innerHTML = goals.map(goal => {
    const pct = Math.min(100, goal.target > 0 ? goal.saved / goal.target * 100 : 0);
    return `<div class="goal">
      <div class="goal-head"><span>${safeText(goal.name)}</span><button class="delete-btn" data-delete-goal="${goal.id}">×</button></div>
      <div class="goal-meta">${money(goal.saved)} of ${money(goal.target)} (${Math.round(pct)}%) · target ${safeText(goal.date)}</div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      <form class="goal-add" data-goal-form="${goal.id}"><input type="number" min="0.01" step="0.01" name="contribution" placeholder="Add savings (₹)" required><button type="submit">Add</button></form>
    </div>`;
  }).join("");
}
function renderChart() {
  const ctx = $("budgetChart");
  if (typeof Chart === "undefined") return;
  const labels = state.categories;
  const planned = labels.map(budgetFor);
  const actual = labels.map(actualFor);
  if (chart) chart.destroy();
  chart = new Chart(ctx, { type:"bar", data:{ labels, datasets:[
    { label:"Planned", data:planned, backgroundColor:"#25a979" },
    { label:"Actual", data:actual, backgroundColor:"#e8b34c" }
  ]}, options:{ responsive:true, plugins:{ legend:{ position:"bottom" } }, scales:{ y:{ beginAtZero:true } } }});
}
function addRecord(type, data) {
  const record = { id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()+Math.random()), ...data, amount:Number(data.amount) };
  state[type].push(record); save(); render();
}
$("monthPicker").value = monthKey();
["incomeDate","expenseDate"].forEach(id => $(id).value = dateKey());
$("monthPicker").addEventListener("change", render);
$("incomeForm").addEventListener("submit", e => {
  e.preventDefault();
  addRecord("incomes", { source:$("incomeSource").value.trim(), amount:$("incomeAmount").value, date:$("incomeDate").value });
  e.target.reset(); $("incomeDate").value = dateKey();
});
$("expenseForm").addEventListener("submit", e => {
  e.preventDefault();
  addRecord("expenses", { description:$("expenseDescription").value.trim(), category:$("expenseCategory").value, amount:$("expenseAmount").value, date:$("expenseDate").value, payment:$("paymentMethod").value });
  e.target.reset(); $("expenseDate").value = dateKey();
});
$("searchTransactions").addEventListener("input", render);
$("budgetTable").addEventListener("change", e => {
  if (!e.target.matches("[data-budget]")) return;
  state.budgets[`${selectedMonth()}|${e.target.dataset.budget}`] = Math.max(0, Number(e.target.value));
  save(); render();
});
$("overallLimit").addEventListener("change", e => { state.overallLimits[selectedMonth()] = Math.max(0, Number(e.target.value)); save(); render(); });
$("alertThreshold").addEventListener("change", e => { state.thresholds[selectedMonth()] = Math.min(100, Math.max(1, Number(e.target.value))); save(); render(); });
$("addCategoryBtn").addEventListener("click", () => {
  const name = $("newCategory").value.trim();
  if (!name) return;
  if (!state.categories.some(c => c.toLowerCase() === name.toLowerCase())) state.categories.push(name);
  $("newCategory").value = ""; save(); render();
});
$("budgetTable").addEventListener("click", e => {
  const category = e.target.dataset.removeCategory;
  if (!category) return;
  state.categories = state.categories.filter(c => c !== category); save(); render();
});
document.addEventListener("click", e => {
  const type = e.target.dataset.deleteType, id = e.target.dataset.id;
  if (type && id) { const key = type === "income" ? "incomes" : "expenses"; state[key] = state[key].filter(x => x.id !== id); save(); render(); }
  const goalId = e.target.dataset.deleteGoal;
  if (goalId) { state.goals = state.goals.filter(g => g.id !== goalId); save(); render(); }
});
$("goalForm").addEventListener("submit", e => {
  e.preventDefault();
  state.goals.push({ id:String(Date.now()), name:$("goalName").value.trim(), target:Number($("goalTarget").value), saved:0, date:$("goalDate").value });
  save(); e.target.reset(); render();
});
$("goalList").addEventListener("submit", e => {
  if (!e.target.matches("[data-goal-form]")) return;
  e.preventDefault();
  const goal = state.goals.find(g => g.id === e.target.dataset.goalForm);
  if (goal) goal.saved += Number(new FormData(e.target).get("contribution"));
  save(); render();
});
$("copyBudgetBtn").addEventListener("click", () => {
  const [year, month] = selectedMonth().split("-").map(Number);
  const previous = new Date(year, month - 2, 1);
  const previousKey = monthKey(previous);
  state.categories.forEach(category => {
    const old = state.budgets[`${previousKey}|${category}`];
    if (old !== undefined) state.budgets[`${selectedMonth()}|${category}`] = old;
  });
  save(); render();
});
$("exportBtn").addEventListener("click", () => {
  const rows = [["Type","Description/Source","Category","Amount","Date","Payment"]];
  monthItems(state.incomes).forEach(x => rows.push(["Income",x.source,"",x.amount,x.date,""]));
  monthItems(state.expenses).forEach(x => rows.push(["Expense",x.description,x.category,x.amount,x.date,x.payment]));
  const csv = rows.map(row => row.map(v => `"${String(v ?? "").replace(/"/g,'""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], {type:"text/csv"}));
  const a = document.createElement("a"); a.href = url; a.download = `budget-${selectedMonth()}.csv`; a.click(); URL.revokeObjectURL(url);
});
$("printBtn").addEventListener("click", () => window.print());
render();
