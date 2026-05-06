const express = require('express');
const router = express.Router();
const { query } = require('../database');
const { asyncHandler, isValidMonth, getCurrentMonth } = require('../utils/helpers');

// GET /api/transactions?month=2026-05 - Lista transações do mês
router.get('/', asyncHandler(async (req, res) => {
  const month = req.query.month || getCurrentMonth();

  if (!isValidMonth(month)) {
    return res.status(400).json({ error: 'Formato de mês inválido. Use YYYY-MM' });
  }

  const result = await query(
    `SELECT t.*, c.name as category_name, c.icon as category_icon, c.color as category_color
     FROM transactions t
     JOIN categories c ON t.category_id = c.id
     WHERE t.month = $1
     ORDER BY t.date DESC, t.created_at DESC`,
    [month]
  );

  res.json(result.rows);
}));

// POST /api/transactions - Cria nova transação
router.post('/', asyncHandler(async (req, res) => {
  const { type, amount, category_id, description, date } = req.body;

  // Validações
  if (!type || !amount || !category_id || !date) {
    return res.status(400).json({ error: 'Campos obrigatórios: type, amount, category_id, date' });
  }

  if (!['expense', 'income'].includes(type)) {
    return res.status(400).json({ error: 'Tipo deve ser "expense" ou "income"' });
  }

  if (isNaN(amount) || parseFloat(amount) <= 0) {
    return res.status(400).json({ error: 'Valor deve ser um número positivo' });
  }

  // Verificar se a categoria existe e é do tipo correto
  const catCheck = await query('SELECT type FROM categories WHERE id = $1', [category_id]);
  if (catCheck.rows.length === 0) {
    return res.status(400).json({ error: 'Categoria não encontrada' });
  }
  if (catCheck.rows[0].type !== type) {
    return res.status(400).json({ error: `Categoria é do tipo "${catCheck.rows[0].type}", mas a transação é do tipo "${type}"` });
  }

  // Extrair mês da data
  const month = date.substring(0, 7);

  const result = await query(
    `INSERT INTO transactions (type, amount, category_id, description, date, month)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [type, parseFloat(amount), category_id, description || '', date, month]
  );

  // Buscar com dados da categoria
  const full = await query(
    `SELECT t.*, c.name as category_name, c.icon as category_icon, c.color as category_color
     FROM transactions t
     JOIN categories c ON t.category_id = c.id
     WHERE t.id = $1`,
    [result.rows[0].id]
  );

  res.status(201).json(full.rows[0]);
}));

// PUT /api/transactions/:id - Atualiza transação
router.put('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { type, amount, category_id, description, date } = req.body;

  // Verifica se existe
  const exists = await query('SELECT id FROM transactions WHERE id = $1', [id]);
  if (exists.rows.length === 0) {
    return res.status(404).json({ error: 'Transação não encontrada' });
  }

  const month = date ? date.substring(0, 7) : undefined;

  const result = await query(
    `UPDATE transactions
     SET type = COALESCE($1, type),
         amount = COALESCE($2, amount),
         category_id = COALESCE($3, category_id),
         description = COALESCE($4, description),
         date = COALESCE($5, date),
         month = COALESCE($6, month),
         updated_at = NOW()
     WHERE id = $7
     RETURNING *`,
    [type, amount ? parseFloat(amount) : null, category_id, description, date, month, id]
  );

  // Buscar com dados da categoria
  const full = await query(
    `SELECT t.*, c.name as category_name, c.icon as category_icon, c.color as category_color
     FROM transactions t
     JOIN categories c ON t.category_id = c.id
     WHERE t.id = $1`,
    [result.rows[0].id]
  );

  res.json(full.rows[0]);
}));

// DELETE /api/transactions/:id - Remove transação
router.delete('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await query('DELETE FROM transactions WHERE id = $1 RETURNING id', [id]);
  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Transação não encontrada' });
  }

  res.json({ message: 'Transação removida com sucesso' });
}));

module.exports = router;
