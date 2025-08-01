-- 修复 exchange_rates 表结构
-- 删除旧的 exchange_rates 表（如果存在）
DROP TABLE IF EXISTS exchange_rates CASCADE;

-- 重新创建 exchange_rates 表
CREATE TABLE exchange_rates (
    id SERIAL PRIMARY KEY,
    from_currency VARCHAR(3) NOT NULL,
    to_currency VARCHAR(3) NOT NULL,
    rate DECIMAL(15,8) NOT NULL,
    date TIMESTAMP NOT NULL,
    source VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建索引
CREATE INDEX idx_exchange_rates_from_currency ON exchange_rates(from_currency);
CREATE INDEX idx_exchange_rates_to_currency ON exchange_rates(to_currency);
CREATE INDEX idx_exchange_rates_date ON exchange_rates(date);

-- 插入一些默认汇率数据
INSERT INTO exchange_rates (from_currency, to_currency, rate, date, source) VALUES
('USD', 'CNY', 7.2, CURRENT_TIMESTAMP, 'default'),
('EUR', 'CNY', 7.8, CURRENT_TIMESTAMP, 'default'),
('JPY', 'CNY', 0.048, CURRENT_TIMESTAMP, 'default'),
('GBP', 'CNY', 9.1, CURRENT_TIMESTAMP, 'default'),
('HKD', 'CNY', 0.92, CURRENT_TIMESTAMP, 'default'),
('CNY', 'CNY', 1.0, CURRENT_TIMESTAMP, 'default'),
('CNY', 'USD', 0.139, CURRENT_TIMESTAMP, 'default'),
('CNY', 'EUR', 0.128, CURRENT_TIMESTAMP, 'default'),
('CNY', 'JPY', 20.83, CURRENT_TIMESTAMP, 'default'),
('CNY', 'GBP', 0.110, CURRENT_TIMESTAMP, 'default'),
('CNY', 'HKD', 1.087, CURRENT_TIMESTAMP, 'default');