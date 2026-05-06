/**
 * HTTP Client para comunicação com o Backend
 */
const API = {
  BASE: '/api',

  async _fetch(url, options = {}) {
    try {
      const response = await fetch(`${this.BASE}${url}`, {
        headers: { 'Content-Type': 'application/json', ...options.headers },
        ...options,
      });
      
      // Handle XLSX download
      if (response.headers.get('Content-Type')?.includes('spreadsheet')) {
        return response.blob();
      }
      
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || `Erro ${response.status}`);
      }
      return data;
    } catch (error) {
      if (error.message === 'Failed to fetch') {
        throw new Error('Servidor indisponível. Verifique se o Docker está rodando.');
      }
      throw error;
    }
  },

  // --- Categories ---
  categories: {
    list(type) {
      const params = type ? `?type=${type}` : '';
      return API._fetch(`/categories${params}`);
    },
    create(data) {
      return API._fetch('/categories', { method: 'POST', body: JSON.stringify(data) });
    },
    delete(id) {
      return API._fetch(`/categories/${id}`, { method: 'DELETE' });
    },
  },

  // --- Transactions ---
  transactions: {
    list(month) {
      return API._fetch(`/transactions?month=${month}`);
    },
    create(data) {
      return API._fetch('/transactions', { method: 'POST', body: JSON.stringify(data) });
    },
    update(id, data) {
      return API._fetch(`/transactions/${id}`, { method: 'PUT', body: JSON.stringify(data) });
    },
    delete(id) {
      return API._fetch(`/transactions/${id}`, { method: 'DELETE' });
    },
  },

  // --- Budgets ---
  budgets: {
    list(month) {
      return API._fetch(`/budgets?month=${month}`);
    },
    save(data) {
      return API._fetch('/budgets', { method: 'POST', body: JSON.stringify(data) });
    },
    copy(targetMonth) {
      return API._fetch('/budgets/copy', { method: 'POST', body: JSON.stringify({ target_month: targetMonth }) });
    },
  },

  // --- Dashboard ---
  dashboard: {
    summary(month) {
      return API._fetch(`/dashboard/summary?month=${month}`);
    },
    comparison(month) {
      return API._fetch(`/dashboard/comparison?month=${month}`);
    },
    history(months = 6) {
      return API._fetch(`/dashboard/history?months=${months}`);
    },
    async exportXlsx(month) {
      const blob = await API._fetch(`/dashboard/export?month=${month}`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `financeiro_${month}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    },
  },

  // --- AI ---
  ai: {
    analyze(month) {
      return API._fetch('/ai/analyze', { method: 'POST', body: JSON.stringify({ month }) });
    },
    chat(message, month) {
      return API._fetch('/ai/chat', { method: 'POST', body: JSON.stringify({ message, month }) });
    },
  },
};
