# 💰 FinanceAI - Controle Financeiro Pessoal com IA

Sistema de controle financeiro pessoal com inteligência artificial embarcada (Google Gemini) para análise de gastos, alertas de orçamento e recomendações personalizadas.

## 🚀 Como Rodar

### Pré-requisitos
- [Docker](https://www.docker.com/products/docker-desktop/) e Docker Compose instalados
- Chave de API do [Google Gemini](https://aistudio.google.com/) (gratuita)

### Passos

1. **Configure a API key do Gemini:**
   ```bash
   # Edite o arquivo .env e coloque sua chave
   # GEMINI_API_KEY=sua_chave_aqui
   ```

2. **Suba os containers:**
   ```bash
   docker-compose up --build
   ```

3. **Acesse no navegador:**
   ```
   http://localhost:3000
   ```

## 📋 Funcionalidades

- **📊 Dashboard** — Visão geral com gráficos de receitas, despesas e saldo
- **💸 Transações** — CRUD completo de receitas e despesas
- **📋 Orçamento** — Definir limites por categoria com barra de progresso visual
- **🤖 Consultor IA** — Chat com IA para análise de gastos e recomendações
- **📥 Exportar XLSX** — Download dos dados em planilha Excel
- **🔔 Alertas** — Notificações automáticas quando o orçamento é ultrapassado

## 🛠️ Stack Tecnológico

| Camada | Tecnologia |
|:---|:---|
| Frontend | HTML5, CSS3, JavaScript ES6+ |
| Gráficos | Chart.js |
| Backend | Node.js + Express.js |
| Banco de Dados | PostgreSQL 16 |
| IA | Google Gemini API (gemini-2.5-flash) |
| Container | Docker + Docker Compose |

## 📁 Estrutura do Projeto

```
├── docker-compose.yml
├── .env
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── init.sql
│   └── src/
│       ├── server.js
│       ├── database.js
│       ├── routes/
│       │   ├── transactions.js
│       │   ├── budgets.js
│       │   ├── categories.js
│       │   ├── dashboard.js
│       │   └── ai.js
│       ├── services/
│       │   └── ai-service.js
│       └── utils/
│           └── helpers.js
└── frontend/
    ├── index.html
    ├── css/styles.css
    └── js/
        ├── app.js
        ├── api.js
        ├── charts.js
        ├── ui.js
        └── utils.js
```

## 📝 Licença

Projeto acadêmico — uso pessoal.
