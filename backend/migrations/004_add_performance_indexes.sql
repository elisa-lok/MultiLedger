-- 性能优化索引

-- 账户表索引
CREATE INDEX IF NOT EXISTS idx_accounts_user_id ON accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_accounts_currency ON accounts(currency);
CREATE INDEX IF NOT EXISTS idx_accounts_created_at ON accounts(created_at);
CREATE INDEX IF NOT EXISTS idx_accounts_updated_at ON accounts(updated_at);

-- 交易表索引
CREATE INDEX IF NOT EXISTS idx_transactions_account_id ON transactions(account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_from_account_id ON transactions(from_account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_to_account_id ON transactions(to_account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_transactions_amount ON transactions(amount);

-- 复合索引用于常见查询
CREATE INDEX IF NOT EXISTS idx_transactions_account_date ON transactions(account_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_account_type ON transactions(account_id, type);
CREATE INDEX IF NOT EXISTS idx_transactions_date_type ON transactions(date, type);
CREATE INDEX IF NOT EXISTS idx_transactions_category_date ON transactions(category, date DESC);

-- 汇率表索引
CREATE INDEX IF NOT EXISTS idx_exchange_rates_from_to ON exchange_rates(from_currency, to_currency);
CREATE INDEX IF NOT EXISTS idx_exchange_rates_date ON exchange_rates(date DESC);
CREATE INDEX IF NOT EXISTS idx_exchange_rates_created_at ON exchange_rates(created_at);

-- 复合索引用于汇率查询
CREATE INDEX IF NOT EXISTS idx_exchange_rates_currencies_date ON exchange_rates(from_currency, to_currency, date DESC);

-- 用户表索引
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);

-- 全文搜索索引（如果支持）
CREATE INDEX IF NOT EXISTS idx_transactions_description_gin ON transactions USING gin(to_tsvector('english', description));
CREATE INDEX IF NOT EXISTS idx_accounts_name_gin ON accounts USING gin(to_tsvector('english', name));

-- 部分索引（只对活跃记录建索引）
CREATE INDEX IF NOT EXISTS idx_accounts_active ON accounts(id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_transactions_active ON transactions(id) WHERE deleted_at IS NULL;

-- 表达式索引
CREATE INDEX IF NOT EXISTS idx_transactions_month ON transactions(date_trunc('month', date));
CREATE INDEX IF NOT EXISTS idx_transactions_year ON transactions(date_trunc('year', date));

-- 统计查询优化索引
CREATE INDEX IF NOT EXISTS idx_transactions_stats ON transactions(account_id, type, date) WHERE deleted_at IS NULL;

-- 外键约束索引（如果不存在）
CREATE INDEX IF NOT EXISTS idx_transactions_account_fk ON transactions(account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_from_account_fk ON transactions(from_account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_to_account_fk ON transactions(to_account_id);
CREATE INDEX IF NOT EXISTS idx_accounts_user_fk ON accounts(user_id);