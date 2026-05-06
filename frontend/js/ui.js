/**
 * UI Rendering Module
 */
const UI = {
  /** Render dashboard summary cards */
  renderSummary(summary) {
    document.getElementById('total-income').textContent = Utils.formatCurrency(summary.income.total);
    document.getElementById('total-expense').textContent = Utils.formatCurrency(summary.expenses.total);
    document.getElementById('total-balance').textContent = Utils.formatCurrency(summary.balance);

    const balanceCard = document.getElementById('balance-card');
    balanceCard.classList.toggle('negative', summary.balance < 0);
  },

  /** Render budget exceeded alerts */
  renderAlerts(expensesBreakdown) {
    const container = document.getElementById('alerts-section');
    const exceeded = expensesBreakdown.filter(e => e.exceeded);

    if (exceeded.length === 0) {
      container.innerHTML = '';
      return;
    }

    container.innerHTML = exceeded.map(item => {
      const overAmount = item.amount - item.budget;
      const overPct = ((overAmount / item.budget) * 100).toFixed(0);
      return `
        <div class="alert-card">
          <div class="alert-icon"><i data-lucide="alert-triangle" width="20" height="20"></i></div>
          <div class="alert-info">
            <strong>${item.category} ultrapassou o orçamento!</strong>
            <span>Orçado: ${Utils.formatCurrency(item.budget)} → Gasto: ${Utils.formatCurrency(item.amount)} (+${overPct}% / +${Utils.formatCurrency(overAmount)})</span>
          </div>
        </div>
      `;
    }).join('');

    lucide.createIcons();
  },

  /** Render recent transactions on dashboard */
  renderRecentTransactions(transactions) {
    const container = document.getElementById('recent-transactions');
    const recent = transactions.slice(0, 5);

    if (recent.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i data-lucide="receipt" width="48" height="48"></i>
          <h3>Nenhuma transação</h3>
          <p>Adicione sua primeira transação</p>
        </div>`;
      lucide.createIcons();
      return;
    }

    container.innerHTML = `
      <table class="transactions-table">
        <thead><tr>
          <th>Data</th><th>Descrição</th><th>Categoria</th><th style="text-align:right">Valor</th>
        </tr></thead>
        <tbody>
          ${recent.map(tx => `
            <tr>
              <td>${Utils.formatDate(tx.date)}</td>
              <td>${tx.description || '-'}</td>
              <td><span class="category-badge" style="background:${tx.category_color}22;color:${tx.category_color}">
                <i data-lucide="${tx.category_icon}" width="14" height="14"></i> ${tx.category_name}
              </span></td>
              <td style="text-align:right" class="${tx.type === 'income' ? 'amount-income' : 'amount-expense'}">
                ${tx.type === 'income' ? '+' : '-'} ${Utils.formatCurrency(tx.amount)}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>`;
    lucide.createIcons();
  },

  /** Render full transactions list */
  renderTransactionsList(transactions) {
    const container = document.getElementById('transactions-list');

    if (transactions.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i data-lucide="receipt" width="48" height="48"></i>
          <h3>Nenhuma transação neste mês</h3>
          <p>Clique em "Nova Transação" para começar</p>
        </div>`;
      lucide.createIcons();
      return;
    }

    container.innerHTML = `
      <table class="transactions-table">
        <thead><tr>
          <th>Data</th><th>Descrição</th><th>Categoria</th><th style="text-align:right">Valor</th><th style="width:80px"></th>
        </tr></thead>
        <tbody>
          ${transactions.map(tx => `
            <tr data-id="${tx.id}">
              <td>${Utils.formatDate(tx.date)}</td>
              <td>${tx.description || '-'}</td>
              <td><span class="category-badge" style="background:${tx.category_color}22;color:${tx.category_color}">
                <i data-lucide="${tx.category_icon}" width="14" height="14"></i> ${tx.category_name}
              </span></td>
              <td style="text-align:right" class="${tx.type === 'income' ? 'amount-income' : 'amount-expense'}">
                ${tx.type === 'income' ? '+' : '-'} ${Utils.formatCurrency(tx.amount)}
              </td>
              <td>
                <button class="action-btn edit-tx-btn" data-id="${tx.id}" title="Editar">
                  <i data-lucide="pencil" width="16" height="16"></i>
                </button>
                <button class="action-btn delete delete-tx-btn" data-id="${tx.id}" title="Excluir">
                  <i data-lucide="trash-2" width="16" height="16"></i>
                </button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>`;
    lucide.createIcons();
  },

  /** Render budget grid */
  renderBudgetGrid(categories, budgets, comparison) {
    const container = document.getElementById('budget-grid');
    const expenseCategories = categories.filter(c => c.type === 'expense');

    container.innerHTML = expenseCategories.map(cat => {
      const budget = budgets.find(b => b.category_id === cat.id);
      const comp = comparison.find(c => c.category_id === cat.id);
      const budgetAmount = budget ? parseFloat(budget.amount) : 0;
      const spent = comp ? parseFloat(comp.spent) : 0;
      const percentage = budgetAmount > 0 ? Math.min(Math.round((spent / budgetAmount) * 100), 150) : 0;
      const displayPct = budgetAmount > 0 ? Math.round((spent / budgetAmount) * 100) : 0;

      let statusClass = 'progress-ok';
      if (percentage > 100) statusClass = 'progress-danger';
      else if (percentage > 80) statusClass = 'progress-warning';

      return `
        <div class="budget-item ${statusClass}">
          <div class="budget-item-header">
            <div class="name" style="color:${cat.color}">
              <i data-lucide="${cat.icon}" width="18" height="18"></i> ${cat.name}
            </div>
            <div class="values">${Utils.formatCurrency(spent)} / ${budgetAmount > 0 ? Utils.formatCurrency(budgetAmount) : 'Sem limite'}</div>
          </div>
          <div class="progress-bar">
            <div class="progress-bar-fill" style="width:${Math.min(percentage, 100)}%"></div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:0.75rem;color:var(--text-muted);">
            <span>${displayPct}% utilizado</span>
            <span>${budgetAmount > 0 && spent > budgetAmount ? `Excedeu ${Utils.formatCurrency(spent - budgetAmount)}` : ''}</span>
          </div>
          <div class="budget-input-row">
            <input type="number" placeholder="Definir orçamento" value="${budgetAmount > 0 ? budgetAmount : ''}" 
                   data-category-id="${cat.id}" class="budget-amount-input" step="0.01" min="0">
            <button class="btn btn-primary btn-sm save-budget-btn" data-category-id="${cat.id}">Salvar</button>
          </div>
        </div>
      `;
    }).join('');

    lucide.createIcons();
  },

  /** Populate category select in transaction modal */
  populateCategorySelect(categories, type) {
    const select = document.getElementById('tx-category');
    const filtered = categories.filter(c => c.type === type);
    select.innerHTML = filtered.map(c =>
      `<option value="${c.id}">${c.name}</option>`
    ).join('');
  },

  /** Add AI message to chat */
  addAiMessage(content, role = 'assistant') {
    const container = document.getElementById('ai-messages');
    const div = document.createElement('div');
    div.className = `ai-message ${role}`;

    if (role === 'assistant') {
      div.innerHTML = Utils.markdownToHtml(content);
    } else {
      div.textContent = content;
    }

    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
  },

  /** Show loading indicator in AI chat */
  showAiLoading() {
    const container = document.getElementById('ai-messages');
    const div = document.createElement('div');
    div.className = 'ai-message loading';
    div.id = 'ai-loading';
    div.innerHTML = '<div class="typing-indicator"><span></span><span></span><span></span></div>';
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
  },

  /** Remove loading indicator */
  hideAiLoading() {
    const el = document.getElementById('ai-loading');
    if (el) el.remove();
  },
};
