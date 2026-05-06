const { GoogleGenAI } = require('@google/genai');
const { formatCurrency, getMonthName } = require('../utils/helpers');

let ai = null;

/**
 * Inicializa o cliente Gemini
 */
function initGemini() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'sua_chave_aqui') {
    console.warn('⚠️ GEMINI_API_KEY não configurada. Funcionalidades de IA desabilitadas.');
    return false;
  }
  ai = new GoogleGenAI({ apiKey });
  console.log('✅ Google Gemini API inicializada');
  return true;
}

/**
 * Monta o contexto financeiro para o prompt
 */
function buildFinancialContext(monthData) {
  const { month, income, expenses, budgets, balance } = monthData;
  const monthName = getMonthName(month);

  let context = `## Dados do Mês: ${monthName}\n\n`;

  // Receitas
  context += `### Receitas\n`;
  if (income.breakdown && income.breakdown.length > 0) {
    income.breakdown.forEach(item => {
      context += `- ${item.category}: ${formatCurrency(item.amount)}\n`;
    });
  }
  context += `- **Total de Receitas**: ${formatCurrency(income.total)}\n\n`;

  // Despesas com comparação ao orçamento
  context += `### Despesas por Categoria (Orçado → Realizado)\n`;
  if (expenses.breakdown && expenses.breakdown.length > 0) {
    expenses.breakdown.forEach(item => {
      const budget = budgets.find(b => b.category_id === item.category_id);
      const budgetAmount = budget ? budget.amount : 0;
      const exceeded = budgetAmount > 0 && item.amount > budgetAmount;
      const percentage = budgetAmount > 0 
        ? ((item.amount - budgetAmount) / budgetAmount * 100).toFixed(1)
        : 0;

      if (exceeded) {
        context += `- ${item.category}: ${formatCurrency(budgetAmount)} → ${formatCurrency(item.amount)} ⚠️ ULTRAPASSOU (+${percentage}%)\n`;
      } else if (budgetAmount > 0) {
        const usedPct = (item.amount / budgetAmount * 100).toFixed(0);
        context += `- ${item.category}: ${formatCurrency(budgetAmount)} → ${formatCurrency(item.amount)} ✅ OK (${usedPct}% usado)\n`;
      } else {
        context += `- ${item.category}: Sem orçamento → ${formatCurrency(item.amount)}\n`;
      }
    });
  }
  context += `- **Total de Despesas**: ${formatCurrency(expenses.total)}\n\n`;

  // Saldo
  context += `### Saldo\n`;
  context += `- Receita Total: ${formatCurrency(income.total)}\n`;
  context += `- Despesa Total: ${formatCurrency(expenses.total)}\n`;
  context += `- **Saldo**: ${formatCurrency(balance)}\n`;

  return context;
}

/**
 * Prompt do sistema para o consultor financeiro
 */
const SYSTEM_PROMPT = `Você é um consultor financeiro pessoal especializado e amigável.
Suas responsabilidades:
1. Analisar dados financeiros pessoais e identificar padrões de gastos
2. Identificar categorias que ultrapassaram o orçamento definido
3. Fornecer recomendações práticas e específicas para economizar
4. Comparar meses quando solicitado
5. Dar dicas personalizadas baseadas nos dados reais do usuário

Regras:
- Sempre responda em Português do Brasil
- Use os valores reais fornecidos nos dados
- Seja específico nas recomendações (use números e porcentagens)
- Seja encorajador mas honesto sobre problemas financeiros
- Formate a resposta com markdown (títulos, listas, negrito)
- Use emojis para tornar a resposta mais visual
- Mantenha a resposta concisa mas completa (máximo 500 palavras)`;

/**
 * Analisa os dados financeiros do mês
 */
async function analyzeMonth(monthData) {
  if (!ai) {
    return {
      success: false,
      message: '⚠️ IA não disponível. Configure a GEMINI_API_KEY no arquivo .env'
    };
  }

  const context = buildFinancialContext(monthData);
  const prompt = `${context}\n\n**Tarefa**: Faça uma análise completa dos meus gastos deste mês. Identifique quais categorias ultrapassaram o orçamento, onde estou gastando mais, e me dê recomendações práticas para melhorar minha saúde financeira.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.7,
        maxOutputTokens: 2048,
      },
    });

    return {
      success: true,
      message: response.text,
    };
  } catch (error) {
    console.error('❌ Erro na API Gemini:', error.message);
    return {
      success: false,
      message: `Erro ao consultar a IA: ${error.message}`,
    };
  }
}

/**
 * Chat livre com contexto financeiro
 */
async function chat(userMessage, monthData) {
  if (!ai) {
    return {
      success: false,
      message: '⚠️ IA não disponível. Configure a GEMINI_API_KEY no arquivo .env'
    };
  }

  const context = buildFinancialContext(monthData);
  const prompt = `${context}\n\n**Pergunta do usuário**: ${userMessage}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.7,
        maxOutputTokens: 2048,
      },
    });

    return {
      success: true,
      message: response.text,
    };
  } catch (error) {
    console.error('❌ Erro na API Gemini:', error.message);
    return {
      success: false,
      message: `Erro ao consultar a IA: ${error.message}`,
    };
  }
}

module.exports = {
  initGemini,
  analyzeMonth,
  chat,
};
