/**
 * App - Inicialização e Orquestração
 */
(function () {
  // Estado global
  let currentMonth = Utils.getCurrentMonth();
  let categories = [];
  let transactions = [];
  let currentPage = 'dashboard';

  // =============================================
  // Inicialização
  // =============================================
  async function init() {
    lucide.createIcons();
    setupEventListeners();
    await loadCategories();
    await navigateTo('dashboard');
    updateMonthLabel();
  }

  async function loadCategories() {
    try {
      categories = await API.categories.list();
    } catch (err) {
      Utils.showToast('Erro ao carregar categorias: ' + err.message, 'error');
    }
  }

  // =============================================
  // Navigation
  // =============================================
  function updateMonthLabel() {
    document.getElementById('month-label').textContent = Utils.getMonthName(currentMonth);
  }

  async function navigateTo(page) {
    currentPage = page;

    // Update sidebar active state
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.page === page);
    });

    // Show/hide pages
    document.querySelectorAll('.page-section').forEach(section => {
      section.classList.toggle('active', section.id === `page-${page}`);
    });

    // Close mobile sidebar
    document.getElementById('sidebar').classList.remove('open');

    // Load page data
    switch (page) {
      case 'dashboard': await loadDashboard(); break;
      case 'transactions': await loadTransactions(); break;
      case 'budget': await loadBudget(); break;
      case 'ai': break;
      case 'settings': break;
    }
  }

  // =============================================
  // Dashboard
  // =============================================
  async function loadDashboard() {
    try {
      const [summary, comparison, txList] = await Promise.all([
        API.dashboard.summary(currentMonth),
        API.dashboard.comparison(currentMonth),
        API.transactions.list(currentMonth),
      ]);

      transactions = txList;
      UI.renderSummary(summary);
      UI.renderAlerts(summary.expenses.breakdown);
      UI.renderRecentTransactions(transactions);
      Charts.renderCategoryChart('chart-categories', summary.expenses.breakdown);
      Charts.renderComparisonChart('chart-comparison', comparison);
    } catch (err) {
      Utils.showToast('Erro ao carregar dashboard: ' + err.message, 'error');
    }
  }

  // =============================================
  // Transactions
  // =============================================
  async function loadTransactions() {
    try {
      transactions = await API.transactions.list(currentMonth);
      UI.renderTransactionsList(transactions);
      attachTransactionActions();
    } catch (err) {
      Utils.showToast('Erro ao carregar transações: ' + err.message, 'error');
    }
  }

  function attachTransactionActions() {
    document.querySelectorAll('.edit-tx-btn').forEach(btn => {
      btn.addEventListener('click', () => openEditTransaction(btn.dataset.id));
    });
    document.querySelectorAll('.delete-tx-btn').forEach(btn => {
      btn.addEventListener('click', () => deleteTransaction(btn.dataset.id));
    });
  }

  function openNewTransaction() {
    document.getElementById('modal-title').textContent = 'Nova Transação';
    document.getElementById('edit-transaction-id').value = '';
    document.getElementById('tx-type').value = 'expense';
    document.getElementById('tx-amount').value = '';
    document.getElementById('tx-description').value = '';
    document.getElementById('tx-date').value = Utils.getToday();
    UI.populateCategorySelect(categories, 'expense');
    document.getElementById('transaction-modal').style.display = 'flex';
  }

  function openEditTransaction(id) {
    const tx = transactions.find(t => t.id === id);
    if (!tx) return;

    document.getElementById('modal-title').textContent = 'Editar Transação';
    document.getElementById('edit-transaction-id').value = id;
    document.getElementById('tx-type').value = tx.type;
    document.getElementById('tx-amount').value = tx.amount;
    document.getElementById('tx-description').value = tx.description || '';
    document.getElementById('tx-date').value = tx.date;
    UI.populateCategorySelect(categories, tx.type);
    document.getElementById('tx-category').value = tx.category_id;
    document.getElementById('transaction-modal').style.display = 'flex';
  }

  async function saveTransaction() {
    const editId = document.getElementById('edit-transaction-id').value;
    const data = {
      type: document.getElementById('tx-type').value,
      amount: parseFloat(document.getElementById('tx-amount').value),
      category_id: parseInt(document.getElementById('tx-category').value),
      description: document.getElementById('tx-description').value,
      date: document.getElementById('tx-date').value,
    };

    if (!data.amount || data.amount <= 0) {
      Utils.showToast('Informe um valor válido', 'error');
      return;
    }
    if (!data.date) {
      Utils.showToast('Informe uma data', 'error');
      return;
    }

    try {
      if (editId) {
        await API.transactions.update(editId, data);
        Utils.showToast('Transação atualizada!', 'success');
      } else {
        await API.transactions.create(data);
        Utils.showToast('Transação criada!', 'success');
      }
      closeModal();
      await navigateTo(currentPage);
    } catch (err) {
      Utils.showToast(err.message, 'error');
    }
  }

  async function deleteTransaction(id) {
    if (!confirm('Tem certeza que deseja excluir esta transação?')) return;
    try {
      await API.transactions.delete(id);
      Utils.showToast('Transação removida!', 'success');
      await navigateTo(currentPage);
    } catch (err) {
      Utils.showToast(err.message, 'error');
    }
  }

  function closeModal() {
    document.getElementById('transaction-modal').style.display = 'none';
  }

  // =============================================
  // Budget
  // =============================================
  async function loadBudget() {
    try {
      const [budgets, comparison] = await Promise.all([
        API.budgets.list(currentMonth),
        API.dashboard.comparison(currentMonth),
      ]);
      UI.renderBudgetGrid(categories, budgets, comparison);
      attachBudgetActions();
    } catch (err) {
      Utils.showToast('Erro ao carregar orçamento: ' + err.message, 'error');
    }
  }

  function attachBudgetActions() {
    document.querySelectorAll('.save-budget-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const categoryId = parseInt(btn.dataset.categoryId);
        const input = document.querySelector(`.budget-amount-input[data-category-id="${categoryId}"]`);
        const amount = parseFloat(input.value) || 0;

        try {
          await API.budgets.save({ month: currentMonth, category_id: categoryId, amount });
          Utils.showToast('Orçamento salvo!', 'success');
          await loadBudget();
        } catch (err) {
          Utils.showToast(err.message, 'error');
        }
      });
    });
  }

  async function copyBudget() {
    try {
      await API.budgets.copy(currentMonth);
      Utils.showToast('Orçamento copiado do mês anterior!', 'success');
      await loadBudget();
    } catch (err) {
      Utils.showToast(err.message, 'error');
    }
  }

  // =============================================
  // AI Chat
  // =============================================
  async function sendAiMessage(message) {
    if (!message.trim()) return;

    UI.addAiMessage(message, 'user');
    document.getElementById('ai-input').value = '';
    UI.showAiLoading();

    try {
      const result = await API.ai.chat(message, currentMonth);
      UI.hideAiLoading();
      if (result.success) {
        UI.addAiMessage(result.message, 'assistant');
      } else {
        UI.addAiMessage(result.message, 'assistant');
      }
    } catch (err) {
      UI.hideAiLoading();
      UI.addAiMessage('❌ Erro ao consultar a IA: ' + err.message, 'assistant');
    }
  }

  // =============================================
  // Settings
  // =============================================
  async function exportData() {
    try {
      await API.dashboard.exportXlsx(currentMonth);
      Utils.showToast('Arquivo XLSX exportado!', 'success');
    } catch (err) {
      Utils.showToast('Erro ao exportar: ' + err.message, 'error');
    }
  }

  // =============================================
  // Event Listeners
  // =============================================
  function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-item, [data-page]').forEach(el => {
      el.addEventListener('click', () => {
        if (el.dataset.page) navigateTo(el.dataset.page);
      });
    });

    // Month navigation
    document.getElementById('prev-month').addEventListener('click', () => {
      currentMonth = Utils.getPreviousMonth(currentMonth);
      updateMonthLabel();
      navigateTo(currentPage);
    });
    document.getElementById('next-month').addEventListener('click', () => {
      currentMonth = Utils.getNextMonth(currentMonth);
      updateMonthLabel();
      navigateTo(currentPage);
    });

    // Mobile toggle
    document.getElementById('mobile-toggle').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('open');
    });

    // Transaction modal
    document.getElementById('btn-new-transaction').addEventListener('click', openNewTransaction);
    document.getElementById('modal-cancel').addEventListener('click', closeModal);
    document.getElementById('modal-save').addEventListener('click', saveTransaction);
    document.getElementById('transaction-modal').addEventListener('click', (e) => {
      if (e.target.id === 'transaction-modal') closeModal();
    });

    // Type change updates category list
    document.getElementById('tx-type').addEventListener('change', (e) => {
      UI.populateCategorySelect(categories, e.target.value);
    });

    // Budget
    document.getElementById('btn-copy-budget').addEventListener('click', copyBudget);

    // AI Chat
    document.getElementById('ai-send-btn').addEventListener('click', () => {
      sendAiMessage(document.getElementById('ai-input').value);
    });
    document.getElementById('ai-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') sendAiMessage(e.target.value);
    });
    document.querySelectorAll('.quick-action-btn').forEach(btn => {
      btn.addEventListener('click', () => sendAiMessage(btn.dataset.prompt));
    });

    // Settings
    document.getElementById('btn-export').addEventListener('click', exportData);
    document.getElementById('btn-clear-data').addEventListener('click', () => {
      if (confirm('⚠️ ATENÇÃO: Isso vai apagar TODAS as transações e orçamentos. Tem certeza?')) {
        Utils.showToast('Funcionalidade em implementação', 'info');
      }
    });
  }

  // Start
  document.addEventListener('DOMContentLoaded', init);
})();
