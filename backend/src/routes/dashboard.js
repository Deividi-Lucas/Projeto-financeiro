const express = require('express');
const router = express.Router();
const { query } = require('../database');
const { asyncHandler, isValidMonth, getCurrentMonth } = require('../utils/helpers');
const XLSX = require('xlsx');

// GET /api/dashboard/summary?month=2026-05 - Resumo do mês
router.get('/summary', asyncHandler(async (req, res) => {
  const month = req.query.month || getCurrentMonth();

  if (!isValidMonth(month)) {
    return res.status(400).json({ error: 'Formato de mês inválido. Use YYYY-MM' });
  }

  // Receitas por categoria
  const incomeResult = await query(
    `SELECT c.id as category_id, c.name as category, c.icon, c.color,
            COALESCE(SUM(t.amount), 0) as amount
     FROM categories c
     LEFT JOIN transactions t ON t.category_id = c.id AND t.month = $1 AND t.type = 'income'
     WHERE c.type = 'income'
     GROUP BY c.id, c.name, c.icon, c.color
     HAVING COALESCE(SUM(t.amount), 0) > 0
     ORDER BY amount DESC`,
    [month]
  );

  // Despesas por categoria com orçamento
  const expenseResult = await query(
    `SELECT c.id as category_id, c.name as category, c.icon, c.color,
            COALESCE(SUM(t.amount), 0) as amount,
            COALESCE(b.amount, 0) as budget
     FROM categories c
     LEFT JOIN transactions t ON t.category_id = c.id AND t.month = $1 AND t.type = 'expense'
     LEFT JOIN budgets b ON b.category_id = c.id AND b.month = $1
     WHERE c.type = 'expense'
     GROUP BY c.id, c.name, c.icon, c.color, b.amount
     HAVING COALESCE(SUM(t.amount), 0) > 0 OR COALESCE(b.amount, 0) > 0
     ORDER BY amount DESC`,
    [month]
  );

  const incomeTotal = incomeResult.rows.reduce((sum, r) => sum + parseFloat(r.amount), 0);
  const expenseTotal = expenseResult.rows.reduce((sum, r) => sum + parseFloat(r.amount), 0);

  res.json({
    month,
    income: {
      total: incomeTotal,
      breakdown: incomeResult.rows.map(r => ({
        ...r,
        amount: parseFloat(r.amount),
      })),
    },
    expenses: {
      total: expenseTotal,
      breakdown: expenseResult.rows.map(r => ({
        ...r,
        amount: parseFloat(r.amount),
        budget: parseFloat(r.budget),
        exceeded: parseFloat(r.budget) > 0 && parseFloat(r.amount) > parseFloat(r.budget),
      })),
    },
    balance: incomeTotal - expenseTotal,
  });
}));

// GET /api/dashboard/comparison?month=2026-05 - Orçado vs Realizado
router.get('/comparison', asyncHandler(async (req, res) => {
  const month = req.query.month || getCurrentMonth();

  if (!isValidMonth(month)) {
    return res.status(400).json({ error: 'Formato de mês inválido. Use YYYY-MM' });
  }

  const result = await query(
    `SELECT c.id as category_id, c.name as category, c.icon, c.color,
            COALESCE(b.amount, 0) as budget,
            COALESCE(SUM(t.amount), 0) as spent
     FROM categories c
     LEFT JOIN budgets b ON b.category_id = c.id AND b.month = $1
     LEFT JOIN transactions t ON t.category_id = c.id AND t.month = $1 AND t.type = 'expense'
     WHERE c.type = 'expense'
     GROUP BY c.id, c.name, c.icon, c.color, b.amount
     HAVING COALESCE(b.amount, 0) > 0 OR COALESCE(SUM(t.amount), 0) > 0
     ORDER BY c.name ASC`,
    [month]
  );

  res.json(result.rows.map(r => ({
    ...r,
    budget: parseFloat(r.budget),
    spent: parseFloat(r.spent),
    remaining: parseFloat(r.budget) - parseFloat(r.spent),
    percentage: parseFloat(r.budget) > 0
      ? Math.round(parseFloat(r.spent) / parseFloat(r.budget) * 100)
      : 0,
    exceeded: parseFloat(r.budget) > 0 && parseFloat(r.spent) > parseFloat(r.budget),
  })));
}));

// GET /api/dashboard/history?months=6 - Histórico dos últimos N meses
router.get('/history', asyncHandler(async (req, res) => {
  const monthsCount = parseInt(req.query.months) || 6;

  const result = await query(
    `SELECT month,
            COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
            COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expenses
     FROM transactions
     GROUP BY month
     ORDER BY month DESC
     LIMIT $1`,
    [monthsCount]
  );

  res.json(result.rows.reverse().map(r => ({
    month: r.month,
    income: parseFloat(r.income),
    expenses: parseFloat(r.expenses),
    balance: parseFloat(r.income) - parseFloat(r.expenses),
  })));
}));

// GET /api/dashboard/export?month=2026-05 - Exportar dados em XLSX
router.get('/export', asyncHandler(async (req, res) => {
  const month = req.query.month || getCurrentMonth();

  if (!isValidMonth(month)) {
    return res.status(400).json({ error: 'Formato de mês inválido. Use YYYY-MM' });
  }

  // Buscar transações do mês
  const transactions = await query(
    `SELECT t.type, t.amount, c.name as categoria, t.description as descricao, t.date as data
     FROM transactions t
     JOIN categories c ON t.category_id = c.id
     WHERE t.month = $1
     ORDER BY t.date ASC`,
    [month]
  );

  // Formatar dados para a planilha
  const data = transactions.rows.map(r => ({
    'Tipo': r.type === 'income' ? 'Receita' : 'Despesa',
    'Valor (R$)': parseFloat(r.amount),
    'Categoria': r.categoria,
    'Descrição': r.descricao,
    'Data': r.data,
  }));

  // Criar workbook
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(data);

  // Ajustar largura das colunas
  ws['!cols'] = [
    { wch: 10 }, // Tipo
    { wch: 15 }, // Valor
    { wch: 20 }, // Categoria
    { wch: 30 }, // Descrição
    { wch: 12 }, // Data
  ];

  XLSX.utils.book_append_sheet(wb, ws, `Financeiro ${month}`);

  // Gerar buffer
  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename=financeiro_${month}.xlsx`);
  res.send(buffer);
}));

module.exports = router;
