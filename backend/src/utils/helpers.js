/**
 * Helpers e utilitários do backend
 */

/**
 * Formata valor como moeda BRL
 * @param {number} value
 * @returns {string}
 */
function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

/**
 * Retorna o mês atual no formato YYYY-MM
 * @returns {string}
 */
function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Valida formato de mês (YYYY-MM)
 * @param {string} month
 * @returns {boolean}
 */
function isValidMonth(month) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(month);
}

/**
 * Retorna nome do mês em português
 * @param {string} monthKey - formato YYYY-MM
 * @returns {string}
 */
function getMonthName(monthKey) {
  const [year, month] = monthKey.split('-');
  const months = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril',
    'Maio', 'Junho', 'Julho', 'Agosto',
    'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];
  return `${months[parseInt(month) - 1]}/${year}`;
}

/**
 * Calcula o mês anterior
 * @param {string} monthKey - formato YYYY-MM
 * @returns {string}
 */
function getPreviousMonth(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  if (month === 1) {
    return `${year - 1}-12`;
  }
  return `${year}-${String(month - 1).padStart(2, '0')}`;
}

/**
 * Wrapper para tratamento de erros em rotas async
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = {
  formatCurrency,
  getCurrentMonth,
  isValidMonth,
  getMonthName,
  getPreviousMonth,
  asyncHandler,
};
