const express = require('express');
const router = express.Router();
const { query } = require('../database');
const { asyncHandler } = require('../utils/helpers');

// GET /api/categories - Lista todas as categorias
router.get('/', asyncHandler(async (req, res) => {
  const { type } = req.query;
  let sql = 'SELECT * FROM categories';
  const params = [];

  if (type) {
    sql += ' WHERE type = $1';
    params.push(type);
  }

  sql += ' ORDER BY is_default DESC, name ASC';

  const result = await query(sql, params);
  res.json(result.rows);
}));

// POST /api/categories - Cria categoria customizada
router.post('/', asyncHandler(async (req, res) => {
  const { type, name, icon, color } = req.body;

  if (!type || !name) {
    return res.status(400).json({ error: 'Tipo e nome são obrigatórios' });
  }

  if (!['expense', 'income'].includes(type)) {
    return res.status(400).json({ error: 'Tipo deve ser "expense" ou "income"' });
  }

  const result = await query(
    'INSERT INTO categories (type, name, icon, color, is_default) VALUES ($1, $2, $3, $4, false) RETURNING *',
    [type, name, icon || 'circle', color || '#94a3b8']
  );

  res.status(201).json(result.rows[0]);
}));

// DELETE /api/categories/:id - Remove categoria (se não for padrão)
router.delete('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Verifica se é categoria padrão
  const cat = await query('SELECT is_default FROM categories WHERE id = $1', [id]);
  if (cat.rows.length === 0) {
    return res.status(404).json({ error: 'Categoria não encontrada' });
  }
  if (cat.rows[0].is_default) {
    return res.status(400).json({ error: 'Não é possível remover categorias padrão' });
  }

  // Verifica se há transações vinculadas
  const txCheck = await query('SELECT COUNT(*) FROM transactions WHERE category_id = $1', [id]);
  if (parseInt(txCheck.rows[0].count) > 0) {
    return res.status(400).json({ error: 'Categoria possui transações vinculadas. Remova-as primeiro.' });
  }

  await query('DELETE FROM categories WHERE id = $1', [id]);
  res.json({ message: 'Categoria removida com sucesso' });
}));

module.exports = router;
