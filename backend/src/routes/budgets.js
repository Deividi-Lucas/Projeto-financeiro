const express = require('express');
const router = express.Router();
const { query } = require('../database');
const { asyncHandler, isValidMonth, getCurrentMonth, getPreviousMonth } = require('../utils/helpers');

// GET /api/budgets?month=2026-05 - Lista orçamentos do mês
router.get('/', asyncHandler(async (req, res) => {
  const month = req.query.month || getCurrentMonth();

  if (!isValidMonth(month)) {
    return res.status(400).json({ error: 'Formato de mês inválido. Use YYYY-MM' });
  }

  const result = await query(
    `SELECT b.*, c.name as category_name, c.icon as category_icon, c.color as category_color, c.type as category_type
     FROM budgets b
     JOIN categories c ON b.category_id = c.id
     WHERE b.month = $1
     ORDER BY c.name ASC`,
    [month]
  );

  res.json(result.rows);
}));

// POST /api/budgets - Define/atualiza orçamento de uma categoria
router.post('/', asyncHandler(async (req, res) => {
  const { month, category_id, amount } = req.body;

  if (!month || !category_id || amount === undefined) {
    return res.status(400).json({ error: 'Campos obrigatórios: month, category_id, amount' });
  }

  if (!isValidMonth(month)) {
    return res.status(400).json({ error: 'Formato de mês inválido. Use YYYY-MM' });
  }

  if (isNaN(amount) || parseFloat(amount) < 0) {
    return res.status(400).json({ error: 'Valor deve ser um número não-negativo' });
  }

  // Upsert - insere ou atualiza se já existir
  const result = await query(
    `INSERT INTO budgets (month, category_id, amount)
     VALUES ($1, $2, $3)
     ON CONFLICT (month, category_id)
     DO UPDATE SET amount = $3, updated_at = NOW()
     RETURNING *`,
    [month, category_id, parseFloat(amount)]
  );

  // Retornar com dados da categoria
  const full = await query(
    `SELECT b.*, c.name as category_name, c.icon as category_icon, c.color as category_color
     FROM budgets b
     JOIN categories c ON b.category_id = c.id
     WHERE b.id = $1`,
    [result.rows[0].id]
  );

  res.json(full.rows[0]);
}));

// POST /api/budgets/copy - Copia orçamento do mês anterior
router.post('/copy', asyncHandler(async (req, res) => {
  const { target_month } = req.body;

  if (!target_month || !isValidMonth(target_month)) {
    return res.status(400).json({ error: 'Informe target_month no formato YYYY-MM' });
  }

  const sourceMonth = getPreviousMonth(target_month);

  // Buscar orçamentos do mês anterior
  const source = await query('SELECT category_id, amount FROM budgets WHERE month = $1', [sourceMonth]);

  if (source.rows.length === 0) {
    return res.status(404).json({ error: `Nenhum orçamento encontrado em ${sourceMonth}` });
  }

  // Copiar cada orçamento (upsert)
  for (const row of source.rows) {
    await query(
      `INSERT INTO budgets (month, category_id, amount)
       VALUES ($1, $2, $3)
       ON CONFLICT (month, category_id)
       DO UPDATE SET amount = $3, updated_at = NOW()`,
      [target_month, row.category_id, row.amount]
    );
  }

  // Retornar orçamentos do mês destino
  const result = await query(
    `SELECT b.*, c.name as category_name, c.icon as category_icon, c.color as category_color
     FROM budgets b
     JOIN categories c ON b.category_id = c.id
     WHERE b.month = $1
     ORDER BY c.name ASC`,
    [target_month]
  );

  res.json(result.rows);
}));

module.exports = router;
