-- =============================================
-- Controle Financeiro Pessoal - Schema Inicial
-- =============================================

-- Tabela de Categorias
CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    type VARCHAR(10) NOT NULL CHECK (type IN ('expense', 'income')),
    name VARCHAR(100) NOT NULL,
    icon VARCHAR(50) NOT NULL DEFAULT 'circle',
    color VARCHAR(7) NOT NULL DEFAULT '#94a3b8',
    is_default BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Transações
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type VARCHAR(10) NOT NULL CHECK (type IN ('expense', 'income')),
    amount DECIMAL(12, 2) NOT NULL CHECK (amount > 0),
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    description VARCHAR(255),
    date DATE NOT NULL,
    month VARCHAR(7) NOT NULL, -- formato: '2026-05'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Orçamentos
CREATE TABLE IF NOT EXISTS budgets (
    id SERIAL PRIMARY KEY,
    month VARCHAR(7) NOT NULL,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    amount DECIMAL(12, 2) NOT NULL CHECK (amount >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(month, category_id)
);

-- Tabela de Configurações
CREATE TABLE IF NOT EXISTS settings (
    id SERIAL PRIMARY KEY,
    key VARCHAR(100) UNIQUE NOT NULL,
    value TEXT
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_transactions_month ON transactions(month);
CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_budgets_month ON budgets(month);

-- =============================================
-- Seed: Categorias padrão
-- =============================================

-- Categorias de Despesa
INSERT INTO categories (type, name, icon, color, is_default) VALUES
    ('expense', 'Alimentação',   'utensils',        '#FF6B6B', true),
    ('expense', 'Transporte',    'car',             '#4ECDC4', true),
    ('expense', 'Moradia',       'home',            '#45B7D1', true),
    ('expense', 'Lazer',         'gamepad-2',       '#96CEB4', true),
    ('expense', 'Saúde',         'heart-pulse',     '#FFEAA7', true),
    ('expense', 'Educação',      'graduation-cap',  '#DDA0DD', true),
    ('expense', 'Vestuário',     'shirt',           '#FF8A5C', true),
    ('expense', 'Investimento',  'trending-up',     '#7c3aed', true),
    ('expense', 'Empréstimo',    'landmark',        '#e74c3c', true),
    ('expense', 'Outros',        'ellipsis',        '#95A5A6', true)
ON CONFLICT DO NOTHING;

-- Categorias de Receita
INSERT INTO categories (type, name, icon, color, is_default) VALUES
    ('income', 'Salário',       'briefcase',   '#2ECC71', true),
    ('income', 'Freelance',     'laptop',      '#3498DB', true),
    ('income', 'Investimento',  'trending-up', '#F39C12', true),
    ('income', 'Outros',        'plus-circle', '#1ABC9C', true)
ON CONFLICT DO NOTHING;

-- Configuração padrão
INSERT INTO settings (key, value) VALUES
    ('userName', 'Usuário')
ON CONFLICT (key) DO NOTHING;
