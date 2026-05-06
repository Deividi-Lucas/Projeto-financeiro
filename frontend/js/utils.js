/**
 * Utilitários do Frontend
 */
const Utils = {
  /**
   * Formata valor como moeda BRL
   */
  formatCurrency(value) {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  },

  /**
   * Formata data para exibição (DD/MM/YYYY)
   */
  formatDate(dateStr) {
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
  },

  /**
   * Retorna mês atual no formato YYYY-MM
   */
  getCurrentMonth() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  },

  /**
   * Retorna a data de hoje no formato YYYY-MM-DD
   */
  getToday() {
    return new Date().toISOString().split('T')[0];
  },

  /**
   * Converte YYYY-MM para nome do mês
   */
  getMonthName(monthKey) {
    const [year, month] = monthKey.split('-');
    const months = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril',
      'Maio', 'Junho', 'Julho', 'Agosto',
      'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];
    return `${months[parseInt(month) - 1]} ${year}`;
  },

  /**
   * Navega para o mês anterior
   */
  getPreviousMonth(monthKey) {
    const [year, month] = monthKey.split('-').map(Number);
    if (month === 1) return `${year - 1}-12`;
    return `${year}-${String(month - 1).padStart(2, '0')}`;
  },

  /**
   * Navega para o próximo mês
   */
  getNextMonth(monthKey) {
    const [year, month] = monthKey.split('-').map(Number);
    if (month === 12) return `${year + 1}-01`;
    return `${year}-${String(month + 1).padStart(2, '0')}`;
  },

  /**
   * Converte markdown básico para HTML
   */
  markdownToHtml(text) {
    if (!text) return '';
    return text
      .replace(/### (.*?)(\n|$)/g, '<h4>$1</h4>')
      .replace(/## (.*?)(\n|$)/g, '<h3>$1</h3>')
      .replace(/# (.*?)(\n|$)/g, '<h3>$1</h3>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/^\- (.*?)$/gm, '<li>$1</li>')
      .replace(/^\d+\. (.*?)$/gm, '<li>$1</li>')
      .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
      .replace(/\n\n/g, '</p><p>')
      .replace(/\n/g, '<br>')
      .replace(/^(.*)$/, '<p>$1</p>')
      .replace(/<p><h/g, '<h')
      .replace(/<\/h(\d)><\/p>/g, '</h$1>')
      .replace(/<p><ul>/g, '<ul>')
      .replace(/<\/ul><\/p>/g, '</ul>')
      .replace(/<p><\/p>/g, '');
  },

  /**
   * Exibe toast notification
   */
  showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icons = { success: '✅', error: '❌', info: 'ℹ️' };
    toast.innerHTML = `<span>${icons[type] || ''}</span> ${message}`;
    
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(40px)';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  },
};
