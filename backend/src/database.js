const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'financeiro',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres123',
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('❌ Erro inesperado no pool do PostgreSQL:', err);
});

/**
 * Executa uma query no banco de dados
 * @param {string} text - SQL query
 * @param {Array} params - Parâmetros da query
 * @returns {Promise<import('pg').QueryResult>}
 */
async function query(text, params) {
  const start = Date.now();
  const result = await pool.query(text, params);
  const duration = Date.now() - start;
  if (duration > 1000) {
    console.warn(`⚠️ Query lenta (${duration}ms):`, text.substring(0, 80));
  }
  return result;
}

/**
 * Verifica a conexão com o banco
 */
async function testConnection() {
  try {
    const res = await pool.query('SELECT NOW()');
    console.log('✅ Conectado ao PostgreSQL:', res.rows[0].now);
    return true;
  } catch (err) {
    console.error('❌ Falha ao conectar no PostgreSQL:', err.message);
    return false;
  }
}

module.exports = { pool, query, testConnection };
