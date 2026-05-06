const express = require('express');
const router = express.Router();
const { query } = require('../database');
const { asyncHandler, isValidMonth, getCurrentMonth } = require('../utils/helpers');
const aiService = require('../services/ai-service');

/**
 * Busca dados completos do mês para enviar à IA
 */
async function getMonthDataForAI(month) {
  // Receitas por categoria
  const incomeResult = await query(
    `SELECT c.id as category_id, c.name as category,
            COALESCE(SUM(t.amount), 0) as amount
     FROM categories c
     LEFT JOIN transactions t ON t.category_id = c.id AND t.month = $1 AND t.type = 'income'
     WHERE c.type = 'income'
     GROUP BY c.id, c.name
     HAVING COALESCE(SUM(t.amount), 0) > 0
     ORDER BY amount DESC`,
    [month]
  );

  // Despesas por categoria
  const expenseResult = await query(
    `SELECT c.id as category_id, c.name as category,
            COALESCE(SUM(t.amount), 0) as amount
     FROM categories c
     LEFT JOIN transactions t ON t.category_id = c.id AND t.month = $1 AND t.type = 'expense'
     WHERE c.type = 'expense'
     GROUP BY c.id, c.name
     HAVING COALESCE(SUM(t.amount), 0) > 0
     ORDER BY amount DESC`,
    [month]
  );

  // Orçamentos
  const budgetsResult = await query(
    `SELECT b.category_id, c.name as category, b.amount
     FROM budgets b
     JOIN categories c ON b.category_id = c.id
     WHERE b.month = $1`,
    [month]
  );

  const incomeTotal = incomeResult.rows.reduce((sum, r) => sum + parseFloat(r.amount), 0);
  const expenseTotal = expenseResult.rows.reduce((sum, r) => sum + parseFloat(r.amount), 0);

  return {
    month,
    income: {
      total: incomeTotal,
      breakdown: incomeResult.rows.map(r => ({ ...r, amount: parseFloat(r.amount) })),
    },
    expenses: {
      total: expenseTotal,
      breakdown: expenseResult.rows.map(r => ({ ...r, amount: parseFloat(r.amount) })),
    },
    budgets: budgetsResult.rows.map(r => ({ ...r, amount: parseFloat(r.amount) })),
    balance: incomeTotal - expenseTotal,
  };
}

// POST /api/ai/analyze - Análise completa do mês pela IA
router.post('/analyze', asyncHandler(async (req, res) => {
  const { month } = req.body;
  const targetMonth = month || getCurrentMonth();

  if (!isValidMonth(targetMonth)) {
    return res.status(400).json({ error: 'Formato de mês inválido. Use YYYY-MM' });
  }

  const monthData = await getMonthDataForAI(targetMonth);
  const result = await aiService.analyzeMonth(monthData);

  res.json(result);
}));

// POST /api/ai/chat - Chat livre com a IA
router.post('/chat', asyncHandler(async (req, res) => {
  const { message, month } = req.body;
  const targetMonth = month || getCurrentMonth();

  if (!message) {
    return res.status(400).json({ error: 'Mensagem é obrigatória' });
  }

  if (!isValidMonth(targetMonth)) {
    return res.status(400).json({ error: 'Formato de mês inválido. Use YYYY-MM' });
  }

  const monthData = await getMonthDataForAI(targetMonth);
  const result = await aiService.chat(message, monthData);

  res.json(result);
}));

module.exports = router;
