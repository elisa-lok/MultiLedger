-- 添加纽元（NZD）汇率数据
INSERT INTO exchange_rates (from_currency, to_currency, rate, date, source) VALUES
('NZD', 'CNY', 4.3, CURRENT_TIMESTAMP, 'default'),
('CNY', 'NZD', 0.233, CURRENT_TIMESTAMP, 'default')
ON CONFLICT DO NOTHING;