const express = require('express');
const cors = require('cors');
const path = require('path');
const { testConnection } = require('./database');
const { initGemini } = require('./services/ai-service');

const app = express();
const PORT = process.env.PORT || 3000;

// =============================================
// Middleware
// =============================================
app.use(cors());
app.use(express.json());

// Servir frontend como arquivos estáticos
app.use(express.static(path.join(__dirname, '..', 'public')));

// =============================================
// Rotas da API
// =============================================
app.use('/api/categories', require('./routes/categories'));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/budgets', require('./routes/budgets'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/ai', require('./routes/ai'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// =============================================
// Fallback - SPA
// =============================================
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// =============================================
// Tratamento de Erros Global
// =============================================
app.use((err, req, res, next) => {
  console.error('❌ Erro:', err.message);
  console.error(err.stack);
  res.status(500).json({
    error: 'Erro interno do servidor',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// =============================================
// Inicialização
// =============================================
async function start() {
  console.log('🚀 Iniciando servidor...');

  // Testar conexão com o banco
  const dbOk = await testConnection();
  if (!dbOk) {
    console.error('❌ Não foi possível conectar ao banco de dados. Encerrando.');
    process.exit(1);
  }

  // Inicializar Gemini
  initGemini();

  // Iniciar servidor
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ Servidor rodando em http://localhost:${PORT}`);
    console.log(`📊 Frontend: http://localhost:${PORT}`);
    console.log(`🔌 API: http://localhost:${PORT}/api`);
  });
}

start();
